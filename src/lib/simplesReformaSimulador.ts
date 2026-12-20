/**
 * Motor do Simulador "Simples × Regime Regular" — Simples na Reforma 2027.
 *
 * MODELO "CAMINHO A × CAMINHO B" (alinhado à aba "Simples × Regime Regular"
 * da planilha "Simples Nacional na Reforma Tributária 2027"): compara a
 * DECISÃO ISOLADA do art. 22-A para o MESMO mês — a empresa continua no
 * Simples em ambos os caminhos, só o destino da CBS/IBS muda:
 *
 *  - CAMINHO A — permanecer como está: DAS cheio (CBS/IBS por dentro). O
 *    cliente B2B credita apenas a fatia de CBS+IBS cobrada no DAS, limitada
 *    ao que o fornecedor efetivamente recolhe (LC 214/2025, art. 47, § 9º, I;
 *    Res. CGSN 140/2018, art. 58, §§ 4º e 7º).
 *  - CAMINHO B — optar pelo regime regular de CBS/IBS (art. 22-A): DAS sai
 *    SEM as fatias de CBS/IBS; essas parcelas são apuradas por fora às
 *    alíquotas de referência (10,5%) sobre as vendas, descontados os créditos
 *    das compras; o cliente B2B passa a creditar o valor integral da nota.
 *
 * Saídas por caminho: custo em R$ e em % do faturamento, crédito do cliente
 * B2B, diferença B−A destacada e memória de cálculo com fonte legal e marcas
 * CONFIRMADO/VALIDAR/SECUNDÁRIO (padrão Radar/Legislação).
 *
 * AVISO: simulação de APOIO À DECISÃO — não considera ICMS-ST, monofásicos,
 * reduções específicas por produto nem mudança de preço; a opção é
 * irretratável no semestre (constante AVISO_APOIO_DECISAO, renderizada no
 * topo do comparativo).
 */

import {
  inferirAnexoPorFatorR,
  type LinhaMemoria,
  type MarcaVerificacao,
  type TabelaAnexo,
  type TabelaFaixa,
} from '@/lib/simplesReforma'

/**
 * O simulador usa também a marca SECUNDÁRIO do Radar/Legislação (informação
 * confirmada em fonte secundária idônea, pendente de conferência no texto
 * oficial) — extensão local das marcas da calculadora da parte 1.
 */
export type MarcaSimulador = MarcaVerificacao | 'SECUNDÁRIO'
export interface LinhaMemoriaSimulador extends Omit<LinhaMemoria, 'marca'> {
  marca: MarcaSimulador
}
export const MARCA_SECUNDARIO: MarcaSimulador = 'SECUNDÁRIO'

const fmtBrl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtPct = (v: number) =>
  `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

/** Arredonda para 2 casas com half-up (convenção da planilha de referência). */
const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100

const FONTES = {
  lc123Anexos: 'LC 123/2006, art. 18, §§ 1º a 5º (tabelas dos Anexos I a V, redação LC 214/2025)',
  lc123Formula: 'LC 123/2006, art. 18, § 1º (redação LC 214/2025): fórmula da alíquota efetiva',
  partilha: 'Res. CGSN 196/2026 (partilha do DAS 2027–2028 por tributo, faixa a faixa)',
  art22a:
    'Res. CGSN 140/2018, art. 22-A (redação Res. CGSN 196/2026): opção pelo regime regular de CBS e IBS no Simples — irretratável no semestre',
  art47_9:
    'LC 214/2025, art. 47, § 9º, I: crédito presumido do adquirente que compra de optante do Simples',
  art58:
    'LC 214/2025, art. 47, § 9º, I; Res. CGSN 140/2018, art. 58, §§ 4º e 7º (redação Res. CGSN 196/2026): crédito do cliente limitado ao CBS+IBS efetivamente cobrado no DAS',
  referencia:
    'CBS de referência 2027: Resolução SF nº 61/2026 (10,4%); IBS de referência 2027–2028: ADCT, art. 127 (0,1%) — alíquotas definitivas ainda serão fixadas pelo Senado (LC 214/2025, art. 349)',
  fatorR: 'LC 123/2006, art. 18, § 5º-B: Fator R; ≥ 28% → Anexo III, < 28% → Anexo V',
  teto: 'LC 123/2006, art. 3º: limite de RBT12 de R$ 4.800.000,00',
}

/** Partilha CBS+IBS dentro do DAS (fallback = partilha-padrão 2027–2028). */
const PCT_PARTILHA_PADRAO = 15.5
/** Alíquota de referência CBS+IBS usada no Caminho B (padrão da planilha). */
export const ALIQUOTA_REFERENCIA_PADRAO = 10.5
/** % de vendas B2B padrão (estimativa da planilha). */
export const PCT_B2B_PADRAO = 40

/**
 * Aviso obrigatório no topo do comparativo — texto pedido pelo usuário.
 * SIMULAÇÃO DE APOIO À DECISÃO, NÃO É RECOMENDAÇÃO.
 */
export const AVISO_APOIO_DECISAO =
  'SIMULAÇÃO DE APOIO À DECISÃO, NÃO É RECOMENDAÇÃO. A opção pelo regime regular de CBS e IBS (art. 22-A) é irretratável no semestre e não considera ICMS-ST, monofásicos, reduções específicas por produto nem mudança de preço.'

export interface EntradaSimulador {
  anexo: TabelaAnexo | undefined
  faixas: TabelaFaixa[]
  /** Receita bruta dos últimos 12 meses (RBT12) — localiza a faixa do anexo. */
  rbt12: number
  /** Faturamento do mês — base do DAS do mês e das vendas de CBS/IBS. */
  receitaMes: number
  /** % das vendas destinadas a clientes B2B (0–100). Padrão 40. */
  pctVendasB2b: number
  /** Compras do mês com direito a crédito de CBS/IBS (R$). */
  comprasCredito: number
  /** Alíquota CBS+IBS das compras (%). Padrão 10,5. */
  aliquotaCompras: number
  /** Folha de pagamento dos últimos 12 meses (Fator R, anexos III/V). */
  folha12?: number
}

/** Caminho A — DAS cheio, com CBS/IBS por dentro (situação atual). */
export interface CaminhoA {
  dasMes: number
  fatiaCbsIbs: number
  custo: number
  custoPctFaturamento: number
  creditoClienteB2b: number
  memoria: LinhaMemoriaSimulador[]
}

/** Caminho B — opção do art. 22-A: DAS reduzido + CBS/IBS por fora. */
export interface CaminhoB {
  dasReduzido: number
  cbsIbsSobreVendas: number
  creditoCompras: number
  custo: number
  custoPctFaturamento: number
  creditoClienteB2b: number
  memoria: LinhaMemoriaSimulador[]
}

export interface ResultadoSimulador {
  ok: boolean
  erro?: string
  anexo: string
  rotuloAnexo: string
  fatorR?: number
  anexoSugerido?: string
  caminhoA: CaminhoA
  caminhoB: CaminhoB
  /** Caminho B − Caminho A, em R$ (positivo = A sai mais barato). */
  diferencaBMenosA: number
  /** Crédito extra que o cliente B2B toma no Caminho B (R$/mês). */
  creditoExtraClienteB2b: number
}

interface ContextoAnexo {
  faixa: TabelaFaixa
  numeroFaixa: number
  aliquotaEfetiva: number
}

function localizarContexto(
  anexoDef: TabelaAnexo,
  faixas: TabelaFaixa[],
  rbt12: number,
): ContextoAnexo | undefined {
  const faixa = faixas.find(
    (f) => rbt12 > (f.rbt12_inicial ?? -1) && rbt12 <= (f.rbt12_final ?? Infinity),
  )
  if (!faixa) return undefined
  const numeroFaixa = faixa.faixa ?? faixas.indexOf(faixa) + 1
  const alqNominal = faixa.aliquota_nominal
  const pd = faixa.parcela_a_deduzir ?? 0
  const aliquotaEfetiva = Math.max(0, round2(((rbt12 * (alqNominal / 100) - pd) / rbt12) * 100))
  return { faixa, numeroFaixa, aliquotaEfetiva }
}

function fatiaCbsIbs(faixa: TabelaFaixa): number {
  // Fallback da partilha CBS 15,33% / IBS 0,17% (mesmo fallback do motor da
  // calculadora da parte 1 — a faixa do banco pode não ter os campos).
  const cbs = faixa.pct_cbs ?? 15.33
  const ibs = faixa.pct_ibs ?? 0.17
  return round2(cbs + ibs)
}

function registrar(
  memoria: LinhaMemoriaSimulador[],
  linha: Omit<LinhaMemoriaSimulador, 'ordem'>,
): void {
  memoria.push({ ...linha, ordem: memoria.length + 1 })
}

/** Ponto de entrada do simulador (chamado por /simples-reforma e pela Calculadora). */
export function calcularSimuladorSimplesRegular(entrada: EntradaSimulador): ResultadoSimulador {
  const { anexo: anexoDef, faixas, rbt12, receitaMes, pctVendasB2b, comprasCredito } = entrada

  const vazio = () => ({
    dasMes: 0,
    fatiaCbsIbs: 0,
    dasReduzido: 0,
    cbsIbsSobreVendas: 0,
    creditoCompras: 0,
    custo: 0,
    custoPctFaturamento: 0,
    creditoClienteB2b: 0,
    memoria: [] as LinhaMemoriaSimulador[],
  })

  const resultado: ResultadoSimulador = {
    ok: false,
    anexo: anexoDef?.anexo ?? '',
    rotuloAnexo: anexoDef?.rotulo ?? '',
    caminhoA: vazio(),
    caminhoB: vazio(),
    diferencaBMenosA: 0,
    creditoExtraClienteB2b: 0,
  }

  if (!anexoDef) {
    resultado.erro = 'Anexo não localizado nas tabelas do banco.'
    return resultado
  }

  // MEI: DAS fixo (parte 1 já calcula) e crédito B2B não relevante.
  if (anexoDef.mei) {
    resultado.erro =
      'O comparativo Simples × Regular não se aplica ao MEI: o MEI recolhe DAS fixo (R$ 7,00 em 2027 — CBS R$ 0,994 + IBS R$ 0,006, veja a calculadora acima), não gera crédito B2B relevante e não tem o DAS reduzido do art. 22-A.'
    return resultado
  }

  if (rbt12 <= 0) {
    resultado.erro = 'Informe a receita bruta dos últimos 12 meses (RBT12) maior que zero.'
    return resultado
  }
  if (receitaMes <= 0) {
    resultado.erro = 'Informe o faturamento do mês maior que zero.'
    return resultado
  }

  const LIMITE = 4_800_000
  if (rbt12 > LIMITE) {
    resultado.erro = `RBT12 acima do teto do Simples Nacional (${fmtBrl(LIMITE)}) — a empresa não poderia optar pelo regime.`
    return resultado
  }

  const ctx = localizarContexto(anexoDef, faixas, rbt12)
  if (!ctx) {
    resultado.erro = 'Nenhuma faixa do anexo cobre a RBT12 informada.'
    return resultado
  }

  const pctB2b = Math.min(100, Math.max(0, pctVendasB2b || 0)) / 100
  const alqCompras = entrada.aliquotaCompras ?? ALIQUOTA_REFERENCIA_PADRAO
  const alqRef = ALIQUOTA_REFERENCIA_PADRAO
  const pctPartilha = fatiaCbsIbs(ctx.faixa)
  const receitaB2b = receitaMes * pctB2b

  // ---------------------------------------------------------------------------
  // Fator R (anexos III/V): registra como passo 0 e informa o anexo sugerido.
  // ---------------------------------------------------------------------------
  const memoriaA: LinhaMemoriaSimulador[] = []
  let folha12 = entrada.folha12 ?? 0
  if (anexoDef.fator_r) {
    const { anexo: sugerido, fatorR } = inferirAnexoPorFatorR(folha12, rbt12)
    resultado.fatorR = round2(fatorR)
    resultado.anexoSugerido = sugerido
    registrar({
      etapa: '0. Verificação do Fator R',
      descricao: `Fator R = folha 12m (${fmtBrl(folha12)}) ÷ RBT12 (${fmtBrl(rbt12)}) = ${resultado.fatorR.toLocaleString('pt-BR')}% → anexo do grupo serviços sugerido: ${sugerido}.`,
      valor: fmtPct(resultado.fatorR),
      formula: 'Fator R = (folha de pagamento 12m ÷ RBT12) × 100',
      fonteLegal: FONTES.fatorR,
      marca: folha12 > 0 ? 'CONFIRMADO' : 'VALIDAR',
      observacao:
        folha12 > 0
          ? 'Confira o anexo no seletor da calculadora acima se necessário.'
          : 'Folha não informada: informe-a no campo acima para a verificação completa.',
    })
    folha12 = 0
  }

  // ---------------------------------------------------------------------------
  // CAMINHO A — DAS cheio (CBS/IBS por dentro), crédito B2B limitado
  // ---------------------------------------------------------------------------
  registrar({
    etapa: '1. Faixa do anexo pela RBT12',
    descricao: `RBT12 de ${fmtBrl(rbt12)} cai na ${ctx.numeroFaixa}ª faixa do ${anexoDef.rotulo}.`,
    valor: `${ctx.numeroFaixa}ª faixa`,
    fonteLegal: FONTES.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  registrar({
    etapa: '2. Alíquota efetiva',
    descricao: 'Alíquota efetiva da faixa localizada — a mesma fórmula da calculadora DAS acima.',
    valor: fmtPct(ctx.aliquotaEfetiva),
    formula: '(RBT12 × alíq. nominal − parcela a deduzir) ÷ RBT12',
    fonteLegal: FONTES.lc123Formula,
    marca: 'CONFIRMADO',
  })

  const dasMes = round2(receitaMes * (ctx.aliquotaEfetiva / 100))
  const fatiaCbsIbs = round2(dasMes * (pctPartilha / 100))

  registrar({
    etapa: '3. DAS do mês (CBS/IBS por dentro)',
    descricao: `Faturamento do mês × alíquota efetiva. Neste caminho CBS e IBS ficam DENTRO do DAS: ${fmtPct(pctPartilha)} do valor são desses dois tributos (partilha da faixa).`,
    valor: fmtBrl(dasMes),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(ctx.aliquotaEfetiva)} = ${fmtBrl(dasMes)}`,
    fonteLegal: FONTES.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  registrar({
    etapa: '4. Fatia de CBS + IBS dentro do DAS',
    descricao: `Fração do DAS que corresponde a CBS e IBS (partilha da ${ctx.numeroFaixa}ª faixa do anexo).`,
    valor: fmtBrl(fatiaCbsIbs),
    formula: `${fmtBrl(dasMes)} × ${fmtPct(pctPartilha)} = ${fmtBrl(fatiaCbsIbs)}`,
    fonteLegal: FONTES.partilha,
    marca: 'CONFIRMADO',
  })

  const creditoB2bA = round2(fatiaCbsIbs * pctB2b)

  registrar({
    etapa: '5. Crédito do cliente B2B — limitado à fatia do DAS',
    descricao: `Nas vendas B2B (${fmtBrl(receitaB2b)}, ${fmtPct(pctB2b * 100)} do faturamento), o cliente PJ credita apenas o montante de CBS+IBS efetivamente cobrado no DAS, proporcional à nota — NÃO o crédito cheio do regime regular.`,
    valor: fmtBrl(creditoB2bA),
    formula: `fatia CBS+IBS do DAS (${fmtBrl(fatiaCbsIbs)}) × ${fmtPct(pctB2b * 100)} B2B = ${fmtBrl(creditoB2bA)}`,
    fonteLegal: FONTES.art58,
    marca: 'CONFIRMADO',
    observacao:
      'Equivalente a aplicar na nota B2B a alíquota efetiva × partilha (aqui, ~1,1145% por real de venda B2B).',
  })

  const custoA = dasMes
  const custoPctA = round2((custoA / receitaMes) * 100)

  registrar({
    etapa: '6. Custo do Caminho A',
    descricao:
      'Custo do caminho para a empresa: o DAS cheio do mês. O crédito do cliente não reduz o custo do fornecedor — mas pesa na decisão de compra dele.',
    valor: `${fmtBrl(custoA)} (${fmtPct(custoPctA)} do faturamento)`,
    formula: `${fmtBrl(dasMes)} ÷ ${fmtBrl(receitaMes)} = ${fmtPct(custoPctA)}`,
    fonteLegal: FONTES.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  resultado.caminhoA = {
    dasMes,
    fatiaCbsIbs,
    custo: custoA,
    custoPctFaturamento: custoPctA,
    creditoClienteB2b: creditoB2bA,
    memoria: memoriaA,
  }

  // ---------------------------------------------------------------------------
  // CAMINHO B — opção do art. 22-A: DAS reduzido + CBS/IBS por fora
  // ---------------------------------------------------------------------------
  const memoriaB: LinhaMemoriaSimulador[] = []
  const dasReduzido = round2(dasMes - dasMes * (pctPartilha / 100))

  registrar({
    etapa: '1. DAS reduzido (art. 22-A — sem as fatias de CBS/IBS)',
    descricao:
      'Optando pelo regime regular de CBS e IBS, o DAS do mês sai SEM as parcelas desses dois tributos (art. 22-A) — tudo o mais continua no DAS.',
    valor: fmtBrl(dasReduzido),
    formula: `${fmtBrl(dasMes)} (DAS do mês) − fatia de CBS+IBS = ${fmtBrl(dasReduzido)}`,
    fonteLegal: FONTES.art22a,
    marca: 'CONFIRMADO',
  })

  const cbsIbsSobreVendas = round2(receitaMes * (alqRef / 100))

  registrar({
    etapa: '2. CBS + IBS das vendas por fora (alíquota de referência)',
    descricao: `A CBS/IBS retirada do DAS passa a ser apurada no regime regular, à alíquota de referência de ${fmtPct(alqRef)} (CBS 10,4% + IBS 0,1%) sobre o faturamento do mês.`,
    valor: fmtBrl(cbsIbsSobreVendas),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(alqRef)} = ${fmtBrl(cbsIbsSobreVendas)}`,
    fonteLegal: FONTES.referencia,
    marca: 'VALIDAR',
    observacao:
      'A alíquota real depende das alíquotas de referência da UF/município (IBS estadual + municipal) e ainda será fixada pelo Senado (LC 214/2025, art. 349).',
  })

  const creditoCompras = round2(comprasCredito * (alqCompras / 100))

  registrar({
    etapa: '3. Crédito das compras com direito a crédito',
    descricao: `Compras do mês informadas com direito a crédito: ${fmtBrl(comprasCredito)} × ${fmtPct(alqCompras)} = crédito a descontar da CBS/IBS por fora (não-cumulatividade).`,
    valor: fmtBrl(creditoCompras),
    formula: `${fmtBrl(comprasCredito)} × ${fmtPct(alqCompras)} = ${fmtBrl(creditoCompras)}`,
    fonteLegal: 'LC 214/2025, arts. 47 e 50 (não-cumulatividade: créditos do adquirente)',
    marca: 'VALIDAR',
    observacao:
      'O direito ao crédito depende da nota fiscal e da natureza da compra — o percentual efetivo pode diferir da alíquota informada.',
  })

  const creditoB2bB = round2(receitaB2b * (alqRef / 100))

  registrar({
    etapa: '4. Crédito do cliente B2B — integral',
    descricao: `Nas vendas B2B (${fmtBrl(receitaB2b)}), o cliente PJ credita o valor CHEIO de CBS+IBS destacado na nota, à alíquota de referência — como se o fornecedor fosse do regime regular.`,
    valor: fmtBrl(creditoB2bB),
    formula: `${fmtBrl(receitaB2b)} × ${fmtPct(alqRef)} = ${fmtBrl(creditoB2bB)}`,
    fonteLegal: FONTES.art47_9,
    marca: 'CONFIRMADO',
    observacao:
      'É o principal atrativo do Caminho B para a carteira B2B: o crédito do cliente salta de ' +
      `${fmtBrl(creditoB2bA)} (Caminho A) para ${fmtBrl(creditoB2bB)}.`,
  })

  const custoB = round2(dasReduzido + cbsIbsSobreVendas - creditoCompras)
  const custoPctB = round2((custoB / receitaMes) * 100)

  registrar({
    etapa: '5. Custo do Caminho B',
    descricao: 'DAS reduzido + CBS/IBS das vendas por fora − créditos das compras.',
    valor: `${fmtBrl(custoB)} (${fmtPct(custoPctB)} do faturamento)`,
    formula: `${fmtBrl(dasReduzido)} + ${fmtBrl(cbsIbsSobreVendas)} − ${fmtBrl(creditoCompras)} = ${fmtBrl(custoB)}`,
    fonteLegal: FONTES.art22a,
    marca: 'VALIDAR',
    observacao:
      'A carga real de CBS/IBS por fora depende das alíquotas de referência da UF/município e dos créditos efetivos das compras.',
  })

  resultado.caminhoB = {
    dasReduzido,
    cbsIbsSobreVendas,
    creditoCompras,
    custo: custoB,
    custoPctFaturamento: custoPctB,
    creditoClienteB2b: creditoB2bB,
    memoria: memoriaB,
  }

  resultado.diferencaBMenosA = round2(custoB - custoA)
  resultado.creditoExtraClienteB2b = round2(creditoB2bB - creditoB2bA)
  resultado.ok = true
  return resultado
}
