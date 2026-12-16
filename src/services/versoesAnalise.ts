import pb from '@/lib/pocketbase/client'

/**
 * Histórico de versões das análises regulatórias — coleção versoes_analise
 * (migração 0114). Cada registro é um snapshot dos comentários da ficha de uma
 * norma do Radar (radar_normas_fichas), identificado por norma_id (chave_norma).
 *
 * Regras da coleção: leitura para qualquer usuário logado; escrita/exclusão
 * somente para master/analista (e o próprio autor do registro).
 */

export interface ConteudoVersaoAnalise {
  comentario: string
  regra_antiga: string
  regra_nova: string
}

export interface VersaoAnalise {
  id: string
  norma_id: string
  versao: number
  conteudo_json: ConteudoVersaoAnalise | string | null
  autor: string
  user_id: string
  created?: string
  updated?: string
  expand?: { user_id?: { name?: string; email?: string } }
}

const COLECAO = 'versoes_analise'

/** Normaliza conteudo_json: PocketBase devolve objeto, mas texto legado é tolerado. */
export function interpretarConteudo(
  conteudo: VersaoAnalise['conteudo_json'],
): ConteudoVersaoAnalise {
  if (!conteudo) return { comentario: '', regra_antiga: '', regra_nova: '' }
  if (typeof conteudo === 'string') {
    try {
      const obj = JSON.parse(conteudo)
      return {
        comentario: String(obj?.comentario || ''),
        regra_antiga: String(obj?.regra_antiga || ''),
        regra_nova: String(obj?.regra_nova || ''),
      }
    } catch {
      return { comentario: conteudo, regra_antiga: '', regra_nova: '' }
    }
  }
  return {
    comentario: String(conteudo.comentario || ''),
    regra_antiga: String(conteudo.regra_antiga || ''),
    regra_nova: String(conteudo.regra_nova || ''),
  }
}

/** Versões de uma norma, mais recentes primeiro. */
export async function listarVersoesNorma(normaId: string): Promise<VersaoAnalise[]> {
  if (!normaId) return []
  try {
    const lista = await pb.collection(COLECAO).getList<VersaoAnalise>(1, 100, {
      filter: pb.filter('norma_id = {:normaId}', { normaId }),
      sort: '-versao',
    })
    return lista.items
  } catch (err: any) {
    // 404 = coleção indisponível/sem versões ainda; 400 = filtro/params — sem versões para mostrar.
    if (err?.status === 404 || err?.response?.code === 404) return []
    console.warn('[VersoesAnalise] Erro ao listar versões da norma:', err)
    return []
  }
}

/** Próximo número de versão de uma norma (última gravada + 1). */
export async function proximaVersao(normaId: string): Promise<number> {
  const versoes = await listarVersoesNorma(normaId)
  const maior = versoes.reduce((max, v) => Math.max(max, Number(v.versao) || 0), 0)
  return maior + 1
}

/**
 * Grava um snapshot do estado atual dos comentários da ficha como nova versão.
 * Retorna a versão criada.
 */
export async function salvarNovaVersao(
  normaId: string,
  conteudo: ConteudoVersaoAnalise,
  userId: string,
  autorNome: string,
): Promise<VersaoAnalise> {
  const versao = await proximaVersao(normaId)
  return pb.collection(COLECAO).create<VersaoAnalise>({
    norma_id: normaId,
    versao,
    conteudo_json: {
      comentario: conteudo.comentario || '',
      regra_antiga: conteudo.regra_antiga || '',
      regra_nova: conteudo.regra_nova || '',
    },
    autor: autorNome || 'Usuário',
    user_id: userId,
  })
}

/** Exclui uma versão (regra da coleção: master/analista e autor do registro). */
export async function excluirVersao(id: string): Promise<void> {
  await pb.collection(COLECAO).delete(id)
}
