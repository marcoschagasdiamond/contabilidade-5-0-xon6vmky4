/**
 * Motor do Simulador Simples × Regular — "decisão isolada do art. 22-A"
 * (Caminho A × Caminho B), modelo da planilha do usuário "Simples Nacional na
 * Reforma Tributária 2027", aba "Simples × Regime Regular".
 *
 * FATIA 3 (UI): SimuladorSimplesRegular.tsx e SimplesReformaConteudo.tsx já
 * consomem ESTE contrato (calcularCaminhosArt22a) — o adapter legado
 * (simplesReformaSimuladorLegado.ts) foi removido junto com a fatia.
 *
 * Modelo (planilha, aba "Simples × Regime Regular"):
 *  - Caminho A (option pela permanência integral): DAS cheio com CBS/IBS por
 *    dentro (partilha da faixa); o cliente B2B credita apenas a fatia de
 *    CBS+IBS efetivamente cobrada no DAS (LC 214/2025, art. 47, § 9º, I;
 *    Res. CGSN 140/2018, art. 58, §§ 4º e 7º).
 *  - Caminho B (option pelo regime regular de CBS/IBS — art. 22-A): DAS
 *    reduzido (parcelas CBS/IBS retiradas do DAS) e essas parcelas recolhidas
 *    POR FORA à alíquota de referência (padrão 10,5%), MENOS os créditos das
 *    compras com direito a crédito; o cliente B2B recebe o crédito integral
 *    sobre a nota.
 *
 * CASO DE TESTE (planilha): Anexo I faixa 3, faturamento mensal 50.000, 40%
 * B2B, compras 20.000, alíquota das compras 10,5% → Caminho A R$ 3.595,00
 * (7,19% do faturamento), Caminho B R$ 6.187,78 (12,38%), diferença B−A
 * R$ 2.592,78.
 */

import type { LinhaMemoria, MarcaVerificacao, TabelaAnexo, TabelaFaixa } from '@/lib/simplesReforma'

/** Marcas de confiança do simulador (3 níveis, padrão Radar/Legislação). */
export type MarcaSimulador = MarcaVerificacao | 'SECUNDÁRIO'

/** Linha da memória do simulador — mesma forma da memória da calculadora DAS. */
export type LinhaMemoriaSimulador = Omit<LinhaMemoria, 'marca'> & { marca: MarcaSimulador }

interface ContextoAnexo {
  faixa: TabelaFaixa
  numeroFaixa: number
  aliquotaEfetivaPct: number
}

/** Localiza a faixa do anexo pela RBT12 e calcula a alíquota efetiva (art. 18). */
export function localizarContexto(
  anexoDef: TabelaAnexo,
  faixas: TabelaFaixa[],
  rbt12: number,
): ContextoAnexo | undefined {
  const faixa = faixas.find(
    (f) => rbt12 > (f.rbt12_inicial ?? -1) && rbt12 <= (f.rbt12_final ?? Infinity),
  )
  if (!faixa) return undefined
  const numeroFaixa = faixa.faixa ?? faixas.indexOf(faixa) + 1
  const efetiva = Math.max(
    0,
    ((rbt12 * (faixa.aliquota_nominal / 100) - (faixa.parcela_a_deduzir ?? 0)) / rbt12) * 100,
  )
  return { faixa, numeroFaixa, aliquotaEfetivaPct: Math.round(efetiva * 100) / 100 }
}

// ---------------------------------------------------------------------------
// Fontes legais do modelo novo
// ---------------------------------------------------------------------------
export const FONTES_ART22A = {
  lc123Anexos: 'LC 123/2006, art. 18, §§ 1º a 5º (tabelas dos Anexos I a V, redação LC 214/2025)',
  lc123Formula: 'LC 123/2006, art. 18, § 1º (redação LC 214/2025): fórmula da alíquota efetiva',
  lc123Teto: 'LC 123/2006, art. 3º: limite de RBT12 de R$ 4.800.000,00',
  cgsn196: 'Resolução CGSN 196/2026 — tabelas e janelas de opção do Simples na Reforma 2027–2028',
  partilha: 'LC 214/2025, art. 36: partilha do DAS 2027–2028 (CBS 15,33% e IBS 0,17% no DAS)',
  art22a:
    'Res. CGSN 140/2018, art. 22-A (redação Res. CGSN 196/2026): opção pelo regime regular de CBS e IBS no Simples — irretratável no semestre',
  art47_9: 'LC 214/2025, art. 47, § 9º, I: crédito do adquirente que compra de optante do Simples',
  art58:
    'LC 214/2025, art. 47, § 9º, I; Res. CGSN 140/2018, art. 58, §§ 4º e 7º (redação Res. CGSN 196/2026): crédito do cliente limitado ao CBS+IBS efetivamente cobrado no DAS',
  referencia:
    'Alíquota de referência CBS+IBS 2027 (padrão 10,5%): Resolução SF nº 61/2026 (CBS 10,4%) + ADCT, art. 127 (IBS 0,1%) — alíquotas definitivas ainda serão fixadas pelo Senado (LC 214/2025, art. 349)',
  fatorR: 'LC 123/2006, art. 18, § 5º-B: Fator R; ≥ 28% → Anexo III, < 28% → Anexo V',
} as const

/** Alíquota de referência CBS+IBS aplicada por fora no Caminho B (%). */
export const ALIQUOTA_REFERENCIA_B = 10.5
/** Percentual padrão de vendas B2B (planilha). */
export const PCT_B2B_PADRAO = 40

/**
 * Aviso obrigatório no topo do comparativo — texto pedido pelo usuário.
 */
export const AVISO_APOIO_DECISAO =
  'SIMULAÇÃO DE APOIO À DECISÃO, NÃO É RECOMENDAÇÃO. A opção do art. 22-A é irretratável no semestre. Estimativa de carga federal — não considera ICMS-ST, tributos monofásicos, reduções específicas por produto nem mudança de preço; as alíquotas de referência de CBS/IBS ainda serão fixadas pelo Senado (LC 214/2025, art. 349).'

export interface EntradaCaminhos {
  anexo: TabelaAnexo | undefined
  faixas: TabelaFaixa[]
  /** Receita bruta do mês (R$) — base do DAS e dos caminhos. */
  receitaMes: number
  /** % de vendas B2B (0–100). Padrão 40 (planilha). */
  pctB2b: number
  /** Compras do mês com direito a crédito CBS/IBS (R$). */
  comprasComCredito: number
  /** Alíquota CBS+IBS das compras (%). Padrão 10,5 (planilha). */
  aliquotaComprasPct: number
  /** Folha 12m (Fator R, anexos III/V) — só para registro na memória. */
  folha12?: number
}

export interface CaminhoResultado {
  /** Rótulo e fórmula da opção (texto da memória). */
  rotulo: string
  formula: string
  /** Custo MENSAL do caminho em R$. */
  custoMensal: number
  /** Custo do caminho como % da receita do mês. */
  custoPctReceita: number
  /** Crédito extra de CBS/IBS que o cliente B2B recebe neste caminho (R$/mês). */
  creditoExtraClienteB2b: number
  /** Memória de cálculo própria do caminho. */
  memoria: LinhaMemoriaSimulador[]
}

export interface ResultadoCaminhos {
  ok: boolean
  erro?: string
  anexo: string
  rotuloAnexo: string
  faixa?: number
  aliquotaEfetivaPct?: number
  /** Faturamento do mês e % B2B informados (eco p/ memória). */
  receitaMes: number
  pctB2b: number
  comprasComCredito: number
  aliquotaComprasPct: number
  caminhoA: CaminhoResultado
  caminhoB: CaminhoResultado
  /** Caminho B − Caminho A, em R$ (positivo = A sai mais barato). */
  diferencaBA: number
  /** Fontes legais usadas (o mesmo objeto FONTES_ART22A, para a UI). */
  fontes: typeof FONTES_ART22A
}

const fmtBrl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtPct = (v: number) =>
  `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

const r2 = (v: number) => Math.round(v * 100) / 100

/** Registra uma linha da memória com numeração sequencial. */
function registrar(
  memoria: LinhaMemoriaSimulador[],
  linha: Omit<LinhaMemoriaSimulador, 'ordem'>,
): void {
  memoria.push({ ...linha, ordem: memoria.length + 1 })
}

/**
 * Motor novo — decisão isolada do art. 22-A (Caminho A × Caminho B).
 * A memória de cálculo é gerada DURANTE o cálculo (padrão do projeto).
 */
export function calcularCaminhosArt22a(entrada: EntradaCaminhos): ResultadoCaminhos {
  const {
    anexo: anexoDef,
    faixas,
    receitaMes,
    pctB2b,
    comprasComCredito,
    aliquotaComprasPct,
  } = entrada

  const caminhoAVazio: CaminhoResultado = {
    rotulo: 'Caminho A — permanecer no Simples integral (DAS cheio, CBS/IBS por dentro)',
    formula: 'DAS do mês (sem opção pelo art. 22-A)',
    custoMensal: 0,
    custoPctReceita: 0,
    creditoExtraClienteB2b: 0,
    memoria: [],
  }
  const caminhoBVazio: CaminhoResultado = {
    rotulo: 'Caminho B — option pelo regime regular de CBS/IBS (art. 22-A)',
    formula: 'DAS reduzido + CBS/IBS por fora à alíquota de referência − créditos das compras',
    custoMensal: 0,
    custoPctReceita: 0,
    creditoExtraClienteB2b: 0,
    memoria: [],
  }
  const resultado: ResultadoCaminhos = {
    ok: false,
    anexo: anexoDef?.anexo ?? '',
    rotuloAnexo: anexoDef?.rotulo ?? '',
    receitaMes,
    pctB2b,
    comprasComCredito,
    aliquotaComprasPct,
    caminhoA: caminhoAVazio,
    caminhoB: caminhoBVazio,
    diferencaBA: 0,
    fontes: FONTES_ART22A,
  }

  if (!anexoDef) {
    resultado.erro = 'Anexo não localizado nas tabelas do banco.'
    return resultado
  }
  if (anexoDef.mei) {
    resultado.erro =
      'O comparativo art. 22-A não se aplica ao MEI: o MEI recolhe DAS fixo (R$ 7,00 em 2027 — CBS R$ 0,994 + IBS R$ 0,006) e não tem a opção pelo regime regular de CBS/IBS.'
    return resultado
  }
  if (receitaMes <= 0) {
    resultado.erro = 'Informe a receita do mês maior que zero para simular.'
    return resultado
  }
  const LIMITE = 4_800_000
  if (receitaMes > LIMITE) {
    resultado.erro = `Receita do mês acima do teto mensal do Simples Nacional (${fmtBrl(LIMITE)}) — a empresa não poderia optar pelo regime.`
    return resultado
  }

  const pctB2bEfeito = Math.min(100, Math.max(0, pctB2b))
  const aliquotaCompras = Math.max(0, aliquotaComprasPct)
  const compras = Math.max(0, comprasComCredito)

  // ----- Faixa e alíquota efetiva (mesma fórmula da calculadora DAS) --------
  // A faixa/anexo é um regime de RBT12 (12 meses); o comparativo é mensal —
  // a planilha converte o faturamento do mês em base anualizada p/ a faixa.
  const rbt12 = receitaMes * 12
  const ctx = localizarContexto(anexoDef, faixas, rbt12)
  if (!ctx) {
    resultado.erro = 'Nenhuma faixa do anexo cobre a receita informada.'
    return resultado
  }

  resultado.faixa = ctx.numeroFaixa
  resultado.aliquotaEfetivaPct = ctx.aliquotaEfetivaPct

  // ===========================================================================
  // CAMINHO A — DAS cheio (permanência integral), cliente B2B credita a fatia
  // ===========================================================================
  const memoriaA = resultado.caminhoA.memoria

  registrar(memoriaA, {
    etapa: 'A1. Faixa do anexo pela receita do mês',
    descricao: `Receita do mês de ${fmtBrl(receitaMes)} cai na ${ctx.numeroFaixa}ª faixa do ${anexoDef.rotulo}.`,
    valor: `${ctx.numeroFaixa}ª faixa`,
    fonteLegal: FONTES_ART22A.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  registrar(memoriaA, {
    etapa: 'A2. Alíquota efetiva',
    descricao: 'Alíquota efetiva da faixa — a mesma fórmula da calculadora DAS.',
    valor: fmtPct(ctx.aliquotaEfetivaPct),
    formula: '(RBT12 × alíq. nominal − parcela a deduzir) ÷ RBT12',
    fonteLegal: FONTES_ART22A.lc123Formula,
    marca: 'CONFIRMADO',
  })

  const dasCheio = r2(receitaMes * (ctx.aliquotaEfetivaPct / 100))

  registrar(memoriaA, {
    etapa: 'A3. DAS do mês (caminho A)',
    descricao: 'Receita do mês × alíquota efetiva — DAS cheio, com CBS/IBS por dentro.',
    valor: fmtBrl(dasCheio),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(ctx.aliquotaEfetivaPct)} = ${fmtBrl(dasCheio)}`,
    fonteLegal: FONTES_ART22A.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  // Partilha da faixa (fallback 15,5% quando a faixa não traz %). SEM round
  // intermediário: a planilha arredonda só o resultado final do caminho.
  const partilhaPct = (ctx.faixa.pct_cbs ?? 15.33) + (ctx.faixa.pct_ibs ?? 0.17)
  const fatiaCbsIbs = dasCheio * (partilhaPct / 100)

  registrar(memoriaA, {
    etapa: 'A4. Fatia de CBS + IBS dentro do DAS',
    descricao: `Fração do DAS que corresponde a CBS e IBS (partilha da ${ctx.numeroFaixa}ª faixa; fallback 15,5% quando a faixa não traz %).`,
    valor: fmtBrl(fatiaCbsIbs),
    formula: `${fmtBrl(dasCheio)} × ${fmtPct(partilhaPct)} = ${fmtBrl(fatiaCbsIbs)}`,
    fonteLegal: FONTES_ART22A.partilha,
    marca: 'CONFIRMADO',
  })

  registrar(memoriaA, {
    etapa: 'A5. Custo do caminho A',
    descricao: 'DAS cheio — a empresa não option pelo art. 22-A, recolhe tudo pelo DAS.',
    valor: fmtBrl(dasCheio),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(ctx.aliquotaEfetivaPct)}`,
    fonteLegal: FONTES_ART22A.art22a,
    marca: 'CONFIRMADO',
  })

  // Crédito do cliente B2B: só a fatia de CBS+IBS cobrada no DAS, proporcional
  // à parte B2B da receita (art. 47 §9º I; Res. CGSN 140, art. 58 §§4º/7º).
  const creditoClienteA = r2(fatiaCbsIbs * (pctB2bEfeito / 100))

  registrar(memoriaA, {
    etapa: 'A6. Crédito do cliente B2B (limitado à fatia do DAS)',
    descricao: `Nas vendas B2B (${fmtPct(pctB2bEfeito)} do faturamento), o cliente PJ credita apenas o montante de CBS+IBS efetivamente cobrado no DAS, proporcional à nota — NÃO o crédito cheio do regime regular (art. 58, §§ 4º e 7º).`,
    valor: fmtBrl(creditoClienteA),
    formula: `fatia CBS+IBS do DAS (${fmtBrl(fatiaCbsIbs)}) × ${fmtPct(pctB2bEfeito)} B2B = ${fmtBrl(creditoClienteA)}`,
    fonteLegal: FONTES_ART22A.art58,
    marca: 'CONFIRMADO',
  })

  resultado.caminhoA = {
    ...caminhoAVazio,
    custoMensal: dasCheio,
    custoPctReceita: r2((dasCheio / receitaMes) * 100),
    creditoExtraClienteB2b: creditoClienteA,
  }

  // ===========================================================================
  // CAMINHO B — option (art. 22-A): DAS reduzido + CBS/IBS por fora − créditos
  // ===========================================================================
  const memoriaB = resultado.caminhoB.memoria

  registrar(memoriaB, {
    etapa: 'B1. DAS reduzido (art. 22-A)',
    descricao: `Optando pelo regime regular de CBS/IBS, o DAS sai SEM as parcelas desses tributos (art. 22-A): ${fmtBrl(dasCheio)} − fatia de CBS+IBS (${fmtBrl(fatiaCbsIbs)}).`,
    valor: fmtBrl(r2(dasCheio - fatiaCbsIbs)),
    formula: `${fmtBrl(dasCheio)} (DAS cheio) − ${fmtBrl(fatiaCbsIbs)} (fatia CBS+IBS) = ${fmtBrl(r2(dasCheio - fatiaCbsIbs))}`,
    fonteLegal: FONTES_ART22A.art22a,
    marca: 'CONFIRMADO',
  })

  const cbsIbsPorFora = r2(receitaMes * (ALIQUOTA_REFERENCIA_B / 100))

  registrar(memoriaB, {
    etapa: 'B2. CBS + IBS por fora (alíquota de referência)',
    descricao: `A fatia retirada do DAS é recolhida por fora à alíquota de referência de ${fmtPct(ALIQUOTA_REFERENCIA_B)} sobre a receita do mês (estimativa padrão da planilha 2027).`,
    valor: fmtBrl(cbsIbsPorFora),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(ALIQUOTA_REFERENCIA_B)} = ${fmtBrl(cbsIbsPorFora)}`,
    fonteLegal: FONTES_ART22A.referencia,
    marca: 'VALIDAR',
    observacao:
      'A alíquota de referência efetiva depende da UF/município (IBS estadual + municipal) e ainda será fixada pelo Senado (LC 214/2025, art. 349).',
  })

  const creditosCompras = r2(compras * (aliquotaCompras / 100))

  registrar(memoriaB, {
    etapa: 'B3. Créditos das compras com direito a crédito',
    descricao: `Compras do mês com direito a crédito de ${fmtBrl(compras)} à alíquota CBS+IBS de ${fmtPct(aliquotaCompras)} — descontados do recolhimento por fora.`,
    valor: fmtBrl(creditosCompras),
    formula: `${fmtBrl(compras)} × ${fmtPct(aliquotaCompras)} = ${fmtBrl(creditosCompras)}`,
    fonteLegal: FONTES_ART22A.art22a,
    marca: 'CONFIRMADO',
  })

  const custoB = r2(Math.max(0, dasCheio - fatiaCbsIbs + cbsIbsPorFora - creditosCompras))

  registrar(memoriaB, {
    etapa: 'B4. Custo do caminho B',
    descricao: 'DAS reduzido + CBS/IBS por fora − créditos das compras.',
    valor: fmtBrl(custoB),
    formula: `${fmtBrl(r2(dasCheio - fatiaCbsIbs))} (DAS reduzido) + ${fmtBrl(cbsIbsPorFora)} (CBS/IBS por fora) − ${fmtBrl(creditosCompras)} (créditos) = ${fmtBrl(custoB)}`,
    fonteLegal: FONTES_ART22A.art22a,
    marca: 'VALIDAR',
    observacao:
      'Caminho B mais caro NÃO significa que a opção seja ruim: o cliente B2B passa a receber o crédito integral da nota (passo B5) — o custo extra pode ser repassado no preço.',
  })

  // Crédito do cliente B2B: integral sobre a nota B2B (receita B2B × alíquota
  // de referência) — a diferença para o caminho A é o crédito extra.
  const creditoClienteB = r2(receitaMes * (pctB2bEfeito / 100) * (ALIQUOTA_REFERENCIA_B / 100))
  const creditoExtraB = r2(Math.max(0, creditoClienteB - creditoClienteA))

  registrar(memoriaB, {
    etapa: 'B5. Crédito do cliente B2B (integral sobre a nota)',
    descricao: `No caminho B o cliente PJ recebe o crédito CHEIO de CBS+IBS da nota B2B: ${fmtBrl(receitaMes)} × ${fmtPct(pctB2bEfeito)} B2B × ${fmtPct(ALIQUOTA_REFERENCIA_B)} = ${fmtBrl(creditoClienteB)} (no caminho A credita apenas ${fmtBrl(creditoClienteA)}).`,
    valor: fmtBrl(creditoClienteB),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(pctB2bEfeito)} B2B × ${fmtPct(ALIQUOTA_REFERENCIA_B)} = ${fmtBrl(creditoClienteB)}`,
    fonteLegal: FONTES_ART22A.art47_9,
    marca: 'CONFIRMADO',
  })

  resultado.caminhoB = {
    ...caminhoBVazio,
    custoMensal: custoB,
    custoPctReceita: r2((custoB / receitaMes) * 100),
    creditoExtraClienteB2b: creditoExtraB,
  }

  // ===========================================================================
  // Diferença
  // ===========================================================================
  resultado.diferencaBA = r2(custoB - dasCheio)
  resultado.ok = true
  return resultado
}
