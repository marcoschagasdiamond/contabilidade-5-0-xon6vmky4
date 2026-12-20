/**
 * Leitura das tabelas "Simples na Reforma 2027" (coleções
 * simples_reforma_anexos e simples_reforma_faixas, migração 0116).
 *
 * GOTCHA DE SESSÃO (padrão matrizArtigos.ts): regras de acesso exigem
 * @request.auth.id != '' e listagem sem token responde 200 com ZERO itens.
 * Recusa cedo sem token, refaz uma vez se vier vazio com token disponível
 * (guarda + retry único do projeto).
 */
import pb from '@/lib/pocketbase/client'
import type { TabelaAnexo, TabelaFaixa } from '@/lib/simplesReforma'

const COLECAO_ANEXOS = 'simples_reforma_anexos'
const COLECAO_FAIXAS = 'simples_reforma_faixas'

async function listarComRetry<T>(colecao: string, sort: string): Promise<T[]> {
  if (!pb.authStore.token) return []

  const buscar = () => pb.collection(colecao).getList<T>(1, 200, { sort })

  try {
    const res = await buscar()
    const itens = res.items
    if (itens.length === 0 && pb.authStore.token) {
      const refeito = await buscar()
      return refeito.items
    }
    return itens
  } catch {
    return []
  }
}

export async function listarAnexosSimplesReforma(): Promise<TabelaAnexo[]> {
  return listarComRetry<TabelaAnexo>(COLECAO_ANEXOS, 'ordem,anexo')
}

export async function listarFaixasSimplesReforma(): Promise<TabelaFaixa[]> {
  return listarComRetry<TabelaFaixa>(COLECAO_FAIXAS, 'anexo,faixa')
}

export interface TabelasSimplesReforma {
  anexos: TabelaAnexo[]
  faixas: TabelaFaixa[]
}

/** Carrega as duas tabelas em paralelo; vazio em cada lado em caso de falha. */
export async function carregarTabelasSimplesReforma(): Promise<TabelasSimplesReforma> {
  const [anexos, faixas] = await Promise.all([
    listarAnexosSimplesReforma(),
    listarFaixasSimplesReforma(),
  ])
  return { anexos, faixas }
}
