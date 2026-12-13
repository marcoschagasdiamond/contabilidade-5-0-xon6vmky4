import pb from '@/lib/pocketbase/client'
import type { ArtigoMatriz, SelosArtigo } from '@/types/matrizArtigos'

/**
 * Consulta Artigo a Artigo (Fase 1) — leitura da coleção matriz_artigos.
 * NADA de conteúdo embutido em código: o app lê os artigos do banco em runtime.
 *
 * Campos json (selos, vigencia_anos) chegam da API podendo vir como objeto já
 * parseado OU como string JSON (gotcha desta instância — mesmo padrão tratado em
 * indicadoresAdmin.ts). Sem normalização, selos.perfil é undefined e NENHUM chip
 * de selo casa (a página fica sempre vazia ao filtrar); o filtro de ano ainda
 * "funciona de raspão" porque string.includes faz substring match — com falsos
 * positivos. Tudo é normalizado aqui, na fonte.
 *
 * GOTCHA DE SESSÃO (mesmo padrão de ClienteAtivoContext, v0.0.471/472): as regras
 * de acesso da coleção exigem @request.auth.id != '' e uma listagem sem token
 * responde 200 com ZERO itens (não é erro — o catch não pega). Por isso a leitura
 * só dispara com sessão ativa e o hook da página reage a mudanças de identidade
 * (logout → login, recarga da página com sessão salva).
 */
const COLECAO = 'matriz_artigos'

/**
 * Normaliza texto para comparação na busca: minúsculas + sem diacríticos
 * (acentos) + sem pontuação/símbolos. Assim "exportacao", "exportação" e
 * "EXPORTACAO" casam com o mesmo conteúdo, e "art 10" (sem ponto) casa com a
 * ficha gravada como "Art. 10, §§ 5º a 7º" — pontos, vírgulas, §, travessões
 * e afins viram espaço (espaços múltiplos colapsam em um). Usado pela página
 * da matriz E pelo estado vazio inteligente para que o diagnóstico de filtros
 * use a MESMA regra da listagem.
 */
export function normalizarParaBusca(texto: string): string {
  return (
    texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      // Ordinais "º"/"ª" (U+00BA/U+00AA) não se decompõem em NFD e são letras —
      // sem isto, "5º" viraria "5º" na chave e não casaria com "5o" digitado.
      .replace(/º/g, 'o')
      .replace(/ª/g, 'a')
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, ' ')
      .replace(/\s+/g, ' ')
  )
}

/**
 * Casamento do termo de busca com o alvo (campos do artigo concatenados):
 * o termo é tratado como CONJUNÇÃO — cada palavra digitada tem que casar em
 * algum ponto do alvo, em qualquer ordem. Assim "art 10 antecipacao" acha a
 * ficha que traz "Art. 10, §§ 5º a 7º" e fala de antecipação, mesmo sem a
 * sequência exata "art 10 antecipacao" no texto. Termo sem palavra (só
 * pontuação/espaços) não casa — o chamador trata como campo vazio.
 */
export function casaTermoBusca(alvo: string, termo: string): boolean {
  const alvoNormalizado = normalizarParaBusca(alvo)
  return palavrasDeBusca(termo).every((parte) => alvoNormalizado.includes(parte))
}

/**
 * Palavras do termo já normalizadas (mesma divisão de casaTermoBusca). Serve
 * para o chamador decidir se há busca ativa (lista vazia = termo que, depois
 * da normalização, é só pontuação/espaço) sem repetir a lógica.
 */
export function palavrasDeBusca(termo: string): string[] {
  return normalizarParaBusca(termo)
    .split(' ')
    .filter((p) => p.length > 0)
}

const ANOS_REFORMA = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const CHAVES_PERFIL = ['pf', 'pj', 'mei']
const CHAVES_REGIME = ['lucro_real', 'lucro_presumido']

function tentarParseJson(valor: unknown): unknown {
  if (typeof valor !== 'string') return valor
  const texto = valor.trim()
  if (!texto.startsWith('[') && !texto.startsWith('{')) return valor
  try {
    return JSON.parse(texto)
  } catch {
    return valor
  }
}

function comoLista(valor: unknown): string[] {
  if (Array.isArray(valor)) return valor.map(String)
  if (typeof valor === 'string' && valor.trim()) return [valor.trim()]
  return []
}

/** Aceita objeto {perfil, regimes, setores}, lista plana de chaves ou string JSON. */
export function normalizarSelos(raw: unknown): SelosArtigo {
  const dado = tentarParseJson(raw)
  if (Array.isArray(dado)) {
    const chaves = dado.map(String)
    return {
      // 'simples' é chave de perfil E de regime — classificada nos dois grupos
      perfil: chaves.filter((c) => c === 'simples' || CHAVES_PERFIL.includes(c)),
      regimes: chaves.filter((c) => c === 'simples' || CHAVES_REGIME.includes(c)),
      setores: chaves.filter(
        (c) => c !== 'simples' && !CHAVES_PERFIL.includes(c) && !CHAVES_REGIME.includes(c),
      ),
    }
  }
  if (!dado || typeof dado !== 'object') return { perfil: [], regimes: [], setores: [] }
  const obj = dado as Record<string, unknown>
  return {
    perfil: comoLista(obj.perfil ?? obj.Perfil),
    regimes: comoLista(obj.regimes ?? obj.regime ?? obj.Regimes),
    setores: comoLista(obj.setores ?? obj.setor ?? obj.Setores),
  }
}

/** Aceita array de números, array de strings, string JSON ou lista solta — devolve number[]. */
export function normalizarVigenciaAnos(raw: unknown): number[] {
  const dado = tentarParseJson(raw)
  const listaBruta = Array.isArray(dado) ? dado : comoLista(dado)
  const anos = listaBruta
    .map((v) => Number(v))
    .filter(
      (n) =>
        Number.isInteger(n) && n >= ANOS_REFORMA[0] && n <= ANOS_REFORMA[ANOS_REFORMA.length - 1],
    )
  return Array.from(new Set(anos)).sort((a, b) => a - b)
}

function normalizarArtigo(registro: ArtigoMatriz): ArtigoMatriz {
  return {
    ...registro,
    vigencia_anos: normalizarVigenciaAnos(registro.vigencia_anos),
    selos: normalizarSelos(registro.selos),
  }
}

export async function listarMatrizArtigos(): Promise<ArtigoMatriz[]> {
  // Sem token anexado a regra list (@request.auth.id != '') filtra TUDO e a
  // resposta vem 200 com zero itens — que nem o catch veria. Recusa cedo para
  // o chamador (hook da página) poder refazer quando a sessão estiver pronta.
  if (!pb.authStore.token) return []

  try {
    const lista: ArtigoMatriz[] = []
    // PocketBase responde 200 com lista parcial ao usar page alto sem paginação;
    // percorre as páginas até esgotar (padrão do projeto para coleções de catálogo).
    let pagina = 1
    let mais = true
    while (mais) {
      const res = await pb.collection(COLECAO).getList<ArtigoMatriz>(pagina, 100, {
        sort: 'lei,bloco,tema',
      })
      lista.push(...res.items)
      mais = pagina < res.totalPages
      pagina += 1
    }
    // Rede de segurança contra a corrida de hidratação do authStore: a chamada
    // pode ter saído com token vazio mesmo com sessão ativa (montagem da página
    // antes do authStore restaurar a sessão) — 200 com zero itens, sem erro.
    // Se veio vazio mas o token já existe, refaz UMA vez (padrão
    // ClienteAtivoContext, v0.0.471/472).
    if (lista.length === 0 && pb.authStore.token) {
      const refeito = await pb.collection(COLECAO).getList<ArtigoMatriz>(1, 100, {
        sort: 'lei,bloco,tema',
      })
      if (refeito.items.length > 0) {
        return refeito.items.map(normalizarArtigo)
      }
    }
    return lista.map(normalizarArtigo)
  } catch {
    return []
  }
}

/** Selos em formato amigável para exibição (chaves fixas do json). */
const ROTULO_SELOS: Record<string, string> = {
  pf: 'PF',
  pj: 'PJ',
  simples: 'Simples',
  mei: 'MEI',
  lucro_real: 'Real',
  lucro_presumido: 'Presumido',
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

export function rotuloSelo(chave: string): string {
  return ROTULO_SELOS[chave] ?? chave
}

export const SELOS_PERFIL = ['pf', 'pj', 'simples', 'mei'] as const
export const SELOS_REGIME = ['lucro_real', 'lucro_presumido'] as const
export const SELOS_SETOR = [
  'comercio',
  'industria',
  'servicos',
  'agro',
  'saude',
  'educacao',
  'transporte',
  'financeiro',
  'imobiliario',
] as const
