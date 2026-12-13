import type { ArtigoMatriz, SelosArtigo } from '@/types/matrizArtigos'

/**
 * Cruzamento AUTOMÁTICO perfil da empresa (Etapa 01 do relatório consolidado)
 * × selos da coleção matriz_artigos — aba "07. Artigos Aplicáveis".
 *
 * Cada grupo de selo do cliente é uma condição E (interseção, mesma regra de
 * acumulação de grupos da Consulta Artigo a Artigo v0.0.512): um artigo só
 * entra se o selo de perfil, de regime e de setor do cliente estiverem TODOS
 * marcados nele. Grupo sem selo definido no cadastro não filtra (não pode
 * zerar a lista por dado ausente).
 */

export interface PerfilEmpresaParaArtigos {
  regimeAtual?: string
  segmento?: string
  emissaoNf?: string
}

export interface CruzamentoArtigos {
  aplicaveis: ArtigoMatriz[]
  contagemPorGrupo: { perfil: number; regime: number; setor: number }
  total: number
  /** Selos do perfil do cliente (para exibir no resumo da aba). */
  selosCliente: { perfil: string[]; regime: string[]; setor: string[] }
}

const MAPA_REGIME_SELO: Record<string, string> = {
  'lucro real': 'lucro_real',
  lucro_real: 'lucro_real',
  'Lucro Real': 'lucro_real',
  'lucro presumido': 'lucro_presumido',
  lucro_presumido: 'lucro_presumido',
  'Lucro Presumido': 'lucro_presumido',
  'simples nacional': 'simples',
  simples: 'simples',
  'Simples Nacional': 'simples',
  Simples: 'simples',
  mei: 'mei',
  'mei (microempreendedor)': 'mei',
  'MEI (Microempreendedor)': 'mei',
  MEI: 'mei',
}

const MAPA_SEGMENTO_SELO: Record<string, string> = {
  comércio: 'comercio',
  comercio: 'comercio',
  Comércio: 'comercio',
  indústria: 'industria',
  industria: 'industria',
  Indústria: 'industria',
  serviços: 'servicos',
  servicos: 'servicos',
  Serviços: 'servicos',
  agro: 'agro',
  Agro: 'agro',
  transporte: 'transporte',
  Transporte: 'transporte',
  saúde: 'saude',
  saude: 'saude',
  Saúde: 'saude',
  educação: 'educacao',
  educacao: 'educacao',
  Educação: 'educacao',
  tecnologia: 'servicos',
  Tecnologia: 'servicos',
  'construção civil': 'industria',
  'construcao civil': 'industria',
  'Construção Civil': 'industria',
  'bares e restaurantes': 'comercio',
  'Bares e Restaurantes': 'comercio',
  // Segmentos fora do enum padrão (futuros cadastros) — imobiliário e financeiro
  imobiliário: 'imobiliario',
  imobiliario: 'imobiliario',
  Imobiliário: 'imobiliario',
  financeiro: 'financeiro',
  Financeiro: 'financeiro',
}

function chaveMinuscula(valor?: string): string {
  return (valor ?? '').trim().toLowerCase()
}

/** Selo de regime a partir do regimeAtual (texto livre do cadastro). */
export function seloRegimeDoPerfil(regimeAtual?: string): string | null {
  const chave = MAPA_REGIME_SELO[regimeAtual ?? ''] ?? MAPA_REGIME_SELO[chaveMinuscula(regimeAtual)]
  return chave ?? null
}

/** Selo de setor a partir do segmento (texto livre do cadastro). */
export function seloSetorDoPerfil(segmento?: string): string | null {
  const chave = MAPA_SEGMENTO_SELO[segmento ?? ''] ?? MAPA_SEGMENTO_SELO[chaveMinuscula(segmento)]
  return chave ?? null
}

/** PF/PJ conforme cadastro (emissaoNf predominante; PJ é o padrão do dossiê). */
export function seloPerfilDoPerfil(emissaoNf?: string): string | null {
  const t = chaveMinuscula(emissaoNf)
  if (!t) return 'pj'
  if (t.includes('consumidor final') || t.includes('(b2c)') || t.includes('pf')) return 'pj' // B2C ainda é PJ emitindo
  return 'pj'
}

function artigoCobreSelo(a: ArtigoMatriz, grupo: keyof SelosArtigo, chave: string): boolean {
  const selos: SelosArtigo = a.selos ?? { perfil: [], regimes: [], setores: [] }
  return (selos[grupo] ?? []).includes(chave)
}

export function cruzarArtigosComPerfil(
  artigos: ArtigoMatriz[],
  perfil: PerfilEmpresaParaArtigos,
): CruzamentoArtigos {
  const seloRegime = seloRegimeDoPerfil(perfil.regimeAtual)
  const seloSetor = seloSetorDoPerfil(perfil.segmento)
  const seloPerfil = seloPerfilDoPerfil(perfil.emissaoNf)

  const selosCliente = {
    perfil: seloPerfil ? [seloPerfil] : [],
    regime: seloRegime ? [seloRegime] : [],
    setor: seloSetor ? [seloSetor] : [],
  }

  const aplicaveis = artigos.filter((a) => {
    // Condição E entre grupos; grupo sem selo não filtra (dado ausente ≠ sem material)
    if (seloPerfil && !artigoCobreSelo(a, 'perfil', seloPerfil)) return false
    if (seloRegime && !artigoCobreSelo(a, 'regimes', seloRegime)) return false
    if (seloSetor && !artigoCobreSelo(a, 'setores', seloSetor)) return false
    return true
  })

  const contagemPorGrupo = {
    perfil: seloPerfil
      ? aplicaveis.filter((a) => artigoCobreSelo(a, 'perfil', seloPerfil)).length
      : 0,
    regime: seloRegime
      ? aplicaveis.filter((a) => artigoCobreSelo(a, 'regimes', seloRegime)).length
      : 0,
    setor: seloSetor
      ? aplicaveis.filter((a) => artigoCobreSelo(a, 'setores', seloSetor)).length
      : 0,
  }

  return { aplicaveis, contagemPorGrupo, total: aplicaveis.length, selosCliente }
}
