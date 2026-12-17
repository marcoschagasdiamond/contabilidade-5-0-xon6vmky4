/**
 * Dados de enquadramento por regime tributário para o card dinâmico de /dados-empresa.
 * Reaproveita conceitos já usados na Calculadora (anexos do Simples, presunções do Presumido)
 * e a lista curada de segmentos da tela (SEGMENTOS em DadosEmpresa).
 * Indicativo apenas: não altera fórmulas de cálculo.
 */

export interface FaixaAnexoSimples {
  codigo: string
  numero: string
  descricao: string
  aliquotaInicial: number
}

export const ANEXOS_SIMPLES_NACIONAL: FaixaAnexoSimples[] = [
  { codigo: 'anexo1', numero: 'I', descricao: 'Comércio', aliquotaInicial: 4 },
  { codigo: 'anexo2', numero: 'II', descricao: 'Indústria', aliquotaInicial: 4.5 },
  { codigo: 'anexo3', numero: 'III', descricao: 'Serviços (geral)', aliquotaInicial: 6 },
  { codigo: 'anexo4', numero: 'IV', descricao: 'Serviços com folha alta', aliquotaInicial: 4.5 },
  {
    codigo: 'anexo5',
    numero: 'V',
    descricao: 'Serviços intelectuais (fator R < 28%)',
    aliquotaInicial: 15.5,
  },
]

export interface SegmentoEnquadramento {
  /** Anexo provável do Simples Nacional */
  anexoSimples?: string
  /** Presunção de lucro do Lucro Presumido (%) */
  presuncaoPresumido?: number
  /** Atividade sujeita ao Fator R (folha >= 28% da receita => Anexo III) */
  fatorRAplicavel?: boolean
}

/** Mapa de segmentos da tela de Dados da Empresa → enquadramento fiscal. */
export const SEGMENTOS_ENQUADRAMENTO: Record<string, SegmentoEnquadramento> = {
  'Comércio e Varejo': { anexoSimples: 'anexo1', presuncaoPresumido: 8 },
  'Indústria e Manufatura': { anexoSimples: 'anexo2', presuncaoPresumido: 8 },
  'Transporte e Logística': {
    anexoSimples: 'anexo3',
    presuncaoPresumido: 16,
    fatorRAplicavel: true,
  },
  'Saúde e Bem-Estar': { anexoSimples: 'anexo3', presuncaoPresumido: 32 },
  'Educação e Treinamento': { anexoSimples: 'anexo3', presuncaoPresumido: 32 },
  'Tecnologia e Inovação': {
    anexoSimples: 'anexo3',
    presuncaoPresumido: 32,
    fatorRAplicavel: true,
  },
  'Serviços Profissionais': {
    anexoSimples: 'anexo3',
    presuncaoPresumido: 32,
    fatorRAplicavel: true,
  },
  'Construção e Engenharia': {
    anexoSimples: 'anexo4',
    presuncaoPresumido: 8,
    fatorRAplicavel: true,
  },
  'Agro e Agronegócio': { anexoSimples: 'anexo1', presuncaoPresumido: 8 },
  'Alimentação e Bebidas': { anexoSimples: 'anexo1', presuncaoPresumido: 8 },
}

/** Fallback para qualquer segmento fora da tabela acima. */
export const SEGMENTO_ENQUADRAMENTO_PADRAO: SegmentoEnquadramento = {
  anexoSimples: 'anexo3',
  presuncaoPresumido: 32,
  fatorRAplicavel: true,
}

export interface VedacoesResumo {
  simples: string[]
  presumido: string[]
  mei: string[]
}

export interface AvisoEnquadramento {
  nivel: 'aviso' | 'erro'
  titulo: string
  texto?: string
  vedacoes?: string[]
}

export interface EnquadramentoRegime {
  regime: string
  titulo: string
  resumo: string
  faixaRbt12?: { titulo: string; texto: string }
  fatorR?: { titulo: string; texto: string }
  anexo?: { titulo: string; texto: string }
  presuncao?: { titulo: string; texto: string }
  impostos: string[]
  avisos: AvisoEnquadramento[]
}

interface ObterEnquadramentoArgs {
  regimeAtual?: string
  segmento?: string
  faturamentoMensal: number
  folhaPagamentoMensal: number
  vedacoes: VedacoesResumo
}

const TETO_SIMPLES_RBT12 = 4_800_000
const LIMITE_MEI_ANUAL = 81_000

/** Resolve o enquadramento exibido no card dinâmico por regime. */
export function obterEnquadramentoRegime({
  regimeAtual,
  segmento,
  faturamentoMensal,
  folhaPagamentoMensal,
  vedacoes,
}: ObterEnquadramentoArgs): EnquadramentoRegime | null {
  if (!regimeAtual) return null

  const seg = (segmento && SEGMENTOS_ENQUADRAMENTO[segmento]) || SEGMENTO_ENQUADRAMENTO_PADRAO
  const rbt12 = faturamentoMensal * 12
  const fatorRPercentual = rbt12 > 0 ? ((folhaPagamentoMensal * 12) / rbt12) * 100 : 0

  // ---- Simples Nacional ----
  if (regimeAtual === 'Simples Nacional') {
    let anexoFinal =
      ANEXOS_SIMPLES_NACIONAL.find((a) => a.codigo === seg.anexoSimples) ??
      ANEXOS_SIMPLES_NACIONAL[2]
    let justificativaFatorR = 'Enquadramento padrão do segmento.'

    if (seg.fatorRAplicavel) {
      if (fatorRPercentual >= 28) {
        anexoFinal = ANEXOS_SIMPLES_NACIONAL.find((a) => a.codigo === 'anexo3')!
        justificativaFatorR = `Fator R = ${fatorRPercentual.toFixed(1)}% ≥ 28% → tributação garantida no Anexo III (alíquota inicial 6%).`
      } else {
        anexoFinal = ANEXOS_SIMPLES_NACIONAL.find((a) => a.codigo === 'anexo5')!
        justificativaFatorR = `Fator R = ${fatorRPercentual.toFixed(1)}% < 28% → tributação tende ao Anexo V (alíquota inicial 15,5%).`
      }
    }

    const avisos: AvisoEnquadramento[] = []
    if (vedacoes.simples.length > 0) {
      avisos.push({
        nivel: 'erro',
        titulo: 'Vedações do Simples Nacional marcadas (art. 17)',
        texto: 'A empresa pode estar impedida de optar pelo Simples com as vedações abaixo.',
        vedacoes: vedacoes.simples,
      })
    }
    if (rbt12 > TETO_SIMPLES_RBT12) {
      avisos.push({
        nivel: 'aviso',
        titulo: 'RBT12 acima do teto do Simples (R$ 4,8 mi)',
        texto: 'Com a RBT12 informada, a empresa extrapolaria o limite do regime.',
      })
    }

    return {
      regime: 'Simples Nacional',
      titulo: `Simples Nacional — ${anexoFinal.descricao}`,
      resumo: 'Regime unificado com alíquota progressiva sobre a receita bruta (DAS mensal).',
      faixaRbt12: {
        titulo: 'Faixa de RBT12',
        texto: `RBT12 estimada: ${formatarBrl(rbt12)}. Alíquota inicial do anexo: ${anexoFinal.aliquotaInicial
          .toFixed(1)
          .replace('.', ',')}%. Teto do regime: R$ 4.800.000,00.`,
      },
      fatorR: seg.fatorRAplicavel ? { titulo: 'Fator R', texto: justificativaFatorR } : undefined,
      anexo: {
        titulo: `Anexo ${anexoFinal.numero} provável`,
        texto: `${anexoFinal.descricao} — alíquota nominal inicial de ${anexoFinal.aliquotaInicial
          .toFixed(1)
          .replace('.', ',')}%.`,
      },
      impostos: ['IRPJ', 'CSLL', 'PIS', 'Cofins', 'CPP', 'ISS', 'ICMS/IPI'],
      avisos,
    }
  }

  // ---- Lucro Presumido ----
  if (regimeAtual === 'Lucro Presumido') {
    const presuncaoPct = seg.presuncaoPresumido ?? 32
    const avisos: AvisoEnquadramento[] = []
    if (vedacoes.presumido.length > 0) {
      avisos.push({
        nivel: 'erro',
        titulo: 'Vedações do Lucro Presumido marcadas',
        texto: 'A empresa pode estar impedida de optar pelo Presumido com as vedações abaixo.',
        vedacoes: vedacoes.presumido,
      })
    }

    return {
      regime: 'Lucro Presumido',
      titulo: `Lucro Presumido — presunção de ${presuncaoPct}%`,
      resumo:
        'Presunção legal de lucro sobre a receita, com IRPJ/CSLL trimestrais e PIS/Cofins mensais cumulativos.',
      presuncao: {
        titulo: 'Presunção do segmento',
        texto: `Presunção de lucro de ${presuncaoPct}% sobre a receita bruta${
          segmento ? ` (${segmento})` : ''
        } — base de cálculo do IRPJ/CSLL.`,
      },
      impostos: [
        'IRPJ 15% + adicional 10%',
        'CSLL 9%',
        'PIS/Cofins 3,65%',
        'ICMS (comércio/indústria)',
        'ISS (serviços)',
      ],
      avisos,
    }
  }

  // ---- Lucro Real ----
  if (regimeAtual === 'Lucro Real') {
    return {
      regime: 'Lucro Real',
      titulo: 'Lucro Real — apuração sobre o lucro contábil',
      resumo:
        'IRPJ/CSLL sobre o lucro efetivo (escrituração fiscal). PIS/Cofins não cumulativos (1,65% / 7,6%) com direito a crédito de insumos.',
      presuncao: {
        titulo: 'Quando compensa',
        texto:
          'Vale a pena quando a margem de lucro é inferior à presunção legal (ex.: margem < 8% no comércio) ou quando há volume alto de créditos de insumos — o crédito de PIS/Cofins só existe no Real.',
      },
      impostos: ['IRPJ 15% + adicional', 'CSLL 9%', 'PIS 1,65%', 'Cofins 7,6%', 'ICMS/ISS'],
      avisos: [],
    }
  }

  // ---- MEI ----
  if (regimeAtual.startsWith('MEI')) {
    const limiteMensal = LIMITE_MEI_ANUAL / 12
    const avisos: AvisoEnquadramento[] = []

    if (faturamentoMensal > limiteMensal) {
      avisos.push({
        nivel: 'erro',
        titulo: 'Faturamento acima do limite do MEI',
        texto: `Receita mensal informada excede o teto de ${formatarBrl(limiteMensal)}/mês (R$ 81 mil/ano) — desenquadramento obrigatório.`,
      })
    }
    if (vedacoes.mei.length > 0) {
      avisos.push({
        nivel: 'erro',
        titulo: 'Vedações do MEI marcadas',
        texto: 'A atividade ou o perfil societário pode impedir o enquadramento como MEI.',
        vedacoes: vedacoes.mei,
      })
    }

    return {
      regime: 'MEI',
      titulo: 'MEI — Microempreendedor Individual',
      resumo:
        'Regime simplificado com DAS-MEI fixo mensal e obrigações mínimas (sublimite do Simples).',
      presuncao: {
        titulo: 'Atividades permitidas',
        texto:
          'Somente ocupações da lista do MEI (Resolução CGSN 140/2018). Atividade fora da lista veda o regime.',
      },
      impostos: ['DAS-MEI fixo (INSS + ICMS/ISS)'],
      avisos,
    }
  }

  // ---- Nova empresa / não optante ----
  return {
    regime: 'Nova empresa',
    titulo: 'Nova empresa / ainda não optante',
    resumo:
      'Sem regime definido. A escolha impacta diretamente as alíquotas: Simples (anexo por segmento), Presumido (presunção 8/16/32%) ou Real (lucro efetivo).',
    impostos: ['A definir após a escolha do regime'],
    avisos: [],
  }
}

function formatarBrl(valor: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    maximumFractionDigits: 0,
  })
}
