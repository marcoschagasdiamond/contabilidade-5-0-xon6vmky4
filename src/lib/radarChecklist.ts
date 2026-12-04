import pb from '@/lib/pocketbase/client'

/**
 * Fase 3 (Frente 1) — Integração Checklist ↔ Radar Legislativo.
 *
 * O Radar Legislativo grava cada ocorrência como um registro da coleção
 * `notificacoes_tributarias` (migração 0033, expandida nas 0035/0041),
 * alimentado pelo pb_hook `radar_tributario.js` (varredura semanal + manual
 * em /radar/sincronizar, incluindo a fonte LexML/SRU e a API de Normas do
 * Senado). Cada registro tem: titulo, mensagem, tipo (aliquota_nova |
 * legislacao_nova | alerta_senado | tese_jurisprudencia), tributo, ano,
 * fonte, link_acao e created.
 *
 * A correspondência item do checklist ↔ ocorrência é POR TEMA: cada item do
 * template (chave bloco::subsecao::descricao) tem um conjunto de palavras-
 * chave em MAIÚSCULAS; uma ocorrência casa quando alguma das palavras-chave
 * aparece no título OU na mensagem dela. Simples, robusto e degradável:
 * sem ocorrências, o serviço devolve mapa vazio e o item não mostra nada.
 */

export interface OcorrenciaRadar {
  id: string
  titulo: string
  mensagem: string
  tipo: string
  tributo: string
  ano?: number
  fonte: string
  link_acao?: string
  created?: string
}

/** Normaliza para comparação (minúsculas, sem acento). */
function normalizar(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

const COLECAO = 'notificacoes_tributarias'

/**
 * Lista as ocorrências do Radar (coleção notificacoes_tributarias).
 * Degradável: qualquer falha (coleção vazia, rede, sem token) devolve [].
 * A regra de lista da coleção é pública; o gotcha de "200 com zero itens sem
 * token" aqui só significa menos badges — comportamento aceitável.
 */
export async function listarOcorrenciasRadar(): Promise<OcorrenciaRadar[]> {
  try {
    const recs = await pb.collection(COLECAO).getFullList<any>({
      sort: '-created',
      limit: 200,
    })
    return recs.map((r: any) => ({
      id: r.id,
      titulo: r.titulo || '',
      mensagem: r.mensagem || '',
      tipo: r.tipo || '',
      tributo: r.tributo || '',
      ano: typeof r.ano === 'number' ? r.ano : undefined,
      fonte: r.fonte || '',
      link_acao: r.link_acao || '',
      created: r.created,
    }))
  } catch (err) {
    console.warn('[Checklist] Erro ao listar ocorrências do Radar:', err)
    return []
  }
}

// ---------------------------------------------------------------------------
// Mapeamento tema ↔ palavras-chave
// ---------------------------------------------------------------------------

/** Grupos de palavras-chave por tema (já em texto normalizado, sem acento). */
export const TEMAS_RADAR: Record<string, string[]> = {
  ibs_cbs: [
    'ibs',
    'cbs',
    'imposto sobre bens e servicos',
    'contribuicao sobre bens e servicos',
    'aliquota de referencia',
    'aliquota',
    'transicao',
    'reforma tributaria',
    'lc 214',
    'lc214',
  ],
  imposto_seletivo: [
    'imposto seletivo',
    'is ',
    'seletivo',
    'siniscal',
    'bebidas',
    'cigarro',
    'veiculos',
    'bets',
  ],
  creditos: [
    'credito',
    'creditos',
    'nao cumulatividade',
    'nao cumulativo',
    'recuperacao de credito',
    'recuperacao',
    'credito presumido',
    'aproveitamento',
  ],
  nf_faturamento: [
    'nota fiscal',
    'nf-e',
    'nfse',
    'nfs-e',
    'faturamento',
    'documento fiscal',
    'emissao',
    'dfe',
  ],
  sistema_erp: [
    'erp',
    'sistema',
    'ti',
    'tecnologia',
    'integracao',
    'xml',
    'sped',
    'efd',
    'escrituracao',
  ],
  pis_cofins: ['pis', 'cofins', 'pis/cofins', 'contribuicoes'],
  icms_iss: ['icms', 'iss', 'issqn', 'difal', 'substituicao tributaria', 'st '],
  ipi: ['ipi', 'produtos industrializados'],
  irpj_csll: ['irpj', 'csll', 'imposto de renda', 'lucro real', 'lucro presumido'],
  folha: ['inss', 'folha', 'cprb', 'salario educacao', 'previdencia'],
  simples: ['simples nacional', 'das ', 'mpe', 'microempresa', 'pequeno porte'],
  jurisprudencia: ['stf', 'stj', 'jurisprudencia', 'tese', 'repercussao geral', 'acordao', 'tema '],
}

/**
 * Detecta os temas de um item do checklist a partir do texto livre
 * (subseção + descrição, que é a trilha textual do template).
 */
export function temasDoItem(item: { subsecao?: string; descricao?: string }): string[] {
  const texto = normalizar(`${item.subsecao || ''} ${item.descricao || ''}`)
  const temas: string[] = []
  for (const [tema, keywords] of Object.entries(TEMAS_RADAR)) {
    if (keywords.some((k) => texto.includes(k))) temas.push(tema)
  }
  return temas
}

/**
 * Palavras-chave por TEMA → mapeamento item ↔ ocorrência.
 * Um item casa com uma ocorrência quando qualquer palavra-chave de QUALQUER
 * tema do item aparece no título ou na mensagem da ocorrência.
 */
export function ocorrenciasRelacionadasAoItem(
  item: Pick<ChecklistItemParaRadar, 'subsecao' | 'descricao'>,
  ocorrencias: OcorrenciaRadar[],
): OcorrenciaRadar[] {
  const textoItem = normalizar(`${item.subsecao || ''} ${item.descricao || ''}`)
  const temas = Object.entries(TEMAS_RADAR).filter(([, keywords]) =>
    keywords.some((k) => textoItem.includes(k)),
  )
  if (temas.length === 0) return []

  return ocorrencias.filter((o) => {
    const textoOcorrencia = normalizar(`${o.titulo} ${o.mensagem} ${o.tributo}`)
    return temas.some(([, keywords]) => keywords.some((k) => textoOcorrencia.includes(k)))
  })
}

export interface ChecklistItemParaRadar {
  subsecao?: string
  descricao?: string
}

/**
 * Monta o mapa chave do item (bloco::subsecao::descricao) → ocorrências.
 * Uma única chamada ao banco alimenta todos os badges da tela.
 */
export function mapaOcorrenciasPorItem(
  itens: Array<Pick<ChecklistItemParaRadar, 'subsecao' | 'descricao'>>,
  ocorrencias: OcorrenciaRadar[],
  chaveDe: (i: { bloco: number; subsecao: string; descricao: string }) => string,
): Map<string, OcorrenciaRadar[]> {
  const mapa = new Map<string, OcorrenciaRadar[]>()
  if (ocorrencias.length === 0) return mapa
  for (const item of itens) {
    const rel = ocorrenciasRelacionadasAoItem(item, ocorrencias)
    if (rel.length > 0) {
      const chave = chaveDe(item as { bloco: number; subsecao: string; descricao: string })
      mapa.set(chave, rel)
    }
  }
  return mapa
}

/** Rótulo curto do tipo da ocorrência para o popover. */
export function rotuloTipoOcorrencia(tipo: string): string {
  switch (tipo) {
    case 'aliquota_nova':
      return 'Alíquota nova'
    case 'legislacao_nova':
      return 'Legislação nova'
    case 'alerta_senado':
      return 'Alerta Senado'
    case 'tese_jurisprudencia':
      return 'Tese / Jurisprudência'
    default:
      return 'Ocorrência'
  }
}

/** Data formatada pt-BR a partir do created (ISO) — vazio se inválido. */
export function dataOcorrencia(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString('pt-BR')
}

/** Link para ver no Radar: link_acao da ocorrência, ou a página do Radar. */
export function linkRadar(ocorrencia: Pick<OcorrenciaRadar, 'link_acao'>): string {
  return ocorrencia.link_acao || '/legislacao'
}
