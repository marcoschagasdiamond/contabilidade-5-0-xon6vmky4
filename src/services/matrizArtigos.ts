import { pb } from '@/lib/pocketbase/client'
import type { MatrizArtigo } from '@/types/matrizArtigos'

/**
 * Consulta Artigo a Artigo (Fase 1) — leitura da coleção matriz_artigos.
 * NADA de conteúdo embutido em código: o app lê os artigos do banco em runtime.
 */
const COLECAO = 'matriz_artigos'

export async function listarMatrizArtigos(): Promise<MatrizArtigo[]> {
  try {
    const lista: MatrizArtigo[] = []
    // PocketBase responde 200 com lista parcial ao usar page alto sem paginação;
    // percorre as páginas até esgotar (padrão do projeto para coleções de catálogo).
    let pagina = 1
    let mais = true
    while (mais) {
      const res = await pb.collection(COLECAO).getList<MatrizArtigo>(pagina, 100, {
        sort: 'lei,bloco,tema',
      })
      lista.push(...res.items)
      mais = pagina < res.totalPages
      pagina += 1
    }
    return lista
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
] as const
