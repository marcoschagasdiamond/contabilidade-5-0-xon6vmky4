/**
 * Motor IBS/CBS de serviços — módulo "Serviços na Reforma Tributária" (Fatia 1).
 *
 * Fonte: planilha "Serviços na Reforma Tributária 2027" do usuário + tabela
 * oficial cClassTrib (ITC IT 2025.002 v1.71) + Res. Senado 61/2026.
 *
 * Modelo de cálculo (reduções SEPARADAS por tributo — valores divergem por
 * código, ex. 200025 Pronun: 60% IBS / 100% CBS):
 *   IBS  = valor × (alíq. IBS do ano  ÷ 100) × (1 − reducao_ibs  ÷ 100)
 *   CBS  = valor × (alíq. CBS do ano  ÷ 100) × (1 − reducao_cbs  ÷ 100)
 *   total = valor + IBS + CBS
 *
 * Marcas de confiança por ano: 2026/2027 CONFIRMADO (Res. Senado 61/2026);
 * 2028+ VALIDAR — a CBS de 2028 ainda não foi fixada pelo Senado, e a
 * alíquota cheia do IBS (2029+) está em transição (10/20/30/40/100%).
 *
 * Função pura — coleções entram como parâmetros (padrão do
 * simplesReformaSimulador.ts); a leitura PocketBase fica no serviço
 * src/services/servicosReforma.ts.
 */

export type MarcaConfianca = 'CONFIRMADO' | 'VALIDAR'

export type SegurancaFicha =
  | 'lista_oficial'
  | 'conferir_condicao'
  | 'validar_contador'
  | 'regra_geral'

/** Linha de parâmetros de alíquotas (coleção parametros_servicos_reforma). */
export interface ParametroAno {
  ano: number
  /** % — CBS do ano (2028+ = 0 até o Senado fixar). */
  cbs: number
  /** % — IBS do ano (transição 2029+: % da alíquota cheia). */
  ibs: number
  /** % — fatia de ICMS/ISS que permanece no ano (100 → 0). */
  icms_iss_pct: number
  marca: MarcaConfianca
  observacao?: string
}

/** Linha da matriz item LC 116 × NBS × cClassTrib (coleção itens_lc116_nbs). */
export interface ItemLc116Nbs {
  id: string
  item_lc116: string
  subitem_nbs: string
  descricao: string
  cclass_trib: string
  tratamento: string
  reducao_ibs: number
  reducao_cbs: number
  ibs_efetivo_2026?: number
  cbs_efetivo_2027?: number
  seguranca: SegurancaFicha
  condicao: string
  outros_cclass_possiveis?: string
  local_incidencia_ibs: string
  varia_por_nbs: boolean
  base_legal: string
  chaves_busca?: string
}

export interface AvisoConfianca {
  ano: number
  marca: MarcaConfianca
  mensagem: string
}

export interface ResultadoServico {
  valor: number
  ano: number
  /** % de IBS do ano (parametro). */
  aliquotaIbs: number
  /** % de CBS do ano (parametro). */
  aliquotaCbs: number
  reducaoIbs: number
  reducaoCbs: number
  /** % efetiva final do IBS após a redução (alíq. × (1 − red)). */
  aliquotaIbsEfetiva: number
  /** % efetiva final da CBS após a redução. */
  aliquotaCbsEfetiva: number
  ibs: number
  cbs: number
  total: number
  marca: MarcaConfianca
  avisos: AvisoConfianca[]
}

/** Mensagem fixa do aviso VALIDAR do ano 2028 (pedido do usuário). */
export const AVISO_CBS_2028 = 'CBS de 2028 ainda não fixada pelo Senado'

export function marcaDoAno(ano: number): MarcaConfianca {
  return ano <= 2027 ? 'CONFIRMADO' : 'VALIDAR'
}

/** Números de referência da planilha, para checagem (2027: 10,5% de referência). */
export const PARAMETROS_PADRAO: ParametroAno[] = [
  { ano: 2026, cbs: 0.9, ibs: 0.1, icms_iss_pct: 100, marca: 'CONFIRMADO' },
  { ano: 2027, cbs: 10.4, ibs: 0.1, icms_iss_pct: 100, marca: 'CONFIRMADO' },
  { ano: 2028, cbs: 0, ibs: 0.1, icms_iss_pct: 100, marca: 'VALIDAR', observacao: AVISO_CBS_2028 },
  { ano: 2029, cbs: 0, ibs: 10, icms_iss_pct: 90, marca: 'VALIDAR' },
  { ano: 2030, cbs: 0, ibs: 20, icms_iss_pct: 80, marca: 'VALIDAR' },
  { ano: 2031, cbs: 0, ibs: 30, icms_iss_pct: 70, marca: 'VALIDAR' },
  { ano: 2032, cbs: 0, ibs: 40, icms_iss_pct: 60, marca: 'VALIDAR' },
  { ano: 2033, cbs: 0, ibs: 100, icms_iss_pct: 0, marca: 'VALIDAR' },
]

function buscarParametro(parametros: ParametroAno[], ano: number): ParametroAno {
  const p = parametros.find((x) => x.ano === ano)
  if (p) return p
  const fallback = PARAMETROS_PADRAO.find((x) => x.ano === ano)
  if (!fallback) {
    throw new Error(`Ano ${ano} fora do intervalo 2026–2033 coberto pelo módulo.`)
  }
  return fallback
}

export const arred2 = (v: number) => Math.round(v * 100) / 100

/**
 * Calcula IBS/CBS de um serviço com reduções separadas por tributo.
 * Redução não informada (undefined/0) = sem redução.
 */
export function calcularServico(
  valor: number,
  ano: number,
  item: Pick<ItemLc116Nbs, 'reducao_ibs' | 'reducao_cbs'>,
  parametros: ParametroAno[] = PARAMETROS_PADRAO,
): ResultadoServico {
  if (!Number.isFinite(valor) || valor <= 0) {
    throw new Error('Informe um valor de serviço maior que zero.')
  }
  const parametro = buscarParametro(parametros, ano)
  const redIbs = item.reducao_ibs ?? 0
  const redCbs = item.reducao_cbs ?? 0

  const aliquotaIbsEfetiva = parametro.ibs * (1 - redIbs / 100)
  const aliquotaCbsEfetiva = parametro.cbs * (1 - redCbs / 100)
  const ibs = arred2(valor * (aliquotaIbsEfetiva / 100))
  const cbs = arred2(valor * (aliquotaCbsEfetiva / 100))
  const total = arred2(valor + ibs + cbs)

  const marca = marcaDoAno(ano)
  const avisos: AvisoConfianca[] = []
  if (marca === 'VALIDAR') {
    if (ano === 2028) {
      avisos.push({ ano, marca, mensagem: AVISO_CBS_2028 })
    } else {
      avisos.push({
        ano,
        marca,
        mensagem: `Alíquotas de ${ano} em transição/estimadas: CBS ainda não fixada pelo Senado e IBS em fase parcial da alíquota cheia (${parametro.ibs}%).`,
      })
    }
    if (parametro.observacao) {
      avisos.push({ ano, marca, mensagem: parametro.observacao })
    }
  }

  return {
    valor,
    ano,
    aliquotaIbs: parametro.ibs,
    aliquotaCbs: parametro.cbs,
    reducaoIbs: redIbs,
    reducaoCbs: redCbs,
    aliquotaIbsEfetiva,
    aliquotaCbsEfetiva,
    ibs,
    cbs,
    total,
    marca,
    avisos,
  }
}

export const fmtBrl = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

export const fmtPct = (v: number) => {
  const n = Math.round(v * 100) / 100
  return `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
}
