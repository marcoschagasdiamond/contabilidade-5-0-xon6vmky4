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
  /** tipo_atividade do cadastro ('pf' | 'pj' | 'misto' — texto livre). */
  tipoAtividade?: string
  /** % da receita em exportação — maior que 0 liga o destaque dos artigos de exportação. */
  percentualExportacao?: number
  /** regime_especial_atual (texto livre; enum do cadastro inclui 'zona_franca_manaus'). */
  regimeEspecialAtual?: string
}

/** Campos do registro de clientes_empresas que o cruzamento usa (estrutural). */
export interface RegistroEmpresaParaArtigos {
  regime_atual?: string
  segmento?: string
  emissao_nf?: string
  tipo_atividade?: string
  percentual_exportacao?: number
  regime_especial_atual?: string
}

export type DestaqueEmpresa = 'exportacao' | 'zfm' | null

export interface CruzamentoArtigos {
  aplicaveis: ArtigoMatriz[]
  contagemPorGrupo: { perfil: number; regime: number; setor: number }
  total: number
  /** Selos do perfil do cliente (para exibir no resumo da aba). */
  selosCliente: { perfil: string[]; regime: string[]; setor: string[] }
  /** Recursos do cadastro que ligam destaques na lista (exportação, ZFM). */
  destaques: { exportacao: boolean; zfm: boolean }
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

function normalizarTextoLivre(valor?: string): string {
  return (valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

/**
 * Selo de regime a partir do regimeAtual (TEXTO LIVRE do cadastro):
 * "Lucro Real", "lucro real", "real" → lucro_real; "presumido" → lucro_presumido;
 * "Simples Nacional"/"simples" → simples; "MEI" → mei. Desconhecido/vazio → null
 * (grupo sem selo não filtra).
 */
export function seloRegimeDoPerfil(regimeAtual?: string): string | null {
  const t = normalizarTextoLivre(regimeAtual)
  if (!t) return null
  if (t.includes('simples')) return 'simples'
  if (t.includes('mei')) return 'mei'
  if (t.includes('presumido')) return 'lucro_presumido'
  if (t.includes('real')) return 'lucro_real'
  return MAPA_REGIME_SELO[regimeAtual ?? ''] ?? MAPA_REGIME_SELO[t] ?? null
}

/** Selo de setor a partir do segmento (texto livre do cadastro). */
export function seloSetorDoPerfil(segmento?: string): string | null {
  const t = normalizarTextoLivre(segmento)
  if (!t) return null
  const chave = MAPA_SEGMENTO_SELO[segmento ?? ''] ?? MAPA_SEGMENTO_SELO[t]
  if (chave) return chave
  // Texto livre fora do mapa: casa por palavra-chave.
  if (t.includes('servic') || t.includes('tecnolog') || t.includes('software')) return 'servicos'
  if (
    t.includes('comerc') ||
    t.includes('restaurante') ||
    t.includes('varejo') ||
    t.includes('atacad')
  )
    return 'comercio'
  if (t.includes('industr') || t.includes('construcao') || t.includes('fabrica')) return 'industria'
  if (t.includes('imobiliari')) return 'imobiliario'
  if (t.includes('financeir') || t.includes('bancari')) return 'financeiro'
  if (t.includes('transport') || t.includes('logistic')) return 'transporte'
  if (t.includes('saude') || t.includes('clinica')) return 'saude'
  if (t.includes('educac') || t.includes('escola')) return 'educacao'
  if (t.includes('agro')) return 'agro'
  return null
}

/** PF/PJ conforme cadastro: tipo_atividade 'pf' vence; o padrão do dossiê é PJ. */
export function seloPerfilDoPerfil(emissaoNf?: string, tipoAtividade?: string): string | null {
  const tAtiv = normalizarTextoLivre(tipoAtividade)
  if (tAtiv === 'pf' || tAtiv.includes('fisica')) return 'pf'
  const t = normalizarTextoLivre(emissaoNf)
  if (!t) return 'pj'
  return 'pj' // B2C ainda é PJ emitindo
}

/** Monta o perfil de cruzamento a partir do registro bruto de clientes_empresas. */
export function perfilDeRegistroEmpresa(rec: RegistroEmpresaParaArtigos): PerfilEmpresaParaArtigos {
  return {
    regimeAtual: rec.regime_atual || '',
    segmento: rec.segmento || '',
    emissaoNf: rec.emissao_nf || '',
    tipoAtividade: rec.tipo_atividade || '',
    percentualExportacao: rec.percentual_exportacao ?? 0,
    regimeEspecialAtual: rec.regime_especial_atual || '',
  }
}

/** Número do artigo principal da ficha ("Art. 448, §§…" → 448). */
function numeroPrincipalDoArtigo(a: ArtigoMatriz): number | null {
  const m = (a.numero_artigo ?? '').match(/\d+/)
  return m ? Number(m[0]) : null
}

function textoDoArtigo(a: ArtigoMatriz, campos: (keyof ArtigoMatriz)[]): string {
  return normalizarTextoLivre(campos.map((c) => String(a[c] ?? '')).join(' '))
}

/**
 * Destaque do artigo para a empresa selecionada: 'exportacao' quando a empresa
 * exporta (percentual_exportacao > 0) e a ficha trata de exportação; 'zfm'
 * quando regime_especial_atual = zona_franca_manaus e a ficha é dos arts.
 * 448–452 (ZFM) ou cita a Zona Franca de Manaus. Sem destaque → null.
 */
export function destaqueDoArtigo(
  artigo: ArtigoMatriz,
  perfil: PerfilEmpresaParaArtigos,
): DestaqueEmpresa {
  if ((perfil.percentualExportacao ?? 0) > 0) {
    const texto = textoDoArtigo(artigo, [
      'chave',
      'numero_artigo',
      'tema',
      'titulo',
      'explicacao_simples',
      'bloco',
    ])
    if (texto.includes('exporta')) return 'exportacao'
  }
  const regimeEspecial = normalizarTextoLivre(perfil.regimeEspecialAtual)
  if (regimeEspecial.includes('zona franca') || regimeEspecial.includes('zfm')) {
    const numero = numeroPrincipalDoArtigo(artigo)
    const naFaixaZfm = numero !== null && numero >= 448 && numero <= 452
    const texto = textoDoArtigo(artigo, ['chave', 'tema', 'titulo', 'bloco'])
    if (naFaixaZfm || texto.includes('zfm') || texto.includes('zona franca')) return 'zfm'
  }
  return null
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
  const seloPerfil = seloPerfilDoPerfil(perfil.emissaoNf, perfil.tipoAtividade)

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

  return {
    aplicaveis,
    contagemPorGrupo,
    total: aplicaveis.length,
    selosCliente,
    // Bandeiras que ligam os destaques na lista do modo Empresa
    destaques: {
      exportacao: (perfil.percentualExportacao ?? 0) > 0,
      zfm:
        normalizarTextoLivre(perfil.regimeEspecialAtual).includes('zona franca') ||
        normalizarTextoLivre(perfil.regimeEspecialAtual).includes('zfm'),
    },
  }
}
