/**
 * Triagem em lote — lógica compartilhada da tela "Meus Serviços"
 * (módulo Serviços na Reforma, fatia 2).
 *
 * Divide a lista colada (tolerante a vírgula/espaço, ignora cabeçalhos),
 * resolve cada código contra itens_lc116_nbs + cclass_trib_nfse e conta as
 * situações (zerado / redução parcial / sem redução / para conferir / não
 * encontrado), no mesmo formato dos contadores da aba "MEUS SERVIÇOS" da
 * planilha do usuário.
 *
 * Desempate do Leia-me (igual à Consulta, fatia 1): regra geral (000001) quando
 * possível; senão o primeiro código do Anexo VIII para o NBS (ordem de código),
 * com os demais em "Outros cClassTrib possíveis".
 */
import type { CClassTribNfse, ReducaoServicosLc214 } from '@/services/servicosReforma'
import { normalizarParaBusca } from '@/services/matrizArtigos'
import {
  calcularServico,
  fmtBrl,
  fmtPct,
  type ItemLc116Nbs,
  type ParametroAno,
  type SegurancaFicha,
} from '@/lib/servicosReforma'

/** Ficha unificada — mesmo formato da tela de Consulta (fatia 1). */
export interface FichaServico {
  titulo: string
  descricao: string
  cclass: string
  nomeCclass?: string
  tratamento: string
  reducaoIbs: number
  reducaoCbs: number
  seguranca: SegurancaFicha
  condicao: string
  localIncidenciaIbs: string
  outrosCclass?: string
  baseLegal: string
  linkNorma?: string
  variaPorNbs: boolean
}

export type OrigemFicha = 'item_lc116' | 'cclass_trib' | 'nbs'

/** Rótulos + paleta dos chips "Segurança do enquadramento" (compartilhada). */
export const ROTULO_SEGURANCA: Record<SegurancaFicha, { texto: string; classe: string }> = {
  lista_oficial: { texto: 'Lista oficial', classe: 'bg-green-100 text-green-800' },
  conferir_condicao: {
    texto: 'Lista oficial — conferir condição',
    classe: 'bg-yellow-100 text-yellow-900',
  },
  validar_contador: { texto: 'Validar com o contador', classe: 'bg-orange-100 text-orange-900' },
  regra_geral: { texto: 'Regra geral', classe: 'bg-gray-100 text-gray-700' },
}

const ROTULO_TIPO: Record<OrigemFicha, string> = {
  item_lc116: 'Item LC 116',
  nbs: 'NBS',
  cclass_trib: 'cClassTrib',
}

/**
 * Rótulo do tipo de origem, tolerante: `tipo` é opcional em LinhaResultado
 * (linhas "não encontrado" e dados inesperados do banco podem chegar sem ele),
 * e um valor desconhecido não pode derrubar a página com exceção de render.
 */
export const rotuloTipo = (o: OrigemFicha | undefined | null): string =>
  (o && ROTULO_TIPO[o]) || 'Origem não informada'

/** Rótulo curto da situação da linha (coluna "Situação" da planilha). */
export function rotuloSituacao(ficha: FichaServico): string {
  const redMaior = Math.max(ficha.reducaoIbs ?? 0, ficha.reducaoCbs ?? 0)
  if (redMaior >= 100) return 'Zerado (100%)'
  if (redMaior > 0) return `Redução parcial (${fmtPct(redMaior)})`
  return 'Sem redução'
}

/** Rótulo da coluna "O que conferir" — a condição em linguagem prática. */
export const oQueConferir = (f: FichaServico) => f.condicao || '—'

function fichaDoItem(item: ItemLc116Nbs, ccPorCodigo: Map<string, CClassTribNfse>): FichaServico {
  const cclass = ccPorCodigo.get(item.cclass_trib)
  return {
    titulo: `Item ${item.item_lc116} da LC 116${item.subitem_nbs ? ` · NBS ${item.subitem_nbs}` : ''}`,
    descricao: item.descricao,
    cclass: item.cclass_trib,
    nomeCclass: cclass?.nome_resumido,
    tratamento: item.tratamento,
    reducaoIbs: item.reducao_ibs ?? 0,
    reducaoCbs: item.reducao_cbs ?? 0,
    seguranca: item.seguranca,
    condicao: item.condicao,
    localIncidenciaIbs: item.local_incidencia_ibs,
    outrosCclass: item.outros_cclass_possiveis,
    baseLegal: item.base_legal,
    linkNorma: cclass?.link_norma,
    variaPorNbs: !!item.varia_por_nbs,
  }
}

function fichaDoCclass(c: CClassTribNfse): FichaServico {
  return {
    titulo: `cClassTrib ${c.codigo} — ${c.nome_resumido}`,
    descricao: c.descricao_completa,
    cclass: c.codigo,
    nomeCclass: c.nome_resumido,
    tratamento: `${c.cst_descricao} (IBS −${fmtPct(c.reducao_ibs ?? 0)} / CBS −${fmtPct(c.reducao_cbs ?? 0)})`,
    reducaoIbs: c.reducao_ibs ?? 0,
    reducaoCbs: c.reducao_cbs ?? 0,
    // CONFIRMADO cai como lista oficial; senão validar com o contador.
    seguranca: c.marca === 'CONFIRMADO' ? 'lista_oficial' : 'validar_contador',
    condicao: c.base_legal,
    localIncidenciaIbs:
      'Conforme o local de realização da operação (LC 214/2025, art. 11) — varie por serviço.',
    baseLegal: c.base_legal,
    linkNorma: c.link_norma,
    variaPorNbs: false,
  }
}

/** true quando a linha é um cabeçalho de planilha (ex. "Código", "Serviço"). */
function ehCabecalho(linha: string): boolean {
  return /^[A-Za-zÀ-ú\s()%./-]*$/.test(linha) && !/\d/.test(linha)
}

/**
 * Divide o texto colado em códigos, um por entrada: quebra por vírgula,
 * ponto-e-vírgula ou quebra de linha (cada vírgula vira nova linha, como na
 * planilha). Ignora vazios, cabeçalhos e linhas sem dígito algum.
 */
export function dividirLinhasCodigo(texto: string): string[] {
  return texto
    .split(/[\n,;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && /\d/.test(l) && !ehCabecalho(l))
}

/**
 * Desempate do Leia-me: regra geral (000001) quando possível; senão o primeiro
 * código do Anexo VIII para o NBS (ordem de código).
 */
export function elegerCclass(itens: ItemLc116Nbs[]): ItemLc116Nbs | null {
  if (itens.length === 0) return null
  const regraGeral = itens.find((i) => i.cclass_trib === '000001')
  if (regraGeral) return regraGeral
  return [...itens].sort((a, b) => a.cclass_trib.localeCompare(b.cclass_trib))[0]
}

/** Resolve UM código digitado: cClassTrib exato → item/subitem NBS → texto. */
export function resolverCodigo(
  bruto: string,
  itens: ItemLc116Nbs[],
  ccPorCodigo: Map<string, CClassTribNfse>,
): { ficha: FichaServico; tipo: OrigemFicha } | null {
  const alvo = bruto.trim().replace(/\s+/g, '')
  if (!alvo) return null

  // 1) cClassTrib exato (000001, 200056…)
  const cc = ccPorCodigo.get(alvo)
  if (cc) return { ficha: fichaDoCclass(cc), tipo: 'cclass_trib' }

  const alvoSemPonto = alvo.replace(/\./g, '')
  const itensCasados = itens.filter((i) => {
    const itemNorm = String(i.item_lc116 || '').replace(/\./g, '')
    const nbsNorm = String(i.subitem_nbs || '').replace(/\./g, '')
    return itemNorm === alvoSemPonto || (nbsNorm !== '' && nbsNorm === alvoSemPonto)
  })

  // 2) item/subitem — elege o cClassTrib pela regra do Leia-me
  const eleito = elegerCclass(itensCasados)
  if (eleito) {
    const eNbs = String(eleito.subitem_nbs || '').replace(/\./g, '') === alvoSemPonto
    return { ficha: fichaDoItem(eleito, ccPorCodigo), tipo: eNbs ? 'nbs' : 'item_lc116' }
  }

  // 3) último recurso — texto da descrição/chaves
  const alvoBusca = normalizarParaBusca(alvo)
  const porTexto = itens.find((i) =>
    alvoBusca
      .split(' ')
      .filter((p) => p.length > 0)
      .every((p) =>
        normalizarParaBusca([i.descricao, i.chaves_busca].filter(Boolean).join(' ')).includes(p),
      ),
  )
  if (porTexto) return { ficha: fichaDoItem(porTexto, ccPorCodigo), tipo: 'item_lc116' }

  return null
}

export interface LinhaResultado {
  bruto: string
  tipo?: OrigemFicha
  ficha?: FichaServico
}

export interface ContadoresTriagem {
  totalServicos: number
  zerados: number
  comReducaoParcial: number
  semReducao: number
  paraConferir: number
  naoEncontrado: number
}

/** Contadores do topo — mesma nomenclatura da aba MEUS SERVIÇOS. */
export function contarTriagem(
  linhas: LinhaResultado[],
  _itens?: ItemLc116Nbs[],
  _ccPorCodigo?: Map<string, CClassTribNfse>,
): ContadoresTriagem {
  let zerados = 0
  let comReducaoParcial = 0
  let semReducao = 0
  let paraConferir = 0
  let naoEncontrado = 0

  for (const l of linhas) {
    if (!l.ficha) {
      naoEncontrado += 1
      continue
    }
    const situacao = rotuloSituacao(l.ficha)
    if (situacao.startsWith('Zerado')) zerados += 1
    else if (situacao.startsWith('Redução parcial')) comReducaoParcial += 1
    else semReducao += 1
    if (l.ficha.seguranca === 'conferir_condicao' || l.ficha.seguranca === 'validar_contador') {
      paraConferir += 1
    }
  }

  return {
    totalServicos: linhas.length,
    zerados,
    comReducaoParcial,
    semReducao,
    paraConferir,
    naoEncontrado,
  }
}

/** Calcula IBS+CBS (R$) de uma ficha para um ano — usa o motor da fatia 1. */
export function calcularLinha(
  ficha: FichaServico,
  valor: number,
  ano: number,
  parametros: ParametroAno[],
): { ibs: number; cbs: number; total: number; pctEfetiva: number; textoR$: string } | null {
  if (!(valor > 0)) return null
  try {
    const r = calcularServico(
      valor,
      ano,
      { reducao_ibs: ficha.reducaoIbs, reducao_cbs: ficha.reducaoCbs },
      parametros,
    )
    const pctEfetiva = r.aliquotaIbsEfetiva + r.aliquotaCbsEfetiva
    return {
      ibs: r.ibs,
      cbs: r.cbs,
      total: r.ibs + r.cbs,
      pctEfetiva,
      textoR$: fmtBrl(r.ibs + r.cbs),
    }
  } catch {
    return null
  }
}

/** Reduções da LC 214 relevantes para o cClassTrib da ficha (coluna de apoio). */
export function reducoesDaFicha(
  ficha: FichaServico,
  reducoes: ReducaoServicosLc214[],
): ReducaoServicosLc214[] {
  return reducoes.filter((r) => r.cclass_trib_vinculados?.includes(ficha.cclass))
}
