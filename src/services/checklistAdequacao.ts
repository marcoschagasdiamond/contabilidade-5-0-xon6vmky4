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
