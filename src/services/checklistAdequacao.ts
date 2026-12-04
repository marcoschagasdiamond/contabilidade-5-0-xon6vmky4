import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'

/**
 * Serviço do Checklist de Adequação à Reforma Tributária.
 *
 * Coleção `checklist_itens` (migração 0080):
 * - registros com `empresa` = id de clientes_empresas são itens INSTANCIAIS
 *   (o plano de ação daquela empresa, com status/data_conclusao/observacao);
 * - registros com `empresa` vazio são TEMPLATE (o seed verbatim dos 9 blocos).
 *
 * Fluxo: o template é lido para montar a estrutura (9 blocos) e, quando uma
 * empresa está ativa, os itens instanciais da empresa são carregados por cima.
 * Itens instanciais nascem a partir do template via `inicializarChecklist`.
 */

export type StatusItem = 'pendente' | 'em_andamento' | 'concluido'
export type Criticidade = 'Crítica' | 'Alta' | 'Média'

export interface ChecklistItem {
  id: string
  empresa: string
  bloco: number
  area: string
  subsecao: string
  descricao: string
  prazo: string
  responsavel: string
  criticidade: Criticidade | string
  status: StatusItem | string
  data_conclusao?: string
  observacao?: string
  evidencia?: string
  /** Nome do arquivo anexado no storage do PocketBase (string vazia = sem anexo). */
  evidencia_arquivo?: string
  created?: string
  updated?: string
}

const COLECAO = 'checklist_itens'

const CAMPOS = [
  'id',
  'empresa',
  'bloco',
  'area',
  'subsecao',
  'descricao',
  'prazo',
  'responsavel',
  'criticidade',
  'status',
  'data_conclusao',
  'observacao',
  'evidencia',
  'evidencia_arquivo',
  'created',
  'updated',
].join(',')

function paraItem(rec: RecordModel): ChecklistItem {
  const r = rec as any
  return {
    id: r.id,
    empresa: r.empresa || '',
    bloco: Number(r.bloco) || 0,
    area: r.area || '',
    subsecao: r.subsecao || '',
    descricao: r.descricao || '',
    prazo: r.prazo || '',
    responsavel: r.responsavel || '',
    criticidade: r.criticidade || 'Média',
    status: r.status || 'pendente',
    data_conclusao: r.data_conclusao || '',
    observacao: r.observacao || '',
    evidencia: r.evidencia || '',
    evidencia_arquivo: Array.isArray(r.evidencia_arquivo)
      ? r.evidencia_arquivo[0] || ''
      : r.evidencia_arquivo || '',
    created: r.created,
    updated: r.updated,
  }
}

function esc(v: string): string {
  return (v || '').replace(/"/g, '\\"')
}

/** Chave de deduplicação template↔instância (mesma trilha textual do seed). */
export function chaveItem(i: Pick<ChecklistItem, 'bloco' | 'subsecao' | 'descricao'>): string {
  return `${i.bloco}::${i.subsecao}::${i.descricao}`
}

/**
 * Lista itens TEMPLATE (empresa vazia) — a estrutura de 9 blocos do seed.
 * Fallback: se o seed não estiver aplicado, devolve lista vazia (a tela
 * mostra estado vazio, sem quebrar).
 */
export async function listarTemplate(): Promise<ChecklistItem[]> {
  const recs = await pb.collection(COLECAO).getFullList<RecordModel>({
    filter: 'empresa = ""',
    fields: CAMPOS,
    sort: 'bloco,created',
  })
  return recs.map(paraItem)
}

/**
 * Lista os itens instanciais de uma empresa (plano de ação daquela empresa).
 */
export async function listarItensEmpresa(empresaId: string): Promise<ChecklistItem[]> {
  if (!empresaId) return []
  const recs = await pb.collection(COLECAO).getFullList<RecordModel>({
    filter: `empresa = "${esc(empresaId)}"`,
    fields: CAMPOS,
    sort: 'bloco,created',
  })
  return recs.map(paraItem)
}

/**
 * Gera o checklist da empresa EM LOTE via rota dedicada do pb_hooks
 * (POST /backend/v1/checklist/gerar) — UMA única chamada no lugar das dezenas
 * de POSTs individuais da v0.0.478. Idempotente no servidor: cria só os itens
 * faltantes pela chave (subsecao, descricao); rodar de novo não duplica.
 */
export interface ResultadoGeracaoChecklist {
  criados: number
  total: number
}

export async function gerarChecklistEmpresa(empresaId: string): Promise<ResultadoGeracaoChecklist> {
  if (!empresaId) return { criados: 0, total: 0 }
  const res = await pb.send<any>('/backend/v1/checklist/gerar', {
    method: 'POST',
    body: { empresa_id: empresaId },
  })
  return {
    criados: Number(res?.criados ?? 0),
    total: Number(res?.total ?? 0),
  }
}

/**
 * @deprecated A instanciação client-side (dezenas de POSTs) foi substituída por
 * `gerarChecklistEmpresa` (rota em lote no pb_hooks). Mantido apenas por
 * compatibilidade de testes/imports antigos — a tela não o usa mais.
 * Garante que a empresa tenha o plano instanciado a partir do template.
 * Idempotente: reusa itens existentes pelo mesmo par (empresa, chave) e só
 * cria os que faltam. Retorna os itens da empresa já atualizados.
 */
export async function inicializarChecklist(empresaId: string): Promise<ChecklistItem[]> {
  const [template, existentes] = await Promise.all([
    listarTemplate(),
    listarItensEmpresa(empresaId),
  ])

  if (template.length === 0) return existentes

  const porChave = new Map(existentes.map((i) => [chaveItem(i), i]))
  const faltantes: Array<Promise<unknown>> = []

  for (const t of template) {
    if (porChave.has(chaveItem(t))) continue
    faltantes.push(
      pb
        .collection(COLECAO)
        .create<RecordModel>({
          empresa: empresaId,
          bloco: t.bloco,
          area: t.area,
          subsecao: t.subsecao,
          descricao: t.descricao,
          prazo: t.prazo,
          responsavel: t.responsavel,
          criticidade: t.criticidade,
          status: 'pendente',
        })
        .catch((e) => {
          console.warn('[Checklist] falha ao instanciar item do template:', e)
        }),
    )
  }

  if (faltantes.length > 0) await Promise.all(faltantes)

  return listarItensEmpresa(empresaId)
}

/**
 * Conclui o item com data e observação (data vazia volta para hoje).
 * status 'concluido' + data_conclusao.
 */
export async function concluirItem(
  itemId: string,
  dados: { data_conclusao?: string; observacao?: string },
): Promise<ChecklistItem> {
  const payload: Record<string, any> = { status: 'concluido' }
  if (dados.data_conclusao !== undefined) payload.data_conclusao = dados.data_conclusao
  if (dados.observacao !== undefined) payload.observacao = dados.observacao
  const rec = await pb.collection(COLECAO).update<RecordModel>(itemId, payload)
  return paraItem(rec)
}

/**
 * Reabre o item (volta para 'pendente', limpa data de conclusão).
 */
export async function reabrirItem(itemId: string): Promise<ChecklistItem> {
  const rec = await pb.collection(COLECAO).update<RecordModel>(itemId, {
    status: 'pendente',
    data_conclusao: '',
  })
  return paraItem(rec)
}

/** Salva status/observação/evidência livre (edição do modal). */
export async function salvarItem(
  itemId: string,
  dados: {
    status?: StatusItem | string
    data_conclusao?: string
    observacao?: string
    evidencia?: string
    responsavel?: string
  },
): Promise<ChecklistItem> {
  const payload: Record<string, any> = {}
  if (dados.status !== undefined) payload.status = dados.status
  if (dados.data_conclusao !== undefined) payload.data_conclusao = dados.data_conclusao
  if (dados.observacao !== undefined) payload.observacao = dados.observacao
  if (dados.evidencia !== undefined) payload.evidencia = dados.evidencia
  if (dados.responsavel !== undefined) payload.responsavel = dados.responsavel
  const rec = await pb.collection(COLECAO).update<RecordModel>(itemId, payload)
  return paraItem(rec)
}

/**
 * % de progresso por empresa: busca SOMENTE os itens instanciais da empresa e
 * calcula concluídos/total. Leve o suficiente para a coluna da /carteira
 * (carrega só os campos de status).
 */
export async function progressoPorEmpresa(
  empresaId: string,
): Promise<{ total: number; concluidos: number }> {
  if (!empresaId) return { total: 0, concluidos: 0 }
  const itens = await listarItensEmpresa(empresaId)
  return {
    total: itens.length,
    concluidos: itens.filter((i) => i.status === 'concluido').length,
  }
}

/**
 * % de progresso em lote para várias empresas (coluna da /carteira).
 * Uma requisição por empresa em paralelo — carteiras grandes paginam por lote
 * e o memo evita refetch no render.
 */
export async function progressoPorEmpresas(
  empresaIds: string[],
): Promise<Record<string, { total: number; concluidos: number }>> {
  const saida: Record<string, { total: number; concluidos: number }> = {}
  const ids = [...new Set(empresaIds.filter(Boolean))]
  await Promise.all(
    ids.map(async (id) => {
      saida[id] = await progressoPorEmpresa(id)
    }),
  )
  return saida
}

// ---------------------------------------------------------------------------
// Fase 2 — evidência em arquivo (PDF/JPG/PNG até 10MB)
// ---------------------------------------------------------------------------

export const EVIDENCIA_TAMANHO_MAX = 10 * 1024 * 1024 // 10MB
export const EVIDENCIA_MIMES_ACEITOS = ['application/pdf', 'image/jpeg', 'image/png'] as const

const EXTENSAO_POR_MIME: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
}

export interface ValidacaoArquivo {
  ok: boolean
  erro?: string
}

/** Valida tipo (PDF/JPG/PNG) e tamanho (10MB) antes do upload — mensagem clara. */
export function validarArquivoEvidencia(file: File): ValidacaoArquivo {
  const tipo = (file.type || '').toLowerCase()
  if (!EVIDENCIA_MIMES_ACEITOS.includes(tipo as any)) {
    return {
      ok: false,
      erro:
        'Formato não permitido. Envie um arquivo PDF, JPG ou PNG' +
        (tipo ? ` (recebido: ${tipo})` : '') +
        '.',
    }
  }
  if (file.size > EVIDENCIA_TAMANHO_MAX) {
    const mb = Math.floor(EVIDENCIA_TAMANHO_MAX / (1024 * 1024))
    return {
      ok: false,
      erro: `Arquivo muito grande (${(file.size / (1024 * 1024)).toFixed(1)}MB). O limite é de ${mb}MB.`,
    }
  }
  return { ok: true }
}

/** Nome do arquivo anexado (string vazia quando o item não tem evidência). */
export function nomeArquivoEvidencia(item: Pick<ChecklistItem, 'evidencia_arquivo'>): string {
  return item.evidencia_arquivo || ''
}

/** É imagem (JPG/PNG) — para mostrar miniatura em vez de ícone de PDF. */
export function evidenciaEhImagem(item: Pick<ChecklistItem, 'evidencia_arquivo'>): boolean {
  const nome = nomeArquivoEvidencia(item).toLowerCase()
  return nome.endsWith('.jpg') || nome.endsWith('.jpeg') || nome.endsWith('.png')
}

/**
 * URL do anexo protegido com token de ARQUIVO válido, gerado na hora.
 *
 * (bug v0.0.482) Com o campo file protegido (migração 0084), o PocketBase
 * rejeita o token do authStore no query string: exige o token de arquivo
 * próprio (`pb.files.getToken()`), de vida curta. Gerar na URL pré-montada
 * (guardada no JSX) deixava o link morto — o token precisa ser pedido AO
 * ABRIR, a cada clique.
 */
export async function urlArquivoEvidencia(
  item: Pick<ChecklistItem, 'id' | 'evidencia_arquivo'>,
): Promise<string> {
  const nome = nomeArquivoEvidencia(item)
  if (!nome || !item.id) return ''
  const token = await pb.files.getToken()
  const u = new URL(pb.files.getURL({ id: item.id, collectionName: COLECAO } as any, nome))
  u.searchParams.set('token', token)
  return u.toString()
}

/**
 * Envia o arquivo como evidência de conclusão do item (multipart/form-data).
 * Valida tipo/tamanho ANTES do upload com mensagem clara em português.
 */
export async function anexarEvidencia(itemId: string, arquivo: File): Promise<ChecklistItem> {
  const validacao = validarArquivoEvidencia(arquivo)
  if (!validacao.ok) {
    throw new Error(validacao.erro)
  }

  // PocketBase: para trocar um arquivo single, o FormData precisa do nome com
  // o índice — e para REMOVER, campo vazio. Aqui sempre substitui.
  const nomeSeguro = (arquivo.name || 'evidencia').replace(/[^\w.-]+/g, '_')
  const fd = new FormData()
  fd.append('evidencia_arquivo', arquivo, nomeSeguro)

  const rec = await pb.collection(COLECAO).update<RecordModel>(itemId, fd)
  return paraItem(rec)
}

/** Remove o anexo de evidência do item (campo file vazio no update). */
export async function removerEvidencia(itemId: string): Promise<ChecklistItem> {
  const fd = new FormData()
  fd.append('evidencia_arquivo', '')
  const rec = await pb.collection(COLECAO).update<RecordModel>(itemId, fd)
  return paraItem(rec)
}
