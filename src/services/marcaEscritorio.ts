import pb from '@/lib/pocketbase/client'
import {
  registroParaMarca,
  urlLogoMarca as urlLogoMarcaDoRegistro,
  type MarcaEscritorio,
} from '@/types/marcaEscritorio'

/**
 * Valida um arquivo de logo no cliente (antes do upload): PNG, JPG, SVG ou
 * WebP, até 2MB — os mesmos limites do campo `logo` da coleção (migração 0085).
 * Retorna null quando o arquivo é válido, ou a mensagem de erro.
 */
export function validarImagemLogo(arquivo: File): string | null {
  const TIPOS = ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp']
  const LIMITE = 2 * 1024 * 1024
  if (!arquivo) return 'Selecione um arquivo de logo.'
  if (!TIPOS.includes(arquivo.type)) {
    return 'Formato não suportado. Use PNG, JPG, SVG ou WebP.'
  }
  if (arquivo.size > LIMITE) {
    return 'O logo deve ter no máximo 2MB.'
  }
  return null
}

/**
 * Serviço da marca do escritório (white-label).
 *
 * A marca é lida SEM expand e SEM filtro por outro usuário: cada escritório
 * parceiro tem no máximo um registro (índice único em owner_user) e só enxerga
 * o próprio (regras da coleção, migração 0085). Master/admin enxergam todas.
 */

/** Lê a marca do escritório do usuário logado (ou null se não configurada). */
export async function obterMarcaDoEscritorioLogado(): Promise<MarcaEscritorio | null> {
  const userId = pb.authStore.record?.id
  if (!userId) return null
  try {
    const rec = await pb
      .collection('marcas_escritorios')
      .getFirstListItem(`owner_user = "${userId}"`)
    return registroParaMarca(rec)
  } catch (err: any) {
    // 404 = ainda não configurou a marca — estado normal, usa a marca padrão C50.
    if (err?.status === 404) return null
    console.warn('[marcaEscritorio] Erro ao carregar marca do escritório:', err)
    return null
  }
}

/** Lê a marca de um escritório específico (para master/admin no painel). */
export async function obterMarcaPorOwner(ownerUserId: string): Promise<MarcaEscritorio | null> {
  try {
    const rec = await pb
      .collection('marcas_escritorios')
      .getFirstListItem(`owner_user = "${ownerUserId}"`)
    return registroParaMarca(rec)
  } catch (err: any) {
    if (err?.status === 404) return null
    console.warn('[marcaEscritorio] Erro ao carregar marca por owner:', err)
    return null
  }
}

/**
 * Resolve a marca que os CLIENTES do escritório veem, a partir do id do
 * escritório (usuário analista dono do cliente). Retorna null quando não há
 * marca configurada — a tela então usa a marca padrão C50.
 */
export async function obterMarcaPorEscritorioId(
  ownerUserId: string,
): Promise<MarcaEscritorio | null> {
  if (!ownerUserId) return null
  return obterMarcaPorOwner(ownerUserId)
}

export interface SalvarMarcaInput {
  escritorio_nome: string
  logo?: File | null
  cor_primaria: string
  cor_secundaria: string
  cor_acento: string
  mensagem_rodape: string
  mensagem_topo: string
  ativo: boolean
}

/**
 * Cria ou atualiza a marca do escritório do usuário logado (upsert por owner_user).
 * Se `logo` for null num update, mantém o logo existente.
 */
export async function salvarMarcaEscritorio(
  input: SalvarMarcaInput,
): Promise<{ success: boolean; marca?: MarcaEscritorio; error?: string }> {
  const userId = pb.authStore.record?.id
  if (!userId) return { success: false, error: 'Sessão expirada. Faça login novamente.' }

  const existente = await obterMarcaDoEscritorioLogado()

  const payload: Record<string, any> = {
    owner_user: userId,
    escritorio_nome: input.escritorio_nome.trim(),
    cor_primaria: input.cor_primaria,
    cor_secundaria: input.cor_secundaria,
    cor_acento: input.cor_acento,
    mensagem_rodape: input.mensagem_rodape.trim().slice(0, 300),
    mensagem_topo: input.mensagem_topo.trim().slice(0, 200),
    ativo: input.ativo,
  }

  try {
    let rec
    if (existente) {
      if (input.logo) {
        const form = new FormData()
        Object.entries(payload).forEach(([k, v]) => form.append(k, String(v)))
        form.append('logo', input.logo)
        rec = await pb.collection('marcas_escritorios').update(existente.id, form)
      } else {
        rec = await pb.collection('marcas_escritorios').update(existente.id, payload)
      }
    } else if (input.logo) {
      const form = new FormData()
      Object.entries(payload).forEach(([k, v]) => form.append(k, String(v)))
      form.append('logo', input.logo)
      rec = await pb.collection('marcas_escritorios').create(form)
    } else {
      rec = await pb.collection('marcas_escritorios').create(payload)
    }
    return { success: true, marca: registroParaMarca(rec) }
  } catch (err: any) {
    console.error('[marcaEscritorio] Erro ao salvar marca:', err)
    return {
      success: false,
      error: err?.response?.message || err?.message || 'Falha ao salvar a marca do escritório.',
    }
  }
}

/** Alias semântico usado pelas páginas (mesma assinatura do upsert por owner). */
export const salvarMarca = salvarMarcaEscritorio

/** URL pública do logo do registro (delega para o helper do types). */
export function urlLogoMarca(marca: MarcaEscritorio | null): string | null {
  return urlLogoMarcaDoRegistro(marca as Pick<MarcaEscritorio, 'id' | 'logo'> | null)
}

/** Remove o logo atual da marca do escritório logado. */
export async function removerLogoMarca(): Promise<{ success: boolean; error?: string }> {
  const existente = await obterMarcaDoEscritorioLogado()
  if (!existente) return { success: true }
  try {
    await pb.collection('marcas_escritorios').update(existente.id, { logo: null })
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err?.message || 'Falha ao remover o logo.' }
  }
}
