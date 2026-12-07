import pb from '@/lib/pocketbase/client'

/**
 * Ficha detalhada da norma do Radar: comentário (o que mudou, impacto por setor,
 * orientações de ajuste) e comparativo manual regra antiga x regra nova.
 * Coleção radar_normas_fichas (migração 0090): 1 registro por chave_norma, autor único.
 */

export interface FichaNormaRadar {
  id: string
  chave_norma: string
  user_id: string
  autor_nome: string
  comentario: string
  regra_antiga: string
  regra_nova: string
  created?: string
  updated?: string
  expand?: { user_id?: { name?: string; email?: string } }
}

export interface DadosFichaNorma {
  comentario: string
  regra_antiga: string
  regra_nova: string
}

const COLECAO = 'radar_normas_fichas'

/** Busca a ficha (comentário + comparativo) de uma norma. null = ninguém comentou ainda. */
export async function buscarFichaNorma(chaveNorma: string): Promise<FichaNormaRadar | null> {
  if (!chaveNorma) return null
  try {
    const registros = await pb.collection(COLECAO).getList<FichaNormaRadar>(1, 1, {
      filter: pb.filter('chave_norma = {:chave}', { chave: chaveNorma }),
    })
    return registros.items[0] ?? null
  } catch (err) {
    console.warn('[FichasNormas] Erro ao buscar ficha da norma:', err)
    return null
  }
}

/** Cria a ficha da norma (primeiro comentário/comparativo). */
export async function criarFichaNorma(
  chaveNorma: string,
  dados: DadosFichaNorma,
  userId: string,
  autorNome: string,
): Promise<FichaNormaRadar> {
  return pb.collection(COLECAO).create<FichaNormaRadar>({
    chave_norma: chaveNorma,
    user_id: userId,
    autor_nome: autorNome,
    comentario: dados.comentario || '',
    regra_antiga: dados.regra_antiga || '',
    regra_nova: dados.regra_nova || '',
  })
}

/** Atualiza a ficha (somente o próprio autor consegue — regra da coleção). */
export async function atualizarFichaNorma(
  id: string,
  dados: Partial<DadosFichaNorma>,
): Promise<FichaNormaRadar> {
  return pb.collection(COLECAO).update<FichaNormaRadar>(id, dados)
}
