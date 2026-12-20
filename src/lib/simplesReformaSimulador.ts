/**
 * Motor do Simulador "Simples × Regular" — Simples na Reforma 2027.
 *
 * MODELO "CAMINHO A × CAMINHO B" (alinhado à aba "Simples × Regime Regular"
 * da planilha "Simples Nacional na Reforma Tributária 2027"): compara a
 * DECISÃO ISOLADA do art. 22-A da Res. CGSN 140/2018 (redação Res. CGSN
 * 196/2026) para o MESMO mês — a empresa continua no Simples nos dois
 * caminhos, só o destino da CBS/IBS muda:
 *
 *  - CAMINHO A — permanecer como está: DAS cheio (CBS/IBS por dentro). O
 *    cliente B2B credita apenas a fatia de CBS+IBS efetivamente cobrada no
 *    DAS, limitada ao que o fornecedor recolhe (LC 214/2025, art. 47, § 9º, I;
 *    Res. CGSN 140/2018, art. 58, §§ 4º e 7º).
 *  - CAMINHO B — optar pelo regime regular de CBS/IBS (art. 22-A): DAS sai
 *    SEM as fatias de CBS/IBS; essas parcelas são apuradas por fora à
 *    alíquota de referência (padrão 10,5%) sobre as vendas, MENOS os créditos
 *    das compras; o cliente B2B passa a creditar o valor integral da nota.
 *
 * Toda a aritmética é feita em CENTAVOS inteiros × pontos-base (multBp) para
 * reproduzir a planilha de referência ao centavo (half-up) — arredondar em
 * float acumula drift de 1 centavo (ex.: 3.595,00 × 0,845 = 3.037,774999…).
 *
 * Caso de referência (testes de regressão): Anexo I faixa 3, RBT12
 * 506.493,51, mês R$ 50.000, 40% B2B, compras R$ 20.000 a 10,5% →
 * A: R$ 3.595,00 (7,19%), crédito B2B limitado R$ 222,89;
 * B: 3.037,78 + 5.250,00 − 2.100,00 = R$ 6.187,78 (12,38%);
 * crédito extra ao cliente em B: R$ 1.877,11; diferença B−A: R$ 2.592,78.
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

/** Converte R$ para centavos inteiros (half-up) — elimina drift binário. */
const centavos = (v: number) => Math.round(v * 100)
/** Converte % para pontos-base inteiros (1% = 100 bp). */
const bp = (pct: number) => Math.round(pct * 100)
/** valor (centavos inteiros) × taxa (bp inteiros) → centavos inteiros, half-up. */
const multBp = (valorCents: number, taxaBp: number) => Math.round((valorCents * taxaBp) / 10000)
/** custo (centavos) como % do faturamento (centavos), 2 casas. */
const pctDe = (custoCents: number, receitaCents: number) =>
  receitaCents > 0 ? Math.round((custoCents / receitaCents) * 10000) / 100 : 0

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
  compras: 'LC 214/2025, arts. 47 e 50 (não-cumulatividade: créditos do adquirente)',
  fatorR: 'LC 123/2006, art. 18, § 5º-B: Fator R; ≥ 28% → Anexo III, < 28% → Anexo V',
  teto: 'LC 123/2006, art. 3º: limite de RBT12 de R$ 4.800.000,00',
}

/** Partilha CBS+IBS dentro do DAS (fallback = partilha-padrão 2027–2028). */
const PCT_PARTILHA_PADRAO = 15.5
/** Alíquota de referência CBS+IBS usada no Caminho B (padrão da planilha). */
export const ALIQUOTA_REFERENCIA_PADRAO = 10.5
/** % de vendas B2B padrão (estimativa da planilha). */
export const PCT_B2B_PADRAO = 40
/** Compras do mês com direito a crédito — padrão da planilha (R$). */
export const COMPRAS_CREDITO_PADRAO = 20000

/**
 * Aviso obrigatório no topo do comparativo — texto pedido pelo usuário.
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
  /** Compras do mês com direito a crédito de CBS/IBS (R$). Padrão 20.000. */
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
  /** Caminho B − Caminho A, em R$ (positivo = pagar B custa mais). */
  diferencaBMenosA: number
  /** Crédito extra que o cliente B2B toma no Caminho B (R$/mês). */
  creditoExtraClienteB2b: number
}

interface ContextoAnexo {
  faixa: TabelaFaixa
  numeroFaixa: number
  aliquotaEfetivaBp: number
}

function localizarContexto(
  anexoDef: TabelaAnexo,
  faixas: TabelaFaixa[],
  rbtC: number,
): ContextoAnexo | undefined {
  const faixa = faixas.find(
    (f) => rbtC > centavos(f.rbt12_inicial ?? -1) && rbtC <= centavos(f.rbt12_final ?? Infinity),
  )
  if (!faixa) return undefined
  const numeroFaixa = faixa.faixa ?? faixas.indexOf(faixa) + 1
  // Alíquota efetiva em pontos-base: (RBT12 × alíq. nominal − PD) ÷ RBT12.
  const alqNomBp = bp(faixa.aliquota_nominal)
  const pdC = centavos(faixa.parcela_a_deduzir ?? 0)
  const brutoC = multBp(rbtC, alqNomBp)
  const aliquotaEfetivaBp = Math.max(0, Math.round(((brutoC - pdC) / rbtC) * 10000))
  return { faixa, numeroFaixa, aliquotaEfetivaBp }
}

/** Partilha CBS+IBS da faixa, em pontos-base (fallback 15,5%). */
function partilhaCbsIbsBp(faixa: TabelaFaixa): number {
  const cbs = faixa.pct_cbs ?? 15.33
  const ibs = faixa.pct_ibs ?? 0.17
  return bp(cbs + ibs)
}

/** Registra uma linha da memória com numeração sequencial do próprio caminho. */
function registrar(
  memoria: LinhaMemoriaSimulador[],
  linha: Omit<LinhaMemoriaSimulador, 'ordem'>,
): void {
  memoria.push({ ...linha, ordem: memoria.length + 1 })
}

/** Ponto de entrada do simulador (chamado por /simples-reforma e pela Calculadora). */
export function calcularSimuladorSimplesRegular(entrada: EntradaSimulador): ResultadoSimulador {
  const { anexo: anexoDef, faixas, receitaMes } = entrada

  const resultado: ResultadoSimulador = {
    ok: false,
    anexo: anexoDef?.anexo ?? '',
    rotuloAnexo: anexoDef?.rotulo ?? '',
    caminhoA: {
      dasMes: 0,
      fatiaCbsIbs: 0,
      custo: 0,
      custoPctFaturamento: 0,
      creditoClienteB2b: 0,
      memoria: [],
    },
    caminhoB: {
      dasReduzido: 0,
      cbsIbsSobreVendas: 0,
      creditoCompras: 0,
      custo: 0,
      custoPctFaturamento: 0,
      creditoClienteB2b: 0,
      memoria: [],
    },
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

  if (entrada.rbt12 <= 0) {
    resultado.erro = 'Informe a receita bruta dos últimos 12 meses (RBT12) maior que zero.'
    return resultado
  }
  if (receitaMes <= 0) {
    resultado.erro = 'Informe o faturamento do mês maior que zero.'
    return resultado
  }

  const LIMITE_C = centavos(4_800_000)
  if (centavos(entrada.rbt12) > LIMITE_C) {
    resultado.erro = `RBT12 acima do teto do Simples Nacional (${fmtBrl(4_800_000)}) — a empresa não poderia optar pelo regime.`
    return resultado
  }

  const rbtC = centavos(entrada.rbt12)
  const mesC = centavos(receitaMes)
  const ctx = localizarContexto(anexoDef, faixas, rbtC)
  if (!ctx) {
    resultado.erro = 'Nenhuma faixa do anexo cobre a RBT12 informada.'
    return resultado
  }

  const pctB2b = Math.min(100, Math.max(0, entrada.pctVendasB2b ?? PCT_B2B_PADRAO))
  const pctB2bBp = bp(pctB2b)
  const alqCompras = entrada.aliquotaCompras ?? ALIQUOTA_REFERENCIA_PADRAO
  const alqRefBp = bp(ALIQUOTA_REFERENCIA_PADRAO)
  const partilhaBp = partilhaCbsIbsBp(ctx.faixa)
  const comprasC = centavos(entrada.comprasCredito ?? COMPRAS_CREDITO_PADRAO)
  const receitaB2bC = multBp(mesC, pctB2bBp)

  const memoriaA: LinhaMemoriaSimulador[] = []

  // ---------------------------------------------------------------------------
  // Fator R (anexos III/V): registra como passo 0 e informa o anexo sugerido.
  // ---------------------------------------------------------------------------
  const folha12 = entrada.folha12 ?? 0
  if (anexoDef.fator_r) {
    const { anexo: sugerido, fatorR } = inferirAnexoPorFatorR(folha12, entrada.rbt12)
    resultado.fatorR = Math.round(fatorR * 100) / 100
    resultado.anexoSugerido = sugerido
    registrar(memoriaA, {
      etapa: '0. Verificação do Fator R',
      descricao: `Fator R = folha 12m (${fmtBrl(folha12)}) ÷ RBT12 (${fmtBrl(entrada.rbt12)}) = ${resultado.fatorR.toLocaleString('pt-BR')}% → anexo do grupo serviços sugerido: ${sugerido}.`,
      valor: fmtPct(resultado.fatorR),
      formula: 'Fator R = (folha de pagamento 12m ÷ RBT12) × 100',
      fonteLegal: FONTES.fatorR,
      marca: folha12 > 0 ? 'CONFIRMADO' : 'VALIDAR',
      observacao:
        folha12 > 0
          ? 'Confira o anexo no seletor da calculadora acima se necessário.'
          : 'Folha não informada: informe-a no campo acima para a verificação completa.',
    })
  }

  // ---------------------------------------------------------------------------
  // CAMINHO A — DAS cheio (CBS/IBS por dentro), crédito B2B limitado
  // ---------------------------------------------------------------------------
  registrar(memoriaA, {
    etapa: '1. Faixa do anexo pela RBT12',
    descricao: `RBT12 de ${fmtBrl(entrada.rbt12)} cai na ${ctx.numeroFaixa}ª faixa do ${anexoDef.rotulo}.`,
    valor: `${ctx.numeroFaixa}ª faixa`,
    fonteLegal: FONTES.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  const efetivaPct = ctx.aliquotaEfetivaBp / 100
  registrar(memoriaA, {
    etapa: '2. Alíquota efetiva',
    descricao: 'Alíquota efetiva da faixa localizada — a mesma fórmula da calculadora DAS acima.',
    valor: fmtPct(efetivaPct),
    formula: '(RBT12 × alíq. nominal − parcela a deduzir) ÷ RBT12',
    fonteLegal: FONTES.lc123Formula,
    marca: 'CONFIRMADO',
  })

  const dasC = multBp(mesC, ctx.aliquotaEfetivaBp)
  const fatiaC = multBp(dasC, partilhaBp)

  registrar(memoriaA, {
    etapa: '3. DAS do mês (CBS/IBS por dentro)',
    descricao: `Faturamento do mês × alíquota efetiva. Neste caminho CBS e IBS ficam DENTRO do DAS: ${fmtPct(partilhaBp / 100)} do valor são desses dois tributos (partilha da faixa).`,
    valor: fmtBrl(dasC / 100),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(efetivaPct)} = ${fmtBrl(dasC / 100)}`,
    fonteLegal: FONTES.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  registrar(memoriaA, {
    etapa: '4. Fatia de CBS + IBS dentro do DAS',
    descricao: `Fração do DAS que corresponde a CBS e IBS (partilha da ${ctx.numeroFaixa}ª faixa do anexo).`,
    valor: fmtBrl(fatiaC / 100),
    formula: `${fmtBrl(dasC / 100)} × ${fmtPct(partilhaBp / 100)} = ${fmtBrl(fatiaC / 100)}`,
    fonteLegal: FONTES.partilha,
    marca: 'CONFIRMADO',
  })

  const creditoB2bAC = multBp(fatiaC, pctB2bBp)

  registrar(memoriaA, {
    etapa: '5. Crédito do cliente B2B — limitado à fatia do DAS',
    descricao: `Nas vendas B2B (${fmtBrl(receitaB2bC / 100)}, ${fmtPct(pctB2b)} do faturamento), o cliente PJ credita apenas o montante de CBS+IBS efetivamente cobrado no DAS, proporcional à nota — NÃO o crédito cheio do regime regular (art. 58, §§ 4º e 7º).`,
    valor: fmtBrl(creditoB2bAC / 100),
    formula: `fatia CBS+IBS do DAS (${fmtBrl(fatiaC / 100)}) × ${fmtPct(pctB2b)} B2B = ${fmtBrl(creditoB2bAC / 100)}`,
    fonteLegal: FONTES.art58,
    marca: 'CONFIRMADO',
    observacao:
      'Equivalente a aplicar na nota B2B a alíquota efetiva × partilha (aqui, ~1,1145% por real de venda B2B).',
  })

  const custoPctA = pctDe(dasC, mesC)

  registrar(memoriaA, {
    etapa: '6. Custo do Caminho A',
    descricao:
      'Custo do caminho para a empresa: o DAS cheio do mês. O crédito do cliente não reduz o custo do fornecedor — mas pesa na decisão de compra dele.',
    valor: `${fmtBrl(dasC / 100)} (${fmtPct(custoPctA)} do faturamento)`,
    formula: `${fmtBrl(dasC / 100)} ÷ ${fmtBrl(receitaMes)} = ${fmtPct(custoPctA)}`,
    fonteLegal: FONTES.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  resultado.caminhoA = {
    dasMes: dasC / 100,
    fatiaCbsIbs: fatiaC / 100,
    custo: dasC / 100,
    custoPctFaturamento: custoPctA,
    creditoClienteB2b: creditoB2bAC / 100,
    memoria: memoriaA,
  }

  // ---------------------------------------------------------------------------
  // CAMINHO B — opção do art. 22-A: DAS reduzido + CBS/IBS por fora
  // ---------------------------------------------------------------------------
  const memoriaB: LinhaMemoriaSimulador[] = []
  const dasReduzidoC = multBp(dasC, 10000 - partilhaBp)

  registrar(memoriaB, {
    etapa: '1. DAS reduzido (art. 22-A — sem as fatias de CBS/IBS)',
    descricao:
      'Optando pelo regime regular de CBS e IBS, o DAS do mês sai SEM as parcelas desses dois tributos (art. 22-A) — tudo o mais continua no DAS.',
    valor: fmtBrl(dasReduzidoC / 100),
    formula: `${fmtBrl(dasC / 100)} (DAS do mês) − fatia de CBS+IBS (${fmtPct(partilhaBp / 100)}) = ${fmtBrl(dasReduzidoC / 100)}`,
    fonteLegal: FONTES.art22a,
    marca: 'CONFIRMADO',
  })

  const cbsIbsVendasC = multBp(mesC, alqRefBp)

  registrar(memoriaB, {
    etapa: '2. CBS + IBS das vendas por fora (alíquota de referência)',
    descricao: `A CBS/IBS retirada do DAS passa a ser apurada no regime regular, à alíquota de referência de ${fmtPct(ALIQUOTA_REFERENCIA_PADRAO)} (CBS 10,4% + IBS 0,1%) sobre o faturamento do mês.`,
    valor: fmtBrl(cbsIbsVendasC / 100),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(ALIQUOTA_REFERENCIA_PADRAO)} = ${fmtBrl(cbsIbsVendasC / 100)}`,
    fonteLegal: FONTES.referencia,
    marca: 'VALIDAR',
    observacao:
      'A alíquota real depende das alíquotas de referência da UF/município (IBS estadual + municipal) e ainda será fixada pelo Senado (LC 214/2025, art. 349).',
  })

  const creditoComprasC = multBp(comprasC, bp(alqCompras))

  registrar(memoriaB, {
    etapa: '3. Crédito das compras com direito a crédito',
    descricao: `Compras do mês informadas com direito a crédito: ${fmtBrl(comprasC / 100)} × ${fmtPct(alqCompras)} = crédito a descontar da CBS/IBS por fora (não-cumulatividade).`,
    valor: fmtBrl(creditoComprasC / 100),
    formula: `${fmtBrl(comprasC / 100)} × ${fmtPct(alqCompras)} = ${fmtBrl(creditoComprasC / 100)}`,
    fonteLegal: FONTES.compras,
    marca: 'VALIDAR',
    observacao:
      'O direito ao crédito depende da nota fiscal e da natureza da compra — o percentual efetivo pode diferir da alíquota informada.',
  })

  const creditoB2bBC = multBp(receitaB2bC, alqRefBp)

  registrar(memoriaB, {
    etapa: '4. Crédito do cliente B2B — integral',
    descricao: `Nas vendas B2B (${fmtBrl(receitaB2bC / 100)}), o cliente PJ credita o valor CHEIO de CBS+IBS destacado na nota, à alíquota de referência — como se o fornecedor fosse do regime regular (LC 214/2025, art. 47, § 9º, I).`,
    valor: fmtBrl(creditoB2bBC / 100),
    formula: `${fmtBrl(receitaB2bC / 100)} × ${fmtPct(ALIQUOTA_REFERENCIA_PADRAO)} = ${fmtBrl(creditoB2bBC / 100)}`,
    fonteLegal: FONTES.art47_9,
    marca: 'CONFIRMADO',
    observacao:
      'É o principal atrativo do Caminho B para a carteira B2B: o crédito do cliente salta de ' +
      `${fmtBrl(creditoB2bAC / 100)} (Caminho A) para ${fmtBrl(creditoB2bBC / 100)}.`,
  })

  const custoBC = dasReduzidoC + cbsIbsVendasC - creditoComprasC
  const custoPctB = pctDe(custoBC, mesC)

  registrar(memoriaB, {
    etapa: '5. Custo do Caminho B',
    descricao: 'DAS reduzido + CBS/IBS das vendas por fora − créditos das compras.',
    valor: `${fmtBrl(custoBC / 100)} (${fmtPct(custoPctB)} do faturamento)`,
    formula: `${fmtBrl(dasReduzidoC / 100)} + ${fmtBrl(cbsIbsVendasC / 100)} − ${fmtBrl(creditoComprasC / 100)} = ${fmtBrl(custoBC / 100)}`,
    fonteLegal: FONTES.art22a,
    marca: 'VALIDAR',
    observacao:
      'A carga real de CBS/IBS por fora depende das alíquotas de referência da UF/município e dos créditos efetivos das compras.',
  })

  resultado.caminhoB = {
    dasReduzido: dasReduzidoC / 100,
    cbsIbsSobreVendas: cbsIbsVendasC / 100,
    creditoCompras: creditoComprasC / 100,
    custo: custoBC / 100,
    custoPctFaturamento: custoPctB,
    creditoClienteB2b: creditoB2bBC / 100,
    memoria: memoriaB,
  }

  resultado.diferencaBMenosA = (custoBC - dasC) / 100
  resultado.creditoExtraClienteB2b = (creditoB2bBC - creditoB2bAC) / 100
  resultado.ok = true
  return resultado
}
