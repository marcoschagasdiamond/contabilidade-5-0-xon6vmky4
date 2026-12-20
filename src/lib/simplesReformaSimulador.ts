/**
 * Motor do Simulador "Simples × Regime Regular" — Simples na Reforma 2027.
 *
 * Compara o custo ANUAL do Simples Nacional contra o regime regular (Lucro
 * Presumido / Lucro Real) para o mesmo faturamento, modelando as regras
 * centrais da decisão de 2027:
 *  - DAS reduzido das parcelas de CBS/IBS (art. 22-A da Res. CGSN 140/2018,
 *    redação Res. CGSN 196/2026): o DAS sai SEM a fatia de CBS+IBS, que passa
 *    a ser recolhida por fora — mesmo valor, carga total inalterada (igual ao
 *    DAS cheio); o que muda é somente o crédito do cliente;
 *  - Crédito limitado do cliente B2B (art. 58, §§ 4º e 7º, redação Res. CGSN
 *    196/2026; LC 123/2006, art. 23, § 1º-A): no DAS cheio, o cliente PJ só
 *    credita a fatia de CBS+IBS efetivamente cobrada no DAS; no regime
 *    regular credita o valor integral da nota à alíquota de referência
 *    (CBS 10,4% + IBS 0,1% = 10,5% — estimativa VALIDAR enquanto o Senado
 *    não fixa as definitivas, LC 214/2025, art. 349).
 *
 * CONTRATO CONSUMIDO PELA UI (SimuladorSimplesRegular.tsx) e travado pelos
 * testes de regressão (src/test/simplesReformaMotores.test.ts). A MEMÓRIA DE
 * CÁLCULO é gravada DURANTE o cálculo — nunca recalculada para exibição.
 *
 * AVISO: simulação de APOIO À DECISÃO — estimativa de carga federal; não
 * considera ICMS-ST, monofásicos, reduções específicas nem mudança de preço.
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
  lc123Teto: 'LC 123/2006, art. 3º: limite de RBT12 de R$ 4.800.000,00',
  cgsn196: 'Resolução CGSN 196/2026 — tabelas e janelas de opção do Simples na Reforma 2027–2028',
  partilha: 'LC 214/2025, art. 36: partilha do DAS 2027–2028 (CBS 15,33% e IBS 0,17% no DAS)',
  art22a:
    'Res. CGSN 140/2018, art. 22-A (redação Res. CGSN 196/2026): opção pelo regime regular de CBS e IBS no Simples — irretratável no semestre',
  art47_9: 'LC 214/2025, art. 47, § 9º, I: crédito do adquirente que compra de optante do Simples',
  art58:
    'LC 214/2025, art. 47, § 9º, I; Res. CGSN 140/2018, art. 58, §§ 4º e 7º (redação Res. CGSN 196/2026): crédito do cliente limitado ao CBS+IBS efetivamente cobrado no DAS',
  referencia:
    'CBS de referência 2027: Resolução SF nº 61/2026 (10,4%); IBS de referência 2027–2028: ADCT, art. 127 (0,1%) — alíquotas definitivas ainda serão fixadas pelo Senado (LC 214/2025, art. 349)',
  presuncaoRegular: 'Leis 9.249/1995 e 9.718/1998 (presunções e alíquotas do Lucro Presumido)',
  lucroReal: 'Lei 12.973/2014 (Lucro Real: IRPJ 15% + adicional, CSLL 9%, PIS/COFINS 9,25%)',
  fatorR: 'LC 123/2006, art. 18, § 5º-B: Fator R; ≥ 28% → Anexo III, < 28% → Anexo V',
}

/** Partilha CBS+IBS dentro do DAS (fallback = partilha-padrão 2027–2028). */
const PCT_PARTILHA_PADRAO = 15.5
/** Alíquota de referência CBS+IBS do regime regular / art. 22-A (padrão). */
export const ALIQUOTA_REFERENCIA_PADRAO = 10.5

/**
 * Aviso obrigatório no topo do comparativo — texto pedido pelo usuário.
 */
export const AVISO_APOIO_DECISAO =
  'SIMULAÇÃO DE APOIO À DECISÃO, NÃO É RECOMENDAÇÃO. Estimativa de carga federal (sem ICMS-ST, monofásicos, reduções específicas por produto nem mudança de preço); as alíquotas de referência de CBS/IBS ainda serão fixadas pelo Senado (LC 214/2025, art. 349).'

/** Lado regular de comparação: estimativa de IRPJ/CSLL/PIS-COFINS. */
export type CustoAdicionalRegular = 'lucro_presumido' | 'lucro_real'

/** Perfil de clientes que define o peso do crédito B2B no comparativo. */
export type PerfilClientes = 'b2b' | 'misto' | 'b2c'

/** Peso do crédito B2B por perfil (B2B 100%, misto 50%, B2C 0%). */
const PESO_B2B: Record<PerfilClientes, number> = { b2b: 1, misto: 0.5, b2c: 0 }

export interface EntradaSimulador {
  anexo: TabelaAnexo | undefined
  faixas: TabelaFaixa[]
  /** Receita bruta ANUAL projetada para 2027 (R$) — base de todo o comparativo. */
  receitaAnual: number
  /** Regime regular de comparação (estimativa de IRPJ/CSLL/PIS-COFINS). */
  custoAdicionalRegular: CustoAdicionalRegular
  /** Perfil dos clientes: define o peso do crédito B2B. Padrão 'b2b'. */
  perfilClientes: PerfilClientes
  /** Folha de pagamento dos últimos 12 meses (Fator R, anexos III/V). */
  folha12?: number
}

/** Lado do comparativo com carga anual e memória de cálculo própria. */
export interface ResultadoLado {
  cargaTotal: number
  memoria: LinhaMemoriaSimulador[]
}

/** Lado Simples: DAS cheio vs DAS reduzido do art. 22-A + CBS/IBS por fora. */
export interface LadoSimples extends ResultadoLado {
  dasAnual: number
  dasParteCbsIbs: number
  dasReduzidoAnual: number
  cbsIbsPorFora: number
}

export interface ResultadoSimulador {
  ok: boolean
  erro?: string
  anexo: string
  rotuloAnexo: string
  fatorR?: number
  anexoSugerido?: string
  dasSimples: LadoSimples
  regular: ResultadoLado
  /** Carga regular − carga Simples, em R$/ano (positivo = Simples sai melhor). */
  economiaSimples: number
  /** Crédito anual do cliente B2B comprando do Simples (limitado, art. 58). */
  creditoClienteSimples: number
  /** Crédito anual do cliente B2B comprando do regime regular (integral). */
  creditoClienteRegular: number
  /** % de desconto de preço para o Simples empatar o crédito do concorrente. */
  descontoParaEmpatar: number
  /** Passos 8–10 do lado Simples (memória do crédito B2B), exposta na UI. */
  memoriaB2b: LinhaMemoriaSimulador[]
}

/** Registra uma linha da memória com numeração sequencial. */
function registrar(
  memoria: LinhaMemoriaSimulador[],
  linha: Omit<LinhaMemoriaSimulador, 'ordem'>,
): void {
  memoria.push({ ...linha, ordem: memoria.length + 1 })
}

interface ContextoAnexo {
  faixa: TabelaFaixa
  numeroFaixa: number
  aliquotaEfetivaPct: number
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
  const efetiva = Math.max(
    0,
    ((rbt12 * (faixa.aliquota_nominal / 100) - (faixa.parcela_a_deduzir ?? 0)) / rbt12) * 100,
  )
  return { faixa, numeroFaixa, aliquotaEfetivaPct: Math.round(efetiva * 100) / 100 }
}

/** Partilha CBS+IBS da faixa, em % (fallback 15,5% quando a faixa não traz). */
function partilhaCbsIbsPct(faixa: TabelaFaixa): number {
  const cbs = faixa.pct_cbs ?? 15.33
  const ibs = faixa.pct_ibs ?? 0.17
  return cbs + ibs
}

/** Ponto de entrada do simulador (chamado por /simples-reforma e pela Calculadora). */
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
    regular: { cargaTotal: 0, memoria: [] },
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
    resultado.erro = 'Informe a receita anual maior que zero para simular.'
    return resultado
  }

  const LIMITE = 4_800_000
  if (receitaAnual > LIMITE) {
    resultado.erro = `Receita anual acima do teto do Simples Nacional (${fmtBrl(LIMITE)}) — a empresa não poderia optar pelo regime.`
    return resultado
  }

  const rbt12 = receitaAnual / 12
  const ctx = localizarContexto(anexoDef, faixas, rbt12)
  if (!ctx) {
    resultado.erro = 'Nenhuma faixa do anexo cobre a receita informada.'
    return resultado
  }

  const pesoB2b = PESO_B2B[perfilClientes ?? 'b2b']
  const memoriaSimples: LinhaMemoriaSimulador[] = []

  // ---------------------------------------------------------------------------
  // Fator R (anexos III/V): registra como passo 0 e informa o anexo sugerido.
  // ---------------------------------------------------------------------------
  const folha12 = entrada.folha12 ?? 0
  if (anexoDef.fator_r) {
    const { anexo: sugerido, fatorR } = inferirAnexoPorFatorR(folha12, rbt12)
    resultado.fatorR = Math.round(fatorR * 100) / 100
    resultado.anexoSugerido = sugerido
    registrar(memoriaSimples, {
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
  }

  // ---------------------------------------------------------------------------
  // LADO SIMPLES — DAS anual, DAS reduzido (art. 22-A) e crédito B2B limitado
  // ---------------------------------------------------------------------------
  registrar(memoriaSimples, {
    etapa: '1. Faixa do anexo pela RBT12',
    descricao: `RBT12 de ${fmtBrl(rbt12)} (receita anual ÷ 12) cai na ${ctx.numeroFaixa}ª faixa do ${anexoDef.rotulo}.`,
    valor: `${ctx.numeroFaixa}ª faixa`,
    fonteLegal: FONTES.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  registrar(memoriaSimples, {
    etapa: '2. Alíquota efetiva',
    descricao: 'Alíquota efetiva da faixa localizada — a mesma fórmula da calculadora DAS acima.',
    valor: fmtPct(ctx.aliquotaEfetivaPct),
    formula: '(RBT12 × alíq. nominal − parcela a deduzir) ÷ RBT12',
    fonteLegal: FONTES.lc123Formula,
    marca: 'CONFIRMADO',
  })

  const dasAnual = receitaAnual * (ctx.aliquotaEfetivaPct / 100)
  const dasAnualArred = Math.round(dasAnual * 100) / 100

  registrar(memoriaSimples, {
    etapa: '3. DAS anual',
    descricao:
      'Receita anual do ano-calendário × alíquota efetiva — projeção do DAS pago em 12 meses (CBS/IBS por dentro).',
    valor: fmtBrl(dasAnualArred),
    formula: `${fmtBrl(receitaAnual)} × ${fmtPct(ctx.aliquotaEfetivaPct)} = ${fmtBrl(dasAnualArred)}`,
    fonteLegal: FONTES.lc123Anexos,
    marca: 'CONFIRMADO',
  })

  const partilhaPct = partilhaCbsIbsPct(ctx.faixa)
  const dasParteCbsIbs = Math.round(dasAnualArred * (partilhaPct / 100) * 100) / 100
  const dasReduzidoAnual = Math.round((dasAnualArred - dasParteCbsIbs) * 100) / 100

  registrar(memoriaSimples, {
    etapa: '4. Fatia de CBS + IBS dentro do DAS',
    descricao: `Fração do DAS anual que corresponde a CBS e IBS (partilha da ${ctx.numeroFaixa}ª faixa do anexo; fallback 15,5% quando a faixa não traz %).`,
    valor: fmtBrl(dasParteCbsIbs),
    formula: `${fmtBrl(dasAnualArred)} × ${fmtPct(partilhaPct)} = ${fmtBrl(dasParteCbsIbs)}`,
    fonteLegal: FONTES.partilha,
    marca: 'CONFIRMADO',
  })

  registrar(memoriaSimples, {
    etapa: '5. DAS reduzido (art. 22-A)',
    descricao:
      'Optando pelo regime regular de CBS e IBS, o DAS sai SEM as parcelas desses dois tributos (art. 22-A) — irretratável no semestre.',
    valor: fmtBrl(dasReduzidoAnual),
    formula: `${fmtBrl(dasAnualArred)} (DAS anual) − ${fmtBrl(dasParteCbsIbs)} (fatia CBS+IBS) = ${fmtBrl(dasReduzidoAnual)}`,
    fonteLegal: FONTES.art22a,
    marca: 'CONFIRMADO',
  })

  // A fatia retirada do DAS é recolhida POR FORA no mesmo valor (partilha da
  // faixa) — a opção do art. 22-A é neutra em custo para a empresa: muda só o
  // crédito do cliente.
  const cbsIbsPorFora = dasParteCbsIbs

  registrar(memoriaSimples, {
    etapa: '6. CBS + IBS por fora',
    descricao: `A fatia de CBS+IBS retirada do DAS (art. 22-A) é recolhida por fora no mesmo valor, apurada sobre a receita anual pela partilha da faixa (${fmtPct(partilhaPct)}).`,
    valor: fmtBrl(cbsIbsPorFora),
    formula: `${fmtBrl(receitaAnual)} × ${fmtPct(partilhaPct)} = ${fmtBrl(cbsIbsPorFora)}`,
    fonteLegal: FONTES.art22a,
    marca: 'VALIDAR',
    observacao:
      'A partilha efetiva depende das alíquotas de referência da UF/município (IBS estadual + municipal) e ainda será fixada pelo Senado (LC 214/2025, art. 349).',
  })

  // A carga total do art. 22-A (DAS reduzido + CBS/IBS por fora) empata com o
  // DAS cheio — a opção muda somente o crédito do cliente B2B.
  const cargaSimples = Math.round((dasReduzidoAnual + cbsIbsPorFora) * 100) / 100

  registrar(memoriaSimples, {
    etapa: '7. Carga total (DAS reduzido + CBS/IBS por fora)',
    descricao:
      'Carga total estimada do Simples com a opção do art. 22-A: DAS reduzido + a mesma fatia de CBS/IBS recolhida por fora — igual ao DAS cheio (a opção não altera o custo da empresa).',
    valor: fmtBrl(cargaSimples),
    formula: `${fmtBrl(dasReduzidoAnual)} + ${fmtBrl(cbsIbsPorFora)} = ${fmtBrl(cargaSimples)}`,
    fonteLegal: FONTES.art22a,
    marca: 'VALIDAR',
    observacao:
      'A carga real depende das alíquotas de referência da UF/município e dos créditos efetivos das compras — simulação de apoio à decisão.',
  })

  // Crédito B2B: no DAS cheio o cliente credita só a fatia cobrada no DAS,
  // proporcional à nota; no regular (ou art. 22-A) credita o valor cheio.
  const creditoSimples = dasParteCbsIbs * pesoB2b
  const creditoRegular = receitaAnual * (ALIQUOTA_REFERENCIA_PADRAO / 100) * pesoB2b

  registrar(memoriaSimples, {
    etapa: '8. Crédito limitado do cliente B2B (Simples, DAS cheio)',
    descricao:
      perfilClientes === 'b2c'
        ? 'Vendas 100% B2C: consumidor final não aproveita crédito de CBS/IBS — o comparativo de crédito não se aplica.'
        : `Nas vendas B2B (${perfilClientes === 'b2b' ? '100%' : '50% — perfil misto'} do faturamento), o cliente PJ credita apenas o montante de CBS+IBS efetivamente cobrado no DAS, proporcional à nota — NÃO o crédito cheio do regime regular (art. 58, §§ 4º e 7º).`,
    valor: perfilClientes === 'b2c' ? 'Não se aplica' : fmtBrl(creditoSimples),
    formula:
      perfilClientes === 'b2c'
        ? undefined
        : `fatia CBS+IBS do DAS (${fmtBrl(dasParteCbsIbs)}) × ${fmtPct(pesoB2b * 100)} B2B = ${fmtBrl(creditoSimples)}`,
    fonteLegal: FONTES.art58,
    marca: 'CONFIRMADO',
    observacao:
      perfilClientes === 'b2c'
        ? undefined
        : 'Equivalente a aplicar na nota B2B a alíquota efetiva × partilha do anexo — bem abaixo da alíquota de referência.',
  })

  registrar(memoriaSimples, {
    etapa: '9. Crédito do cliente B2B no regime regular (integral)',
    descricao:
      perfilClientes === 'b2c'
        ? 'Vendas 100% B2C: consumidor final não aproveita crédito de CBS/IBS — o comparativo de crédito não se aplica.'
        : `Cliente PJ do regime regular credita o valor CHEIO de CBS+IBS da nota, à alíquota de referência (${fmtPct(ALIQUOTA_REFERENCIA_PADRAO)}) — é por isso que cliente empresa prefere fornecedor do regime regular (LC 214/2025, art. 47, § 9º, I).`,
    valor: perfilClientes === 'b2c' ? 'Não se aplica' : fmtBrl(creditoRegular),
    formula:
      perfilClientes === 'b2c'
        ? undefined
        : `${fmtBrl(receitaAnual)} × ${fmtPct(ALIQUOTA_REFERENCIA_PADRAO)} × ${fmtPct(pesoB2b * 100)} B2B = ${fmtBrl(creditoRegular)}`,
    fonteLegal: FONTES.art47_9,
    marca: 'VALIDAR',
    observacao:
      perfilClientes === 'b2c'
        ? undefined
        : 'Estimativa: alíquotas de referência ainda serão fixadas pelo Senado (LC 214/2025, art. 349).',
  })

  // Desconto de preço para o Simples empatar o crédito do concorrente:
  // (crédito que o cliente perde) ÷ receita anual — quanto o Simples precisa
  // baixar de preço (em % da receita) para o cliente PJ ficar indiferente.
  const descontoParaEmpatar =
    pesoB2b > 0 && receitaAnual > 0
      ? Math.round(((creditoRegular - creditoSimples) / receitaAnual) * 100 * 100) / 100
      : 0

  registrar(memoriaSimples, {
    etapa: '10. Descasamento de crédito (atrito competitivo)',
    descricao:
      pesoB2b === 0
        ? 'Perfil B2C: sem crédito de cliente a preservar, o descasamento não se aplica.'
        : `Diferença entre o crédito que o cliente tem no regime regular e o que tem no Simples, como % da receita anual — o desconto de preço que o optante do Simples precisaria dar para empatar a oferta.`,
    valor: pesoB2b === 0 ? 'Não se aplica' : fmtPct(descontoParaEmpatar),
    formula:
      pesoB2b === 0
        ? undefined
        : `(${fmtBrl(creditoRegular)} − ${fmtBrl(creditoSimples)}) ÷ ${fmtBrl(receitaAnual)} = ${fmtPct(descontoParaEmpatar)}`,
    fonteLegal: FONTES.art58,
    marca: 'VALIDAR',
    observacao:
      pesoB2b === 0
        ? undefined
        : 'Se a diferença for maior que a margem, o cliente PJ pode preferir o concorrente do regime regular mesmo com preço igual.',
  })

  resultado.dasSimples = {
    dasAnual: dasAnualArred,
    dasParteCbsIbs,
    dasReduzidoAnual,
    cbsIbsPorFora,
    cargaTotal: cargaSimples,
    memoria: memoriaSimples,
  }

  // ---------------------------------------------------------------------------
  // LADO REGULAR — estimativa de IRPJ + CSLL + PIS/COFINS para a mesma receita
  // ---------------------------------------------------------------------------

  const memoriaRegular: LinhaMemoriaSimulador[] = []

  // 34% sobre a presunção = IRPJ 15% + adicional 10% + CSLL 9%.
  if (custoAdicionalRegular === 'lucro_real') {
    const baseIr = receitaAnual * 0.08
    const irpjCsll = baseIr * 0.34
    const pisCofins = receitaAnual * 0.0925
    const cargaReal = Math.round((irpjCsll + pisCofins) * 100) / 100

    registrar(memoriaRegular, {
      etapa: '1. Estimativa IRPJ + CSLL (Lucro Real — presunção 8%)',
      descricao:
        'Presunção simplificada de 8% de lucro (vendas/mercado interno): IRPJ 15% + adicional 10% + CSLL 9% sobre a base — estimativa de apoio à decisão, o lucro real apurado pode diferir.',
      valor: fmtBrl(Math.round(irpjCsll * 100) / 100),
      formula: `${fmtBrl(receitaAnual)} × 8% = ${fmtBrl(Math.round(baseIr * 100) / 100)} → IRPJ 15% + adicional 10% + CSLL 9% (34%)`,
      fonteLegal: FONTES.lucroReal,
      marca: 'VALIDAR',
      observacao: 'Estimativa comparativa — o balanço apurado pode diferir.',
    })

    registrar(memoriaRegular, {
      etapa: '2. Estimativa PIS/COFINS (Lucro Real — 9,25%)',
      descricao:
        'PIS/COFINS no regime real à alíquota cheia de 9,25% sobre a receita, sem desconto de créditos por ora (estimativa conservadora de apoio à decisão).',
      valor: fmtBrl(Math.round(pisCofins * 100) / 100),
      formula: `${fmtBrl(receitaAnual)} × 9,25% = ${fmtBrl(Math.round(pisCofins * 100) / 100)}`,
      fonteLegal: FONTES.lucroReal,
      marca: 'SECUNDÁRIO',
      observacao:
        'Fonte secundária idônea para a alíquota — conferir créditos reais no caso concreto.',
    })

    registrar(memoriaRegular, {
      etapa: '3. Carga total anual (Lucro Real)',
      descricao:
        'Soma das estimativas acima. ISS/ICMS não incluído (mantém-se igual nos dois lados).',
      valor: fmtBrl(cargaReal),
      formula: `${fmtBrl(Math.round(irpjCsll * 100) / 100)} + ${fmtBrl(Math.round(pisCofins * 100) / 100)} = ${fmtBrl(cargaReal)}`,
      fonteLegal: FONTES.lucroReal,
      marca: 'VALIDAR',
    })

    resultado.regular = { cargaTotal: cargaReal, memoria: memoriaRegular }
  } else {
    // Lucro Presumido: presunção de 12% (estimativa de comércio/vendas),
    // IRPJ 15% + adicional 10% + CSLL 9% = 34%; PIS/COFINS 3,65%.
    const baseIr = receitaAnual * 0.12
    const irpjCsll = baseIr * 0.34
    const pisCofins = receitaAnual * 0.0365
    const cargaPresumido = Math.round((irpjCsll + pisCofins) * 100) / 100

    registrar(memoriaRegular, {
      etapa: '1. Estimativa IRPJ + CSLL (Lucro Presumido — presunção 12%)',
      descricao:
        'Presunção simplificada de 12% de lucro: IRPJ 15% + adicional 10% + CSLL 9% sobre a base — estimativa de apoio à decisão (margem real pode diferir).',
      valor: fmtBrl(Math.round(irpjCsll * 100) / 100),
      formula: `${fmtBrl(receitaAnual)} × 12% = ${fmtBrl(Math.round(baseIr * 100) / 100)} → IRPJ 15% + adicional 10% + CSLL 9% (34%)`,
      fonteLegal: FONTES.presuncaoRegular,
      marca: 'VALIDAR',
      observacao: 'Fonte secundária idônea para presunções e alíquotas — conferir o caso concreto.',
    })

    registrar(memoriaRegular, {
      etapa: '2. Estimativa PIS/COFINS (Lucro Presumido — 3,65%)',
      descricao: 'PIS/COFINS no regime presumido à alíquota de 3,65% sobre a receita (cumulativo).',
      valor: fmtBrl(Math.round(pisCofins * 100) / 100),
      formula: `${fmtBrl(receitaAnual)} × 3,65% = ${fmtBrl(Math.round(pisCofins * 100) / 100)}`,
      fonteLegal: FONTES.presuncaoRegular,
      marca: 'SECUNDÁRIO',
      observacao: 'Fonte secundária idônea para a alíquota — conferir o caso concreto.',
    })

    registrar(memoriaRegular, {
      etapa: '3. Carga total anual (Lucro Presumido)',
      descricao:
        'Soma das estimativas acima. ISS/ICMS não incluído (mantém-se igual nos dois lados).',
      valor: fmtBrl(cargaPresumido),
      formula: `${fmtBrl(Math.round(irpjCsll * 100) / 100)} + ${fmtBrl(Math.round(pisCofins * 100) / 100)} = ${fmtBrl(cargaPresumido)}`,
      fonteLegal: FONTES.presuncaoRegular,
      marca: 'VALIDAR',
    })

    resultado.regular = { cargaTotal: cargaPresumido, memoria: memoriaRegular }
  }

  // ---------------------------------------------------------------------------
  // SÍNTESE — economia e memória B2B (passos 8–10) exposta na UI
  // ---------------------------------------------------------------------------
  resultado.economiaSimples = Math.round((resultado.regular.cargaTotal - cargaSimples) * 100) / 100
  resultado.creditoClienteSimples = Math.round(creditoSimples * 100) / 100
  resultado.creditoClienteRegular = Math.round(creditoRegular * 100) / 100
  resultado.descontoParaEmpatar = descontoParaEmpatar
  // Passos 8–10 expostos na UI com a ordem da ETAPA (não do array completo,
  // que desloca quando o passo 0 do Fator R está presente).
  resultado.memoriaB2b = memoriaSimples
    .filter((l) => /^[89]\.|^10\./.test(l.etapa))
    .map((l) => ({ ...l, ordem: Number(l.etapa.split('.')[0]) }))
  resultado.ok = true
  return resultado
}
