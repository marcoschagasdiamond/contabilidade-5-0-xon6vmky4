/**
 * Consulta NCM/NBS/cClassTrib — motor de busca e cálculo da ficha ANTES × DEPOIS.
 *
 * Fontes (ambas curadas, NADA consultado em serviço externo):
 * - src/data/cClassTribCatalogo.ts — códigos cClassTrib com fundamentação legal
 *   (conferidos nos exemplos-oficiais do repo ReceitaFederal/calculadora-rtc v1.6.1);
 * - src/data/tabelaNcmLc214.ts — NCM/NBS com tratamentos/reduções da LC 214/2025.
 *
 * A busca usa normalizarParaBusca() (mesma regra da Consulta Artigo a Artigo):
 * minúsculas, sem diacríticos e sem pontuação — "arroz", "ARROZ", "1006.30.21"
 * e "10063021" casam com o mesmo registro.
 *
 * A conferência dos 3 casos-oficiais RTC (casosOficiaisRtc.ts) reproduz as
 * memúrias de cálculo oficiais com as alíquotas informadas na operação dos
 * exemplos (CBS 8,8% · IBS 0,1% em 2027, dhFatoGerador 2027-03-10) — é a
 * validação de que a ficha bate com o RTC. NENHUMA fórmula da Calculadora é
 * alterada aqui: este módulo é só consulta/exibição.
 */

import { CATALOGO_C_CLAS_TRIB, type EntradaCClasTrib } from '@/data/cClassTribCatalogo'
import { TABELA_CURADA_NCM, type ItemNcmCurado } from '@/data/tabelaNcmLc214'
import { normalizarParaBusca } from '@/services/matrizArtigos'

/** CBS de referência TCU 2027 (deliberação plenária de 28/10/2026). */
export const ALIQUOTA_CBS_REFERENCIA_PADRAO = 11.3468
/**
 * IBS de referência por complemento estimado até o total IVA dual de ~28,4%
 * (projeção corrente) — EDITÁVEL na ficha e sinalizado como estimativa.
 */
export const ALIQUOTA_IBS_REFERENCIA_PADRAO = 17.0532
/** Imposto Seletivo padrão da ficha (caso-oficial RTC 2: ad valorem 10% da cerveja). */
export const ALIQUOTA_IS_PADRAO = 10
/** ICMS estimado padrão do comparativo ANTES (editável, sempre sinalizado). */
export const ICMS_ESTIMADO_PADRAO = 18

export type TipoCodigoConsulta = 'NCM' | 'NBS' | 'cClassTrib'

export interface ResultadoConsulta {
  codigo: string
  tipo: TipoCodigoConsulta
  titulo: string
  detalhe: string
  cClassTrib?: EntradaCClasTrib
  itemNcm?: ItemNcmCurado
  score: number
}

export interface FichaConsulta {
  codigo: string
  tipo: TipoCodigoConsulta
  descricao: string
  detalhe: string
  cClassTrib?: EntradaCClasTrib
  itemNcm?: ItemNcmCurado
  /** Redução da LC 214/2025: 0 / 30 / 60 / 100 (%). */
  reducaoPercentual: number
  baseLegalReducao: string
  isAplicavel: boolean
  origem: string
}

// ---------------------------------------------------------------------------
// BUSCA
// ---------------------------------------------------------------------------

const REDUCOES_CCLASTRIB_CONHECIDAS: Record<string, number> = {
  '200003': 100, // cesta básica — redução 100% (caso-oficial RTC 1)
  '200004': 100, // dispositivos médicos — redução 100%
  '200028': 60, // educação — redução 60% (caso-oficial RTC 3)
  '200029': 60, // saúde humana — redução 60%
  '200032': 60, // medicamentos — redução 60%
  '200033': 60, // nutrição enteral — redução 60%
  '200034': 60, // alimentos Anexo VII — redução 60%
  '000001': 0, // regime regular com Imposto Seletivo (caso-oficial RTC 2)
}

function reducaoDeCclasTrib(e: EntradaCClasTrib): number {
  const conhecida = REDUCOES_CCLASTRIB_CONHECIDAS[e.codigo]
  if (conhecida !== undefined) return conhecida
  const d = normalizarParaBusca(`${e.descricao} ${e.teseRelacionada}`)
  if (d.includes('100')) return 100
  if (d.includes('60')) return 60
  if (d.includes('30')) return 30
  return 0
}

function reducaoDeItemNcm(n: ItemNcmCurado): { reducao: number; baseLegal: string } {
  switch (n.categoria) {
    case 'cesta_basica_anexo_xii':
      return { reducao: 100, baseLegal: n.anexoReferencia }
    case 'reducao_60':
      return { reducao: 60, baseLegal: n.anexoReferencia }
    case 'reducao_30':
      return { reducao: 30, baseLegal: n.anexoReferencia }
    default:
      return {
        reducao: 0,
        baseLegal:
          n.categoria === 'monofasico_imposto_seletivo'
            ? 'LC 214/2025 — regime monofásico / Imposto Seletivo'
            : n.anexoReferencia,
      }
  }
}

function buscarCclasTrib(termoNormalizado: string): ResultadoConsulta[] {
  return CATALOGO_C_CLAS_TRIB.flatMap((e) => {
    const resultados: ResultadoConsulta[] = []
    const casa = (alvo: string) => normalizarParaBusca(String(alvo)).includes(termoNormalizado)

    // O código cClassTrib em si (ou sua descrição/tese) casou o termo.
    if (casa(e.codigo) || casa(e.descricao) || casa(e.teseRelacionada)) {
      resultados.push({
        codigo: e.codigo,
        tipo: 'cClassTrib',
        titulo: `cClassTrib ${e.codigo} — ${e.teseRelacionada}`,
        detalhe: e.descricao,
        cClassTrib: e,
        score: normalizarParaBusca(e.codigo) === termoNormalizado ? 100 : 10,
      })
    }
    // NCM/NBS VINCULADA casou o termo: a ficha tem que abrir POR esse código
    // (senão buscar '122011200' abriria ficha '200028' e a conferência RTC
    // não casaria). O merge do buscarConsulta junta com a tabela NCM depois.
    for (const ncm of e.codigosNcmNbs ?? []) {
      if (casa(ncm)) {
        resultados.push({
          codigo: ncm,
          tipo: 'NBS',
          titulo: `${ncm} — ${e.teseRelacionada}`,
          detalhe: `${e.descricao} · cClassTrib ${e.codigo}`,
          cClassTrib: e,
          score: normalizarParaBusca(ncm) === termoNormalizado ? 100 : 10,
        })
      }
    }
    return resultados
  })
}

function buscarTabelaNcm(termoNormalizado: string): ResultadoConsulta[] {
  return TABELA_CURADA_NCM.flatMap((n) => {
    const alvos = [
      n.codigo,
      n.codigoLimpo,
      n.descricao,
      n.categoriaRotulo,
      n.anexoReferencia,
      n.aliquotaEfetivaTexto,
    ]
    const achou = alvos.some((a) => normalizarParaBusca(String(a)).includes(termoNormalizado))
    if (!achou) return []
    return [
      {
        codigo: n.codigoLimpo,
        tipo: 'NCM' as const,
        titulo: `${n.codigo} — ${n.descricao}`,
        detalhe: `${n.categoriaRotulo} · ${n.anexoReferencia}`,
        itemNcm: n,
        score: n.codigoLimpo === termoNormalizado ? 100 : 10,
      },
    ]
  })
}

/**
 * Busca por código (NCM/NBS/cClassTrib) ou descrição, com acento/ponto/caixa
 * normalizados. Resultados deduplicados: quando o mesmo código aparece nas duas
 * fontes (ex. arroz no catálogo cClassTrib e na tabela NCM), a ficha única junta
 * as duas proveniências.
 */
export function buscarConsulta(termo: string): ResultadoConsulta[] {
  const t = normalizarParaBusca(termo)
  if (!t) return []
  const brutos = [...buscarCclasTrib(t), ...buscarTabelaNcm(t)]
  const porChave = new Map<string, ResultadoConsulta>()
  for (const r of brutos) {
    const chave = normalizarParaBusca(r.codigo)
    const existente = porChave.get(chave)
    if (!existente) {
      porChave.set(chave, r)
      continue
    }
    porChave.set(chave, {
      ...existente,
      cClassTrib: r.cClassTrib ?? existente.cClassTrib,
      itemNcm: r.itemNcm ?? existente.itemNcm,
      score: Math.max(existente.score, r.score),
    })
  }
  return [...porChave.values()].sort(
    (a, b) =>
      b.score - a.score ||
      normalizarParaBusca(a.codigo).localeCompare(normalizarParaBusca(b.codigo)),
  )
}

/** Monta a ficha do resultado selecionado (redução, base legal, IS). */
export function resolverFicha(r: ResultadoConsulta): FichaConsulta {
  let reducao = 0
  let baseLegal = ''
  if (r.cClassTrib) {
    reducao = reducaoDeCclasTrib(r.cClassTrib)
    baseLegal = r.cClassTrib.fundamentacaoLegal
  }
  if (r.itemNcm) {
    const viaTabela = reducaoDeItemNcm(r.itemNcm)
    // A tabela NCM é a fonte do tratamento do produto: prevalece quando diverge.
    reducao = r.cClassTrib ? Math.max(reducao, viaTabela.reducao) : viaTabela.reducao
    baseLegal = baseLegal ? `${baseLegal} · ${viaTabela.baseLegal}` : viaTabela.baseLegal
  }
  const textoIs = normalizarParaBusca(
    `${r.cClassTrib?.descricao ?? ''} ${r.itemNcm?.categoriaRotulo ?? ''} ${r.itemNcm?.observacaoTributaria ?? ''}`,
  )
  const isAplicavel =
    r.cClassTrib?.codigo === '000001' ||
    r.itemNcm?.categoria === 'monofasico_imposto_seletivo' ||
    textoIs.includes('imposto seletivo')
  return {
    codigo: r.codigo,
    tipo: r.itemNcm ? r.tipo : 'cClassTrib',
    descricao: r.itemNcm?.descricao ?? r.cClassTrib?.teseRelacionada ?? r.titulo,
    detalhe: r.detalhe,
    cClassTrib: r.cClassTrib,
    itemNcm: r.itemNcm,
    reducaoPercentual: reducao,
    baseLegalReducao: baseLegal || 'LC 214/2025',
    isAplicavel,
    origem: [
      r.cClassTrib ? 'Catálogo cClassTrib curado' : null,
      r.itemNcm ? 'Tabela NCM LC 214/2025' : null,
    ]
      .filter(Boolean)
      .join(' + '),
  }
}

/** Atalho usado pela página: busca + ficha do melhor resultado. */
export function obterFichaPorTermo(termo: string): {
  ficha?: FichaConsulta
  resultados: ResultadoConsulta[]
} {
  const resultados = buscarConsulta(termo)
  if (resultados.length === 0) return { resultados }
  return { ficha: resolverFicha(resultados[0]), resultados }
}

// ---------------------------------------------------------------------------
// COMPARATIVO ANTES × DEPOIS (base R$ 1.000 de receita)
// ---------------------------------------------------------------------------

const r2 = (v: number) => Math.round(v * 100) / 100

export interface CronoAno {
  ano: number
  aliquotaCbs: number // % efetiva já com a redução aplicada
  aliquotaIbs: number
  valorCbs: number
  valorIbs: number
  valorIs: number
  totalDepois: number
}

export interface ComparativoAntesDepois {
  baseCalculo: number
  reducaoPercentual: number
  antes: { pis: number; cofins: number; ipi: number; icms: number; total: number }
  anos: CronoAno[]
  totalDepois2033: number
  /** antes(2033 equiv.) − depois(2033) sobre R$ 1.000: negativo = economia. */
  deltaPorMil: number
}

/** Cronograma de transição (LC 214/2025, ADCT arts. 125–130): 2026 teste (CBS 0,9 + IBS 0,1), 2027 CBS integral, IBS 10%→100% de 2028 a 2033. */
const CRONOGRAMA_TRANSICAO: { ano: number; fatorIbs: number }[] = [
  { ano: 2026, fatorIbs: 0 },
  { ano: 2027, fatorIbs: 0 },
  { ano: 2028, fatorIbs: 0.1 },
  { ano: 2029, fatorIbs: 0.25 },
  { ano: 2030, fatorIbs: 0.4 },
  { ano: 2031, fatorIbs: 0.55 },
  { ano: 2032, fatorIbs: 0.75 },
  { ano: 2033, fatorIbs: 1 },
]

export function calcularComparativo(
  ficha: FichaConsulta,
  opcoes: {
    baseCalculo?: number
    aliquotaCbsReferencia?: number
    aliquotaIbsReferencia?: number
    aliquotaIs?: number
    icmsEstimadoPercentual?: number
  } = {},
): ComparativoAntesDepois {
  const base = opcoes.baseCalculo ?? 1000
  const cbsRef = opcoes.aliquotaCbsReferencia ?? ALIQUOTA_CBS_REFERENCIA_PADRAO
  const ibsRef = opcoes.aliquotaIbsReferencia ?? ALIQUOTA_IBS_REFERENCIA_PADRAO
  const aliquotaIs = ficha.isAplicavel ? (opcoes.aliquotaIs ?? ALIQUOTA_IS_PADRAO) : 0
  const icms = opcoes.icmsEstimadoPercentual ?? ICMS_ESTIMADO_PADRAO
  const fatorEfet = 1 - ficha.reducaoPercentual / 100

  // ANTES (estimativa): PIS 1,65% + Cofins 7,6% + IPI (produtos com IS) + ICMS estimado.
  const pis = base * 0.0165
  const cofins = base * 0.076
  // IPI estimado para produtos sujeitos ao IS (classe de cervejas ~10%) — sinalizado na ficha.
  const ipi = ficha.isAplicavel ? base * 0.1 : 0
  const icmsValor = base * (icms / 100)
  const antes = {
    pis: r2(pis),
    cofins: r2(cofins),
    ipi: r2(ipi),
    icms: r2(icmsValor),
    total: r2(pis + cofins + ipi + icmsValor),
  }

  // DEPOIS: seguindo o caso-oficial RTC 2, o IS integra a base do IBS/CBS
  // (base IS 150 + IS 15 = base IBS/CBS 165).
  const vIs = ficha.isAplicavel ? r2(base * (aliquotaIs / 100)) : 0
  const baseIbsCbs = base + vIs

  const anos: CronoAno[] = CRONOGRAMA_TRANSICAO.map(({ ano, fatorIbs }) => {
    const aliquotaCbs = (ano === 2026 ? 0.9 : cbsRef) * fatorEfet
    const aliquotaIbs = (ano === 2026 ? 0.1 : ibsRef * fatorIbs) * fatorEfet
    const valorCbs = r2(baseIbsCbs * (aliquotaCbs / 100))
    const valorIbs = r2(baseIbsCbs * (aliquotaIbs / 100))
    return {
      ano,
      aliquotaCbs: r2(aliquotaCbs),
      aliquotaIbs: r2(aliquotaIbs),
      valorCbs,
      valorIbs,
      valorIs: vIs,
      totalDepois: r2(valorCbs + valorIbs + vIs),
    }
  })

  const totalDepois2033 = anos[anos.length - 1].totalDepois
  return {
    baseCalculo: base,
    reducaoPercentual: ficha.reducaoPercentual,
    antes,
    anos,
    totalDepois2033,
    deltaPorMil: r2(antes.total - totalDepois2033),
  }
}

// ---------------------------------------------------------------------------
// CONFERÊNCIA — 3 casos-oficiais RTC (mesmas memúrias de casosOficiaisRtc.ts)
// ---------------------------------------------------------------------------

export interface ItemConferenciaConsulta {
  rotulo: string
  esperadoOficial: number
  obtidoFicha: number
  bate: boolean
}

export interface ConferenciaRtc {
  numero: number
  titulo: string
  descricao: string
  itens: ItemConferenciaConsulta[]
  bate: boolean
  memoriaOficial: string[]
  memoriaFicha: string[]
}

/** Alíquotas informadas na operação dos exemplos oficiais (2027): CBS 8,8 · IBS 0,1. */
const CBS_CASO = 8.8
const IBS_CASO = 0.1

const CASOS_CONFERENCIA: Record<
  string,
  {
    numero: number
    titulo: string
    descricao: string
    base: number
    baseIs?: number
    esperado: Record<string, number>
  }
> = {
  '10063021': {
    numero: 1,
    titulo: 'Arroz — Cesta Básica Nacional (redução 100%)',
    descricao: 'NCM 10063021 · cClassTrib 200003 · base R$ 100,00 · oficial: vIBS 0,00 e vCBS 0,00',
    base: 100,
    esperado: { vCBS: 0, 'vIBS (UF+Mun)': 0 },
  },
  '22030000': {
    numero: 2,
    titulo: 'Cerveja — com Imposto Seletivo',
    descricao:
      'NCM 22030000 · cClassTrib 000001 · base do IS R$ 150,00 × 10% = vIS 15,00 · base IBS/CBS 165',
    base: 165,
    baseIs: 150,
    esperado: { vIS: 15, vCBS: 14.52, 'vIBS (UF+Mun)': 0.16 },
  },
  '122011200': {
    numero: 3,
    titulo: 'Educação — Redução de 60%',
    descricao: 'NBS 122011200 · cClassTrib 200028 · base R$ 1.200,00 · pRedAliq 60%',
    base: 1200,
    esperado: { 'vIBS (UF+Mun)': 0.48, vCBS: 42.24 },
  },
}

/**
 * Quando a ficha corresponde a um dos 3 casos-oficiais, recalcula os valores
 * com a MESMA memória oficial (UF/Mun arredondados separadamente) e devolve a
 * conferência esperado × obtido. Retorna null para os demais códigos.
 */
export function obterConferenciaRtc(ficha: FichaConsulta): ConferenciaRtc | null {
  const caso = CASOS_CONFERENCIA[normalizarParaBusca(ficha.codigo).replace(/\s/g, '')]
  if (!caso) return null

  const fatorEfet = 1 - ficha.reducaoPercentual / 100
  const vIs = caso.baseIs !== undefined ? r2(caso.baseIs * (ALIQUOTA_IS_PADRAO / 100)) : 0
  const baseIbsCbs = caso.base + vIs
  // Memória oficial: gIBSUF e gIBSMun são arredondados separadamente antes de somar.
  const vIbs = r2(r2((baseIbsCbs * ((IBS_CASO / 2) * fatorEfet)) / 100) * 2)
  const vCbs = r2((baseIbsCbs * (CBS_CASO * fatorEfet)) / 100)

  const obtido: Record<string, number> = { vIS: vIs, vCBS: vCbs, 'vIBS (UF+Mun)': vIbs }
  const itens: ItemConferenciaConsulta[] = Object.entries(caso.esperado).map(
    ([rotulo, esperadoOficial]) => ({
      rotulo,
      esperadoOficial,
      obtidoFicha: obtido[rotulo] ?? 0,
      bate: r2(obtido[rotulo] ?? 0) === r2(esperadoOficial),
    }),
  )

  return {
    numero: caso.numero,
    titulo: caso.titulo,
    descricao: caso.descricao,
    itens,
    bate: itens.every((i) => i.bate),
    memoriaOficial: [
      `pRedAliq ${ficha.reducaoPercentual},00% · alíquotas do exemplo: CBS ${CBS_CASO}% · IBS ${IBS_CASO}% (2027)`,
      ...itens.map((i) => `${i.rotulo} oficial ${i.esperadoOficial.toFixed(2)}`),
    ],
    memoriaFicha: [
      `redução da ficha: ${ficha.reducaoPercentual}% · base IBS/CBS ${baseIbsCbs.toFixed(2)}`,
      ...itens.map((i) => `${i.rotulo} ficha ${i.obtidoFicha.toFixed(2)}`),
    ],
  }
}
