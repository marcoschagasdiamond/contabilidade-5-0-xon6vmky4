/**
 * Motor do Simulador "Simples × Regime Regular" — Simples na Reforma 2027.
 *
 * Compara o custo anual do Simples Nacional (DAS) contra o regime regular
 * (Lucro Presumido / Lucro Real) para o mesmo faturamento, modelando as duas
 * regras centrais da decisão de 2027:
 *
 *  1. DAS reduzido das parcelas de CBS/IBS (Res. CGSN 140/2018, art. 22-A, na
 *     redação da Res. CGSN 196/2026): o optante pode recolher CBS e IBS por
 *     fora, no regime regular, e o DAS sai SEM essas fatias.
 *  2. Crédito limitado do cliente B2B (LC 123/2006, art. 23, § 1º-A; LC
 *     214/2025, art. 47, § 9º, II; Res. CGSN 140/2018, art. 58, §§ 4º e 7º,
 *     redação Res. CGSN 196/2026): quem compra de empresa do Simples toma
 *     crédito só do montante efetivamente cobrado no DAS — a fatia da faixa —
 *     e não o valor cheio do regime regular. Isso pesa na competição: o
 *     cliente PJ pode preferir um fornecedor do regime regular.
 *
 * Reutiliza LinhaMemoria/MarcaVerificacao da calculadora DAS
 * (src/lib/simplesReforma.ts) e o padrão visual da memória expansível.
 * Marca SECUNDÁRIO segue o padrão do Radar/Legislação: confirmado em fonte
 * secundária idônea, pendente de conferência no texto oficial.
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

const FONTES = {
  lc123Anexos: 'LC 123/2006, art. 18, §§ 1º a 5º (tabelas dos Anexos I a V, redação LC 214/2025)',
  lc123Formula: 'LC 123/2006, art. 18, § 1º (redação LC 214/2025): fórmula da alíquota efetiva',
  lc214Partilha:
    'LC 214/2025, art. 36; Res. CGSN 196/2026 (partilha do DAS 2027–2028: CBS 15,33% e IBS 0,17%)',
  art22a:
    'Res. CGSN 140/2018, art. 22-A (redação Res. CGSN 196/2026): opção pelo regime regular de CBS e IBS no Simples — recolhimento por fora do DAS',
  art58:
    'LC 123/2006, art. 23, § 1º-A; LC 214/2025, art. 47, § 9º, II; Res. CGSN 140/2018, art. 58, §§ 4º e 7º (redação Res. CGSN 196/2026)',
  referencia:
    'CBS de referência 2027: Resolução SF nº 61/2026 (10,4%); IBS de referência 2027–2028: ADCT, art. 127 (0,1%) — alíquotas definitivas ainda serão fixadas pelo Senado (LC 214/2025, art. 349)',
  lucroPresumido:
    'Lei nº 9.249/1995, arts. 15 e 25; Lei nº 9.318/1996, art. 1º (presunções de 8% e 16%) — parcela aproximada para o comparativo',
  lucroReal:
    'Lei nº 9.249/1995, art. 15; Lei nº 10.637/2002, art. 1º; Lei nº 10.865/2004, art. 1º — parcela aproximada para o comparativo',
  teto: 'LC 123/2006, art. 3º: limite de RBT12 de R$ 4.800.000,00',
}

export type CustoAdicionalRegular = 'lucro_presumido' | 'lucro_real'

export type PerfilClientes = 'b2b' | 'misto' | 'b2c'

export interface EntradaSimulador {
  anexo: TabelaAnexo | undefined
  faixas: TabelaFaixa[]
  /** Receita bruta anual projetada para 2027 (referência do comparativo). */
  receitaAnual: number
  custoAdicionalRegular: CustoAdicionalRegular
  perfilClientes: PerfilClientes
  folha12?: number
}

export interface ResultadoLado {
  /** DAS anual do Simples (regra por dentro). */
  dasAnual: number
  /** Fatia de CBS+IBS dentro do DAS. */
  dasParteCbsIbs: number
  /** DAS anual com a opção do art. 22-A (recolhe CBS/IBS por fora). */
  dasReduzidoAnual: number
  /** CBS+IBS apurados por fora (estimativa = fatia retirada do DAS). */
  cbsIbsPorFora: number
  /** Carga total anual do lado. */
  cargaTotal: number
  memoria: LinhaMemoriaSimulador[]
}

export interface ResultadoSimulador {
  ok: boolean
  erro?: string
  anexo: string
  rotuloAnexo: string
  fatorR?: number
  anexoSugerido?: string
  dasSimples: ResultadoLado
  regular: ResultadoLado
  /** Positivo = Simples sai mais barato no comparativo de carga. */
  economiaSimples: number
  /** Crédito limitado que o cliente B2B toma ao comprar do Simples (R$/ano). */
  creditoClienteSimples: number
  /** Crédito que o cliente tomaria de fornecedor do regime regular (R$/ano). */
  creditoClienteRegular: number
  /** % do preço que o fornecedor do Simples deixaria de cobrar para empatar. */
  descontoParaEmpatar: number
  memoriaB2b: LinhaMemoriaSimulador[]
}

interface ContextoAnexo {
  faixa: TabelaFaixa
  numeroFaixa: number
  aliquotaEfetiva: number
}

function localizarContexto(
  anexoDef: TabelaAnexo,
  faixas: TabelaFaixa[],
  receitaAnual: number,
): ContextoAnexo | undefined {
  const rbt12 = receitaAnual / 12
  const faixa = faixas.find(
    (f) => rbt12 > (f.rbt12_inicial ?? -1) && rbt12 <= (f.rbt12_final ?? Infinity),
  )
  if (!faixa) return undefined
  const numeroFaixa = faixa.faixa ?? faixas.indexOf(faixa) + 1
  const alqNominal = faixa.aliquota_nominal
  const pd = faixa.parcela_a_deduzir ?? 0
  const aliquotaEfetiva = Math.max(0, ((rbt12 * (alqNominal / 100) - pd) / rbt12) * 100)
  return { faixa, numeroFaixa, aliquotaEfetiva }
}

function fatiaCbsIbs(faixa: TabelaFaixa): number {
  // Fallback da partilha CBS 15,33% / IBS 0,17% (mesmo fallback do motor da
  // calculadora da parte 1 — a faixa do banco pode não ter os campos).
  const cbs = faixa.pct_cbs ?? 15.33
  const ibs = faixa.pct_ibs ?? 0.17
  return cbs + ibs
}

/** Alíquotas de referência de 2027 (CBS 10,4% Res. SF 61/2026 + IBS 0,1% ADCT). */
const ALQ_REF_CBS_IBS = 10.5

/** Lado Simples: DAS cheio e DAS reduzido (art. 22-A) para o mesmo faturamento. */
function calcularLadoSimples(
  anexoDef: TabelaAnexo,
  ctx: ContextoAnexo,
  receitaAnual: number,
): ResultadoLado {
  const memoria: LinhaMemoriaSimulador[] = []
  let ordem = 0
  const registrar = (linha: Omit<LinhaMemoriaSimulador, 'ordem'>) => {
    memoria.push({ ...linha, ordem: ++ordem })
  }

  const pctCbsIbs = fatiaCbsIbs(ctx.faixa)

  registrar({
    etapa: '1. Faixa do anexo pela receita anual',
    descricao: `Receita anual de ${fmtBrl(receitaAnual)} → RBT12 equivalente de ${fmtBrl(receitaAnual / 12)}, que cai na ${ctx.numeroFaixa}ª faixa do ${anexoDef.rotulo}.`,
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

  const dasAnual = Math.round(receitaAnual * (ctx.aliquotaEfetiva / 100) * 100) / 100
  const dasParteCbsIbs = Math.round(dasAnual * (pctCbsIbs / 100) * 100) / 100

  registrar({
    etapa: '3. DAS anual (por dentro — regra padrão)',
    descricao: `Receita anual × alíquota efetiva. Nesta regra, CBS e IBS ficam DENTRO do DAS: ${fmtPct(pctCbsIbs)} do valor são desses dois tributos (partilha da faixa).`,
    valor: fmtBrl(dasAnual),
    formula: `${fmtBrl(receitaAnual)} × ${fmtPct(ctx.aliquotaEfetiva)} = ${fmtBrl(dasAnual)}`,
    fonteLegal: FONTES.lc214Partilha,
    marca: 'CONFIRMADO',
  })

  registrar({
    etapa: '4. Fatia de CBS + IBS dentro do DAS',
    descricao: `Fração do DAS que corresponde a CBS e IBS (partilha da ${ctx.numeroFaixa}ª faixa do anexo).`,
    valor: fmtBrl(dasParteCbsIbs),
    formula: `${fmtBrl(dasAnual)} × ${fmtPct(pctCbsIbs)} = ${fmtBrl(dasParteCbsIbs)}`,
    fonteLegal: 'Res. CGSN 196/2026 (partilha do DAS 2027–2028 por tributo, faixa a faixa)',
    marca: 'CONFIRMADO',
  })

  const dasReduzidoAnual = Math.round((dasAnual - dasParteCbsIbs) * 100) / 100

  registrar({
    etapa: '5. DAS reduzido (opção pelo regime regular — art. 22-A)',
    descricao: `Optando pelo regime regular de CBS e IBS, o DAS sai SEM as parcelas desses dois tributos (art. 22-A): esses tributos passam a ser apurados à parte, no regime regular.`,
    valor: fmtBrl(dasReduzidoAnual),
    formula: `${fmtBrl(dasAnual)} − ${fmtBrl(dasParteCbsIbs)} = ${fmtBrl(dasReduzidoAnual)}`,
    fonteLegal: FONTES.art22a,
    marca: 'CONFIRMADO',
  })

  registrar({
    etapa: '6. CBS + IBS por fora (estimativa)',
    descricao: `Aproximação conservadora de trabalho: o montante a recolher por fora é estimado como igual à fatia retirada do DAS. A apuração real usa as alíquotas de referência da UF/município e o regime de apuração — pode ser maior ou menor.`,
    valor: fmtBrl(dasParteCbsIbs),
    formula: `${fmtBrl(dasAnual)} × ${fmtPct(pctCbsIbs)} = ${fmtBrl(dasParteCbsIbs)}`,
    fonteLegal: FONTES.referencia,
    marca: 'VALIDAR',
    observacao:
      'A carga real de CBS + IBS por fora depende do regime de apuração e das alíquotas de referência da UF e do município (IBS estadual + municipal).',
  })

  const cargaTotal = Math.round((dasReduzidoAnual + dasParteCbsIbs) * 100) / 100

  registrar({
    etapa: '7. Carga total do lado Simples (DAS reduzido + CBS/IBS por fora)',
    descricao:
      'Soma do DAS reduzido (art. 22-A) com as parcelas de CBS e IBS por fora — estimativa de carga total anual do Simples com o regime regular de CBS/IBS.',
    valor: fmtBrl(cargaTotal),
    formula: `${fmtBrl(dasReduzidoAnual)} + ${fmtBrl(dasParteCbsIbs)} = ${fmtBrl(cargaTotal)}`,
    fonteLegal: FONTES.art22a,
    marca: 'VALIDAR',
    observacao:
      'No regime regular real, CBS e IBS são não-cumulativos: a carga depende de créditos e das alíquotas de referência.',
  })

  return {
    dasAnual,
    dasParteCbsIbs,
    dasReduzidoAnual,
    cbsIbsPorFora: dasParteCbsIbs,
    cargaTotal,
    memoria,
  }
}

/** Lado Regime Regular: carga federal aproximada para o mesmo faturamento. */
function calcularLadoRegular(
  receitaAnual: number,
  custoAdicional: CustoAdicionalRegular,
): ResultadoLado {
  const memoria: LinhaMemoriaSimulador[] = []
  let ordem = 0
  const registrar = (linha: Omit<LinhaMemoriaSimulador, 'ordem'>) => {
    memoria.push({ ...linha, ordem: ++ordem })
  }

  let carga = 0

  if (custoAdicional === 'lucro_presumido') {
    // Estimativa de trabalho: presunções de 8% (comércio) e 16% (serviços)
    // aplicadas como base anual média de 12% + alíquotas vigentes.
    const basePresumida = receitaAnual * 0.12
    const irpjCsll = basePresumida * 0.34
    const pisCofins = receitaAnual * 0.0365 // PIS/COFINS cumulativos
    carga = irpjCsll + pisCofins

    registrar({
      etapa: '1. Estimativa de carga no Lucro Presumido',
      descricao: `Aproximação de trabalho para receita anual de ${fmtBrl(receitaAnual)}: base presumida média de 12% (média das presunções de 8% e 16%), IRPJ + CSLL de ${fmtBrl(irpjCsll)} e PIS/COFINS cumulativos de ${fmtBrl(pisCofins)}.`,
      valor: fmtBrl(carga),
      formula: `(${fmtBrl(receitaAnual)} × 12% × 34%) + (${fmtBrl(receitaAnual)} × 3,65%) = ${fmtBrl(carga)}`,
      fonteLegal: FONTES.lucroPresumido,
      marca: 'VALIDAR',
      observacao:
        'A carga real depende da atividade (presunção de 8% ou 16%), do adicional de IRPJ e do ISS/ICMS do município/UF — usar como ordem de grandeza.',
    })
  } else {
    // Lucro Real: estimativa conservadora de trabalho.
    const base = receitaAnual * 0.08
    const irpjCsll = base * 0.34
    const pisCofins = receitaAnual * 0.0925 // PIS/COFINS não-cumulativos
    carga = irpjCsll + pisCofins

    registrar({
      etapa: '1. Estimativa de carga no Lucro Real',
      descricao: `Aproximação conservadora de trabalho: base de lucro de 8% da receita, IRPJ + CSLL de ${fmtBrl(irpjCsll)} e PIS/COFINS não-cumulativos de ${fmtBrl(pisCofins)}.`,
      valor: fmtBrl(carga),
      formula: `(${fmtBrl(receitaAnual)} × 8% × 34%) + (${fmtBrl(receitaAnual)} × 9,25%) = ${fmtBrl(carga)}`,
      fonteLegal: FONTES.lucroReal,
      marca: 'VALIDAR',
      observacao:
        'No Lucro Real a carga real depende do lucro efetivo e dos créditos — estimativa de trabalho para o comparativo.',
    })
  }

  registrar({
    etapa: '2. CBS + IBS integram a apuração (regime regular)',
    descricao:
      'No regime regular, CBS e IBS integram a apuração com as alíquotas de referência de 2027 — e o cliente PJ toma o crédito INTEGRAL do valor cobrado na nota.',
    valor: `CBS ${fmtPct(10.4)} + IBS ${fmtPct(0.1)}`,
    fonteLegal: FONTES.referencia,
    marca: MARCA_SECUNDARIO,
    observacao:
      'Definitivas ainda serão fixadas pelo Senado (LC 214/2025, art. 349). O ISS/ICMS do regime regular não está incluído nesta estimativa.',
  })

  return {
    dasAnual: 0,
    dasParteCbsIbs: 0,
    dasReduzidoAnual: 0,
    cbsIbsPorFora: 0,
    cargaTotal: Math.round(carga * 100) / 100,
    memoria,
  }
}

/**
 * Crédito limitado que o cliente B2B toma ao comprar de empresa do Simples
 * (art. 58, §§ 4º e 7º), comparado ao crédito cheio do regime regular.
 * Passos gravados na memória do lado Simples (continuam a numeração).
 */
function registrarPassosB2b(
  ctx: ContextoAnexo,
  dasAnual: number,
  receitaAnual: number,
  perfilClientes: PerfilClientes,
  memoria: LinhaMemoriaSimulador[],
): { creditoClienteSimples: number; creditoClienteRegular: number; descontoParaEmpatar: number } {
  let ordem = memoria.length
  const registrar = (linha: Omit<LinhaMemoriaSimulador, 'ordem'>) => {
    memoria.push({ ...linha, ordem: ++ordem })
  }

  const pesoB2b = perfilClientes === 'b2b' ? 1 : perfilClientes === 'misto' ? 0.5 : 0

  if (pesoB2b === 0) {
    registrar({
      etapa: '8. Crédito do cliente B2B — não se aplica',
      descricao:
        'Receita 100% B2C (consumidor final): quem compra não aproveita crédito de CBS/IBS, então o regime do fornecedor não pesa na decisão.',
      valor: 'Não se aplica',
      fonteLegal: FONTES.art58,
      marca: 'CONFIRMADO',
    })
    return { creditoClienteSimples: 0, creditoClienteRegular: 0, descontoParaEmpatar: 0 }
  }

  const fatia = fatiaCbsIbs(ctx.faixa)
  const creditoClienteSimples = Math.round(dasAnual * (fatia / 100) * pesoB2b * 100) / 100

  registrar({
    etapa: '8. Crédito limitado do cliente B2B (art. 58, §§ 4º e 7º)',
    descricao: `Perfil "${perfilClientes}" informado: parte da receita vem de clientes PJ do regime regular. O cliente toma crédito apenas do montante cobrado no DAS — aqui, ${fmtPct(fatia)} da nota em CBS+IBS —, limitado ao que o fornecedor efetivamente deve no Simples. NÃO é o crédito cheio do regime regular.`,
    valor: fmtBrl(creditoClienteSimples),
    formula: `DAS anual (${fmtBrl(dasAnual)}) × ${fmtPct(fatia)} × peso B2B (${perfilClientes === 'b2b' ? '100' : '50'}%) = ${fmtBrl(creditoClienteSimples)}`,
    fonteLegal: FONTES.art58,
    marca: 'CONFIRMADO',
  })

  const creditoClienteRegular =
    Math.round(receitaAnual * (ALQ_REF_CBS_IBS / 100) * pesoB2b * 100) / 100

  registrar({
    etapa: '9. Crédito do cliente se o fornecedor fosse do regime regular',
    descricao: `Ao comprar de um fornecedor do regime regular, o cliente credita o valor cheio da nota (alíquotas de referência de 2027: CBS 10,4% + IBS 0,1%) — ${fmtBrl(creditoClienteRegular)} por ano, contra ${fmtBrl(creditoClienteSimples)} do fornecedor do Simples.`,
    valor: fmtBrl(creditoClienteRegular),
    formula: `receita B2B × ${fmtPct(ALQ_REF_CBS_IBS)} = ${fmtBrl(creditoClienteRegular)}`,
    fonteLegal: FONTES.referencia,
    marca: 'VALIDAR',
  })

  // Desconto % sobre o preço que o fornecedor do Simples deixaria de cobrar
  // para que o cliente empatasse o custo (crédito cheio vs. crédito limitado).
  const deltaCredito = Math.max(0, creditoClienteRegular - creditoClienteSimples)
  const descontoParaEmpatar =
    receitaAnual > 0 ? Math.round((deltaCredito / receitaAnual) * 100 * 100) / 100 : 0

  registrar({
    etapa: '10. Descasamento competitivo',
    descricao: `Para o cliente PJ empatar o custo depois do crédito, o fornecedor do Simples precisaria cobrar cerca de ${fmtPct(descontoParaEmpatar)} a menos na receita B2B (${fmtBrl(deltaCredito)} por ano). Esse é o atrito competitivo da fatia limitada — avaliar na precificação B2B.`,
    valor: fmtPct(descontoParaEmpatar),
    formula: `(${fmtBrl(creditoClienteRegular)} − ${fmtBrl(creditoClienteSimples)}) ÷ ${fmtBrl(receitaAnual)} = ${fmtPct(descontoParaEmpatar)}`,
    fonteLegal: FONTES.art58,
    marca: 'VALIDAR',
    observacao:
      'Aproximação: o crédito do regime regular depende das alíquotas definitivas e dos créditos do próprio cliente. A exceção é o fornecedor do Simples que optou pelo regime regular (art. 22-A): este gera crédito integral, como o regime regular.',
  })

  return {
    creditoClienteSimples,
    creditoClienteRegular,
    descontoParaEmpatar,
  }
}

/** Ponto de entrada do simulador (chamado pela página /simples-reforma). */
export function calcularSimuladorSimplesRegular(entrada: EntradaSimulador): ResultadoSimulador {
  const { anexo: anexoDef, faixas, receitaAnual, custoAdicionalRegular, perfilClientes } = entrada

  const resultado: ResultadoSimulador = {
    ok: false,
    anexo: anexoDef?.anexo ?? '',
    rotuloAnexo: anexoDef?.rotulo ?? '',
    dasSimples: {
      dasAnual: 0,
      dasParteCbsIbs: 0,
      dasReduzidoAnual: 0,
      cbsIbsPorFora: 0,
      cargaTotal: 0,
      memoria: [],
    },
    regular: {
      dasAnual: 0,
      dasParteCbsIbs: 0,
      dasReduzidoAnual: 0,
      cbsIbsPorFora: 0,
      cargaTotal: 0,
      memoria: [],
    },
    economiaSimples: 0,
    creditoClienteSimples: 0,
    creditoClienteRegular: 0,
    descontoParaEmpatar: 0,
    memoriaB2b: [],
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

  if (receitaAnual <= 0) {
    resultado.erro = 'Informe uma receita anual maior que zero para simular.'
    return resultado
  }

  const LIMITE = 4_800_000
  if (receitaAnual > LIMITE) {
    resultado.erro = `Receita anual acima do teto do Simples Nacional (${fmtBrl(LIMITE)}) — a empresa não poderia optar pelo regime.`
    return resultado
  }

  const ctx = localizarContexto(anexoDef, faixas, receitaAnual)
  if (!ctx) {
    resultado.erro = 'Nenhuma faixa do anexo cobre a receita anual informada.'
    return resultado
  }

  // Fator R (anexos III/V): registra na memória e informa o anexo sugerido.
  let folha12 = entrada.folha12 ?? 0
  if (anexoDef.fator_r) {
    const { anexo: sugerido, fatorR } = inferirAnexoPorFatorR(folha12, receitaAnual / 12)
    resultado.fatorR = Math.round(fatorR * 100) / 100
    resultado.anexoSugerido = sugerido
    resultado.dasSimples.memoria.push({
      ordem: 1,
      etapa: '0. Verificação do Fator R',
      descricao: `Fator R = folha 12m (${fmtBrl(folha12)}) ÷ RBT12 (${fmtBrl(receitaAnual / 12)}) = ${resultado.fatorR.toLocaleString('pt-BR')}% → anexo do grupo serviços sugerido: ${sugerido}.`,
      valor: fmtPct(resultado.fatorR),
      formula: 'Fator R = (folha de pagamento 12m ÷ RBT12) × 100',
      fonteLegal: 'LC 123/2006, art. 18, § 5º-B: Fator R; ≥ 28% → Anexo III, < 28% → Anexo V',
      marca: folha12 > 0 ? 'CONFIRMADO' : 'VALIDAR',
      observacao:
        folha12 > 0
          ? 'Confira o anexo no seletor da calculadora acima se necessário.'
          : 'Folha não informada: informe-a no campo acima para a verificação completa.',
    })
    // Renumerar as linhas seguintes do lado Simples (a linha 0 entrou antes).
    resultado.dasSimples.memoria.forEach((l, i) => {
      l.ordem = i + 1
    })
    folha12 = 0
  }

  const dasSimples = calcularLadoSimples(anexoDef, ctx, receitaAnual)
  // Preserva eventuais passos do Fator R registrados antes.
  if (resultado.dasSimples.memoria.length > 0) {
    dasSimples.memoria = [...resultado.dasSimples.memoria, ...dasSimples.memoria]
    dasSimples.memoria.forEach((l, i) => {
      l.ordem = i + 1
    })
  }
  resultado.dasSimples = dasSimples

  resultado.regular = calcularLadoRegular(receitaAnual, custoAdicionalRegular)
  resultado.economiaSimples =
    Math.round((resultado.regular.cargaTotal - resultado.dasSimples.cargaTotal) * 100) / 100

  const b2b = registrarPassosB2b(
    ctx,
    dasSimples.dasAnual,
    receitaAnual,
    perfilClientes,
    dasSimples.memoria,
  )
  resultado.creditoClienteSimples = b2b.creditoClienteSimples
  resultado.creditoClienteRegular = b2b.creditoClienteRegular
  resultado.descontoParaEmpatar = b2b.descontoParaEmpatar

  // A memória B2B é a última parte da memória do lado Simples (passos 8–10).
  resultado.memoriaB2b = dasSimples.memoria.filter((l) => l.ordem >= 8)

  resultado.ok = true
  return resultado
}
