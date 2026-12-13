// Tipos da Consulta Artigo a Artigo (Fase 1) — matriz_artigos no PocketBase.
// Os dados vivem na coleção; nada de conteúdo embutido em código de frontend.

export type SelosArtigo = {
  perfil: string[] // pj | simples | mei
  regimes: string[] // lucro_real | lucro_presumido | simples
  setores: string[] // comercio | industria | servicos | agro | ...
}

export type ArtigoMatriz = {
  id: string
  chave: string
  lei: string
  numero_artigo: string
  livro: string
  bloco: string
  tema: string
  titulo: string
  explicacao_simples: string
  vigencia_anos: number[] // anos 2026-2033 em que a regra vale
  selos: SelosArtigo
  na_pratica: string
  exemplo_numerico: string
  pontos_atencao: string
  norma_relacionada: string // chave_norma em radar_normas_fichas ('' quando não há)
  created: string
  updated: string
}

export type FichaNormaMinima = {
  chave_norma: string
  titulo: string
  numero?: string
  ano?: number
  tributo?: string
}

export const TODOS_ANOS_REFORMA = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

export const ROTULOS_PERFIL: Record<string, string> = {
  pj: 'PJ',
  pf: 'PF',
  simples: 'Simples',
  mei: 'MEI',
}

export const ROTULOS_REGIME: Record<string, string> = {
  lucro_real: 'Real',
  lucro_presumido: 'Presumido',
  simples: 'Simples',
}

export const ROTULOS_SETOR: Record<string, string> = {
  comercio: 'Comércio',
  industria: 'Indústria',
  servicos: 'Serviços',
  agro: 'Agro',
  saude: 'Saúde',
  educacao: 'Educação',
  transporte: 'Transporte',
  financeiro: 'Financeiro',
  imobiliario: 'Imobiliário',
}
