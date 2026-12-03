export type TipoImpacto = 'reducao' | 'aumento' | 'misto'
export type NivelTrio = 'Alto' | 'Médio' | 'Baixo'

export interface CasoReforma {
  id: string
  id_caso: string
  bloco_tematico: string
  tributos_afetados: string
  tipo_operacao: string
  regime_contribuinte: string
  setor: string
  titulo: string
  situacao: string
  questao_central: string
  tratamento_entendimento: string
  fundamentacao_normativa: string
  impacto: NivelTrio | null
  risco: NivelTrio | null
  esforco: NivelTrio | null
  prioridade: string
  acao_necessaria: string
  area_responsavel: string
  prazo: string
  observacoes_lacunas: string
  data_importacao?: string
  created?: string
  updated?: string
  /** Derivado do texto (não vem da planilha): usado nos filtros combináveis. */
  tipo_impacto?: TipoImpacto
}

export interface NotaAtualizacaoCaso {
  titulo: string
  texto: string
}

/** Selos "Atualização" — sobrepõem o conteúdo importado, sem alterá-lo. */
export const NOTAS_ATUALIZACAO: Record<string, NotaAtualizacaoCaso> = {
  'RT-018': {
    titulo: 'Atualização',
    texto:
      'A Receita encerrou os benefícios do PERSE em abril/2025 (limite fiscal de R$ 15 bi atingido); o STJ ainda julga a validade desse fim antecipado (Tema 1.483) — avaliar contencioso',
  },
  'RT-006': {
    titulo: 'Atualização',
    texto:
      'O STF declarou inconstitucional o DIFAL do Simples Nacional (ADI 5469, cláusula nona do Convênio ICMS 93/2015, efeitos desde 2022): para optantes do Simples, DIFAL passado pode ser crédito a recuperar, não passivo a regularizar',
  },
  'RT-013': {
    titulo: 'Atualização',
    texto:
      'O STF declarou inconstitucional o DIFAL do Simples Nacional (ADI 5469, cláusula nona do Convênio ICMS 93/2015, efeitos desde 2022): para optantes do Simples, DIFAL passado pode ser crédito a recuperar, não passivo a regularizar',
  },
}

export function notaAtualizacaoCaso(idCaso: string): NotaAtualizacaoCaso | null {
  return NOTAS_ATUALIZACAO[idCaso?.toUpperCase()] || null
}
