/**
 * Motor de cálculo do DAS 2027 — Simples na Reforma Tributária (LC 214/2025,
 * art. 36; Res. CGSN 196/2026). Consumido pela página /simples-reforma.
 *
 * Princípios:
 *  - As tabelas vêm do BANCO (coleções simples_reforma_anexos / faixas,
 *    migração 0116) — este arquivo não embute valores de alíquota; traz só a
 *    partilha-padrão como fallback quando o registro da faixa não tem %.
 *  - A MEMÓRIA DE CÁLCULO é gravada DURANTE o cálculo (cada passo empurra uma
 *    linha com o valor calculado na hora) — nunca recalculada para exibição.
 *  - Cada linha da memória traz fonte legal e marca CONFIRMADO/VALIDAR,
 *    no padrão de transparência do Radar/Legislação.
 */

export type MarcaVerificacao = 'CONFIRMADO' | 'VALIDAR'

export interface LinhaMemoria {
  ordem: number
  etapa: string
  descricao: string
  valor?: string
  formula?: string
  fonteLegal: string
  marca: MarcaVerificacao
  observacao?: string
}

export interface TabelaAnexo {
  id: string
  anexo: string
  rotulo: string
  descricao?: string
  atividade_exemplo?: string
  vigencia?: string
  fator_r?: boolean
  teto_iss_5_faixa?: boolean
  mei?: boolean
  das_fixo?: number
  cbs_fixa?: number
  ibs_fixa?: number
}

export interface TabelaFaixa {
  id: string
  anexo: string
  faixa?: number
  rbt12_inicial?: number
  rbt12_final?: number
  aliquota_nominal: number
  parcela_a_deduzir?: number
  pct_cbs?: number
  pct_ibs?: number
  pct_iss?: number
  pct_icms?: number
  pct_ipi?: number
  pct_irpj?: number
  pct_csll?: number
  pct_cofins?: number
  pct_pis_pasep?: number
  pct_cpp?: number
  pct_iss_fixado?: number
  obs?: string
}

export interface EntradaCalculo {
  anexo: string
  /** RBT12 em reais (receita bruta dos últimos 12 meses). */
  rbt12: number
  /** Receita bruta do mês em reais. */
  receitaMes: number
  /** Folha de pagamento dos últimos 12 meses (para Fator R dos anexos III/V). */
  folha12?: number
}

export interface ParteTributo {
  tributo: string
  sigla: string
  percentual: number
  valor: number
  observacao?: string
}

export interface ResultadoSimplesReforma {
  ok: boolean
  erro?: string
  anexo: string
  rotuloAnexo: string
  rbt12: number
  receitaMes: number
  /** Fator R em % (anexos III/V); undefined quando o anexo não usa. */
  fatorR?: number
  /** Anexo sugerido pela regra do Fator R, quando o anexo escolhido é "III ou V". */
  anexoSugerido?: string
  faixa?: TabelaFaixa
  numeroFaixa?: number
  aliquotaNominal?: number
  parcelaADeduzir?: number
  /** % — (RBT12 × alíq. nominal − PD) / RBT12 × 100. */
  aliquotaEfetiva?: number
  valorDas?: number
  dasFixo?: number
  partes: ParteTributo[]
  somaPartesPercentual?: number
  tetoIssAplicado?: boolean
  memoria: LinhaMemoria[]
}

const FONTES = {
  lc123Anexo: 'LC 123/2006, art. 18, §§ 1º a 5º (tabelas dos Anexos I a V)',
  lc123Formula: 'LC 123/2006, art. 18, § 1º: alíquota efetiva = (RBT12 × ALÍQ − PD) ÷ RBT12',
  lc123ReceitaMes: 'LC 123/2006, art. 18, § 1º: DAS do mês = receita do mês × alíquota efetiva',
  lc214Partilha:
    'LC 214/2025, art. 36: partilha do DAS 2027–2028 (CBS 15,33% e IBS 0,17% dentro do DAS)',
  lc123FatorR:
    'LC 123/2006, art. 18, § 5º-B: Fator R = folha 12m ÷ RBT12; ≥ 28% → Anexo III, < 28% → Anexo V',
  lc123TetoIss:
    'LC 123/2006, art. 18, § 6º-I (redação LC 214/2025): ISS das 5ª faixas dos Anexos III e IV limitado a 5%',
  cgsn196: 'Resolução CGSN 196/2026 — tabelas e janelas de opção do Simples na Reforma 2027–2028',
  lc123Mei: 'LC 123/2006, art. 18-A e Res. CGSN 196/2026: DAS-MEI fixo 2027 com CBS + IBS',
  lc123Teto: 'LC 123/2006, art. 3º: limite de RBT12 de R$ 4.800.000,00',
}

export const TRIBUTOS_EXTINTOS_LABEL =
  'IRPJ, CSLL, COFINS, PIS/Pasep, CPP, ISS, ICMS e IPI (tributos extintos/absorvidos pela Reforma)'

/** Partilha-padrão da planilha 2027–2028 quando o registro não traz %. */
const PARTILHA_PADRAO: Partial<TabelaFaixa> = {
  pct_cbs: 15.33,
  pct_ibs: 0.17,
}

const fmtBrl = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtPct = (v: number) =>
  `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

function localizarFaixa(faixas: TabelaFaixa[], rbt12: number): TabelaFaixa | undefined {
  return faixas.find((f) => rbt12 > (f.rbt12_inicial ?? -1) && rbt12 <= (f.rbt12_final ?? Infinity))
}

/** Regra do Fator R: folha12/RBT12 ≥ 28% → III, senão V (art. 18, § 5º-B). */
export function inferirAnexoPorFatorR(
  folha12: number,
  rbt12: number,
): {
  anexo: 'III' | 'V'
  fatorR: number
} {
  const fatorR = rbt12 > 0 ? (folha12 / rbt12) * 100 : 0
  return { anexo: fatorR >= 28 ? 'III' : 'V', fatorR }
}

export function calcularSimplesReforma(
  entrada: EntradaCalculo,
  anexoDef: TabelaAnexo | undefined,
  faixas: TabelaFaixa[],
): ResultadoSimplesReforma {
  const { anexo, rbt12, receitaMes } = entrada
  const memoria: LinhaMemoria[] = []
  let ordem = 0
  const registrar = (linha: Omit<LinhaMemoria, 'ordem'>) => {
    memoria.push({ ...linha, ordem: ++ordem })
  }

  const base: ResultadoSimplesReforma = {
    ok: false,
    anexo,
    rotuloAnexo: anexoDef?.rotulo ?? anexo,
    rbt12,
    receitaMes,
    partes: [],
    memoria,
  }

  if (!anexoDef) {
    registrar({
      etapa: 'Anexo não encontrado',
      descricao: `O anexo "${anexo}" não está nas tabelas cadastradas (edição no painel).`,
      fonteLegal: FONTES.cgsn196,
      marca: 'VALIDAR',
    })
    return { ...base, erro: 'Anexo não encontrado nas tabelas.' }
  }

  if (anexoDef.mei) {
    return calcularMei(anexoDef, receitaMes, memoria)
  }

  if (rbt12 <= 0 || receitaMes <= 0) {
    registrar({
      etapa: 'Entradas insuficientes',
      descricao: 'Informe RBT12 e receita do mês maiores que zero para calcular o DAS.',
      fonteLegal: FONTES.lc123ReceitaMes,
      marca: 'VALIDAR',
    })
    return { ...base, erro: 'Informe RBT12 e receita do mês maiores que zero.' }
  }

  // ----- Fator R (anexos III e V) — verificação registrada na memória
  let faixasAtivas = faixas
  let anexoSugerido: string | undefined
  if (anexoDef.fator_r) {
    const folha12 = entrada.folha12 ?? 0
    const { anexo: sugerido, fatorR } = inferirAnexoPorFatorR(folha12, rbt12)
    base.fatorR = Math.round(fatorR * 100) / 100
    registrar({
      etapa: 'Verificação do Fator R',
      descricao: `Fator R = folha 12m (${fmtBrl(folha12)}) ÷ RBT12 (${fmtBrl(rbt12)}) = ${base.fatorR.toLocaleString('pt-BR')}%.`,
      valor: fmtPct(base.fatorR),
      formula: 'Fator R = (folha de pagamento 12m ÷ RBT12) × 100',
      fonteLegal: FONTES.lc123FatorR,
      marca: folha12 > 0 ? 'CONFIRMADO' : 'VALIDAR',
      observacao:
        folha12 > 0
          ? sugerido === 'III'
            ? '≥ 28% → anexo do grupo serviços é o III (CPP dentro do DAS).'
            : '< 28% → anexo do grupo serviços é o V (CPP fora do DAS).'
          : 'Folha não informada: verifique se este é o anexo correto do seu caso.',
    })
    anexoSugerido = sugerido
    base.anexoSugerido = sugerido
  }

  // ----- Passo 1: RBT12
  registrar({
    etapa: '1. RBT12',
    descricao: 'Receita bruta acumulada nos últimos 12 meses, usada para localizar a faixa.',
    valor: fmtBrl(rbt12),
    fonteLegal: FONTES.lc123Anexo,
    marca: 'CONFIRMADO',
  })

  // ----- Passo 2: teto do regime
  const LIMITE = 4_800_000
  if (rbt12 > LIMITE) {
    registrar({
      etapa: 'RBT12 acima do teto',
      descricao: `RBT12 de ${fmtBrl(rbt12)} excede o limite de R$ 4.800.000,00 — a empresa não pode recolher pelo Simples.`,
      fonteLegal: FONTES.lc123Teto,
      marca: 'CONFIRMADO',
    })
    return { ...base, erro: 'RBT12 acima do teto do Simples Nacional (R$ 4,8 milhões).' }
  }

  // ----- Passo 3: localizar a faixa
  const faixa = localizarFaixa(faixas, rbt12)
  if (!faixa) {
    registrar({
      etapa: 'Faixa não localizada',
      descricao:
        'Nenhuma faixa de RBT12 cadastrada cobre o valor informado — confira as tabelas no painel.',
      fonteLegal: FONTES.cgsn196,
      marca: 'VALIDAR',
    })
    return { ...base, erro: 'Nenhuma faixa encontrada para a RBT12 informada.' }
  }
  const numeroFaixa = faixa.faixa ?? faixas.indexOf(faixa) + 1
  base.faixa = faixa
  base.numeroFaixa = numeroFaixa
  registrar({
    etapa: '2. Faixa localizada',
    descricao: `A RBT12 de ${fmtBrl(rbt12)} cai na ${numeroFaixa}ª faixa (de ${fmtBrl(faixa.rbt12_inicial ?? 0)} até ${fmtBrl(faixa.rbt12_final ?? 0)}).`,
    valor: `${numeroFaixa}ª faixa`,
    fonteLegal: FONTES.lc123Anexo,
    marca: 'CONFIRMADO',
  })

  // ----- Passo 4: alíquota nominal
  const alqNominal = faixa.aliquota_nominal
  base.aliquotaNominal = alqNominal
  registrar({
    etapa: '3. Alíquota nominal',
    descricao: `Alíquota nominal da ${numeroFaixa}ª faixa do ${anexoDef.rotulo}.`,
    valor: fmtPct(alqNominal),
    fonteLegal: FONTES.lc123Anexo,
    marca: 'CONFIRMADO',
  })

  // ----- Passo 5: parcela a deduzir
  const pd = faixa.parcela_a_deduzir ?? 0
  base.parcelaADeduzir = pd
  registrar({
    etapa: '4. Parcela a deduzir (PD)',
    descricao: `Parcela a deduzir da ${numeroFaixa}ª faixa, subtraída no numerador da fórmula.`,
    valor: fmtBrl(pd),
    fonteLegal: FONTES.lc123Anexo,
    marca: 'CONFIRMADO',
  })

  // ----- Passo 6: alíquota efetiva
  const efetiva = Math.max(0, ((rbt12 * (alqNominal / 100) - pd) / rbt12) * 100)
  base.aliquotaEfetiva = Math.round(efetiva * 100) / 100
  registrar({
    etapa: '5. Alíquota efetiva',
    descricao: 'Aplicação da fórmula legal com os valores dos passos 1, 3 e 4.',
    valor: fmtPct(base.aliquotaEfetiva),
    formula: `(${fmtBrl(rbt12)} × ${fmtPct(alqNominal)} − ${fmtBrl(pd)}) ÷ ${fmtBrl(rbt12)} = ${fmtPct(base.aliquotaEfetiva)}`,
    fonteLegal: FONTES.lc123Formula,
    marca: 'CONFIRMADO',
  })

  // ----- Passo 7: DAS do mês
  const das = receitaMes * (base.aliquotaEfetiva / 100)
  base.valorDas = Math.round(das * 100) / 100
  registrar({
    etapa: '6. DAS do mês',
    descricao: `Receita do mês (${fmtBrl(receitaMes)}) × alíquota efetiva.`,
    valor: fmtBrl(base.valorDas),
    formula: `${fmtBrl(receitaMes)} × ${fmtPct(base.aliquotaEfetiva)} = ${fmtBrl(base.valorDas)}`,
    fonteLegal: FONTES.lc123ReceitaMes,
    marca: 'CONFIRMADO',
  })

  // ----- Passo 8: partilha por tributo
  const pct = (v: number | undefined, padrao?: number) => v ?? (padrao as number | undefined) ?? 0
  const definicoes: Array<{ sigla: string; tributo: string; campo: keyof TabelaFaixa }> = [
    { sigla: 'CBS', tributo: 'Contribuição sobre Bens e Serviços (federal)', campo: 'pct_cbs' },
    {
      sigla: 'IBS',
      tributo: 'Imposto sobre Bens e Serviços (estadual/municipal)',
      campo: 'pct_ibs',
    },
    {
      sigla: 'IRPJ',
      tributo: 'Imposto de Renda PJ (extinto para optantes em 2027)',
      campo: 'pct_irpj',
    },
    {
      sigla: 'CSLL',
      tributo: 'Contribuição Social s/ Lucro Líquido (extinta em 2027)',
      campo: 'pct_csll',
    },
    { sigla: 'COFINS', tributo: 'COFINS (extinta em 2027)', campo: 'pct_cofins' },
    { sigla: 'PIS/Pasep', tributo: 'PIS/Pasep (extinto em 2027)', campo: 'pct_pis_pasep' },
    { sigla: 'CPP', tributo: 'INSS patronal (extinto do DAS em 2027)', campo: 'pct_cpp' },
    { sigla: 'ISS', tributo: 'ISS municipal (extinto em 2027)', campo: 'pct_iss_fixado' },
  ]
  let somaPartes = 0
  const partes: ParteTributo[] = []
  for (const d of definicoes) {
    let percentual = pct(faixa[d.campo] as number | undefined)
    if (d.sigla === 'CBS' && percentual === 0) percentual = PARTILHA_PADRAO.pct_cbs as number
    if (d.sigla === 'IBS' && percentual === 0) percentual = PARTILHA_PADRAO.pct_ibs as number
    if (percentual <= 0) continue
    const valor = Math.round(base.valorDas * (percentual / 100) * 100) / 100
    somaPartes += percentual
    partes.push({
      tributo: d.tributo,
      sigla: d.sigla,
      percentual,
      valor,
      observacao: faixa.obs || undefined,
    })
  }
  base.partes = partes
  base.somaPartesPercentual = Math.round(somaPartes * 100) / 100

  registrar({
    etapa: '7. Partilha por tributo',
    descricao: `Percentual de cada tributo dentro do DAS (planilha 2027–2028): a CBS fica com 15,33% e o IBS com 0,17%; o restante é dos tributos extintos (IRPJ, CSLL, COFINS, PIS/Pasep, CPP, ISS, ICMS/IPI conforme o anexo).`,
    valor: `${partes.map((p) => `${p.sigla} ${fmtBrl(p.valor)} (${fmtPct(p.percentual)})`).join(' · ')}`,
    fonteLegal: FONTES.lc214Partilha,
    marca: 'CONFIRMADO',
    observacao:
      base.somaPartesPercentual < 99.5
        ? `A soma das partes (${fmtPct(base.somaPartesPercentual)}) fica abaixo de 100% quando a faixa fixa o teto do ISS — o excedente de ISS sai da base de partilha do DAS (verificação a seguir).`
        : undefined,
  })

  // ----- Passo 9: teto de ISS nas 5ª faixas dos Anexos III/IV
  const tetoAplicado =
    Boolean(anexoDef.teto_iss_5_faixa) && numeroFaixa === 5 && (faixa.pct_iss_fixado ?? 0) > 0
  base.tetoIssAplicado = tetoAplicado
  registrar({
    etapa: '8. Verificação: teto de ISS de 5%',
    descricao:
      anexoDef.teto_iss_5_faixa && numeroFaixa === 5
        ? `A 5ª faixa do ${anexoDef.rotulo} tem o ISS limitado a 5%: a partilha desta faixa já reflete o teto (partes que somam ${fmtPct(base.somaPartesPercentual)}).`
        : anexoDef.teto_iss_5_faixa
          ? `A 5ª faixa do ${anexoDef.rotulo} teria o teto de 5% do ISS, mas a RBT12 informada cai na ${numeroFaixa}ª faixa — sem aplicação aqui.`
          : `O ${anexoDef.rotulo} não tem teto de ISS de 5% (só Anexos III e IV, 5ª faixa).`,
    valor: tetoAplicado ? `${fmtPct(faixa.pct_iss_fixado ?? 0)} de ISS` : 'Não se aplica',
    fonteLegal: FONTES.lc123TetoIss,
    marca: 'CONFIRMADO',
    observacao:
      'Regra vale para 2027–2028: a partir de 2029 o ISS sai inteiro do Simples e o DAS passa a conter apenas os tributos federais + IBS.',
  })

  base.ok = true
  return base
}

/** MEI: DAS fixo (planilha: R$ 7,00 = CBS R$ 0,994 + IBS R$ 0,006). */
function calcularMei(
  anexoDef: TabelaAnexo,
  receitaMes: number,
  memoria: LinhaMemoria[],
): ResultadoSimplesReforma {
  let ordem = 0
  const registrar = (linha: Omit<LinhaMemoria, 'ordem'>) => {
    memoria.push({ ...linha, ordem: ++ordem })
  }

  const dasFixo = anexoDef.das_fixo ?? 7
  const cbsFixa = anexoDef.cbs_fixa ?? 0.994
  const ibsFixa = anexoDef.ibs_fixa ?? 0.006

  registrar({
    etapa: '1. Enquadramento MEI',
    descricao:
      'Microempreendedor Individual optante do Simples: na Reforma 2027 o MEI não entra nas tabelas por faixa — recolhe DAS fixo mensal.',
    valor: 'MEI',
    fonteLegal: FONTES.lc123Mei,
    marca: 'CONFIRMADO',
  })

  registrar({
    etapa: '2. DAS-MEI fixo',
    descricao: `DAS fixo mensal de ${fmtBrl(dasFixo)} — independe da receita do mês (${fmtBrl(receitaMes)} informada).`,
    valor: fmtBrl(dasFixo),
    fonteLegal: FONTES.cgsn196,
    marca: 'CONFIRMADO',
  })

  const partes: ParteTributo[] = [
    {
      tributo: 'CBS (parte fixa da Reforma)',
      sigla: 'CBS',
      percentual: dasFixo > 0 ? (cbsFixa / dasFixo) * 100 : 0,
      valor: cbsFixa,
      observacao: 'Parcela fixa de R$ 0,994 do DAS-MEI 2027',
    },
    {
      tributo: 'IBS (parte fixa da Reforma)',
      sigla: 'IBS',
      percentual: dasFixo > 0 ? (ibsFixa / dasFixo) * 100 : 0,
      valor: ibsFixa,
      observacao: 'Parcela fixa de R$ 0,006 do DAS-MEI 2027',
    },
  ]

  registrar({
    etapa: '3. Partilha do DAS-MEI',
    descricao: `Do total de ${fmtBrl(dasFixo)}, ${fmtBrl(cbsFixa)} são CBS e ${fmtBrl(ibsFixa)} são IBS (a parcela restante mantém a contribuição previdenciária do MEI, fora da Reforma).`,
    valor: `${fmtBrl(cbsFixa)} CBS + ${fmtBrl(ibsFixa)} IBS`,
    fonteLegal: FONTES.lc214Partilha,
    marca: 'CONFIRMADO',
  })

  return {
    ok: true,
    anexo: anexoDef.anexo,
    rotuloAnexo: anexoDef.rotulo,
    rbt12: 0,
    receitaMes,
    dasFixo,
    valorDas: dasFixo,
    partes,
    somaPartesPercentual: dasFixo > 0 ? ((cbsFixa + ibsFixa) / dasFixo) * 100 : 0,
    memoria,
  }
}
