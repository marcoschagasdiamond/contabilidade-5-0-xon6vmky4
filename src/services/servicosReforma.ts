/**
 * Leitura das coleções do módulo "Serviços na Reforma Tributária" (Fatia 1):
 *   - cclass_trib_nfse            — tabela oficial cClassTrib (ITC IT 2025.002 v1.71)
 *   - itens_lc116_nbs             — matriz item LC 116 × subitem NBS × cClassTrib
 *   - reducoes_servicos_lc214     — as reduções de alíquota por serviço (LC 214)
 *   - parametros_servicos_reforma — alíquotas IBS/CBS 2026–2033 (Res. Senado 61/2026)
 *
 * GOTCHA DE SESSÃO (padrão matrizArtigos.ts / simplesReforma.ts): as regras de
 * acesso exigem @request.auth.id != '' e uma listagem sem token responde 200
 * com ZERO itens (não é erro — o catch não pega). Recusa cedo sem token e
 * refaz UMA vez se vier vazio com token disponível.
 *
 * A busca usa normalizarParaBusca/casaTermoBusca de matrizArtigos.ts
 * (minúsculas, sem diacríticos, palavras como conjunção) — regra pedida.
 */
import pb from '@/lib/pocketbase/client'
import type {
  ItemLc116Nbs,
  ParametroAno,
  SegurancaFicha,
  MarcaConfianca,
} from '@/lib/servicosReforma'
import { PARAMETROS_PADRAO } from '@/lib/servicosReforma'
import { normalizarParaBusca } from '@/services/matrizArtigos'

const COLECAO_CCLASS = 'cclass_trib_nfse'
const COLECAO_ITENS = 'itens_lc116_nbs'
const COLECAO_REDUCOES = 'reducoes_servicos_lc214'
const COLECAO_PARAMETROS = 'parametros_servicos_reforma'

async function listarColecao<T>(colecao: string, sort: string): Promise<T[]> {
  if (!pb.authStore.token) return []
  try {
    const lista: T[] = []
    let pagina = 1
    let mais = true
    while (mais) {
      const res = await pb.collection(colecao).getList<T>(pagina, 200, { sort })
      lista.push(...res.items)
      mais = pagina < res.totalPages
      pagina += 1
    }
    // Rede de segurança contra corrida de hidratação do authStore: refaz UMA vez.
    if (lista.length === 0 && pb.authStore.token) {
      const res = await pb.collection(colecao).getList<T>(1, 200, { sort })
      return res.items
    }
    return lista
  } catch {
    return []
  }
}

export async function listarCClassTribNfse(): Promise<CClassTribNfse[]> {
  return listarColecao<CClassTribNfse>(COLECAO_CCLASS, 'codigo')
}

export async function listarItensLc116Nbs(): Promise<ItemLc116Nbs[]> {
  return listarColecao<ItemLc116Nbs>(COLECAO_ITENS, 'item_lc116,subitem_nbs')
}

export async function listarReducoesServicosLc214(): Promise<ReducaoServicosLc214[]> {
  return listarColecao<ReducaoServicosLc214>(COLECAO_REDUCOES, 'reducao,descricao_servico')
}

export async function listarParametrosServicosReforma(): Promise<ParametroAno[]> {
  const linhas = await listarColecao<ParametroAno & { marca?: string; observacao?: string }>(
    COLECAO_PARAMETROS,
    'ano',
  )
  if (linhas.length > 0) {
    return linhas.map((l) => ({
      ano: Number(l.ano),
      cbs: Number(l.cbs ?? 0),
      ibs: Number(l.ibs ?? 0),
      icms_iss_pct: Number(l.icms_iss_pct ?? 0),
      marca: (l.marca ?? 'CONFIRMADO') as MarcaConfianca,
      observacao: l.observacao,
    }))
  }
  return PARAMETROS_PADRAO
}

export interface CClassTribNfse {
  id: string
  cst_pai: string
  cst_descricao: string
  codigo: string
  nome_resumido: string
  descricao_completa: string
  reducao_ibs: number
  reducao_cbs: number
  base_legal: string
  doc_nfe: boolean
  doc_nfce: boolean
  doc_nfse: boolean
  doc_cte: boolean
  vigente_ate?: string
  link_norma: string
  marca: MarcaConfianca
}

export type ReducaoServicosLc214 = {
  id: string
  reducao: number
  descricao_servico: string
  cclass_trib_vinculados: string
  condicao: string
  artigo: string
  seguranca: SegurancaFicha
  qtd_servicos_tabela?: number
  marca_validar?: boolean
}

export interface BuscaServicosResultado {
  itens: ItemLc116Nbs[]
  termoNormalizado: string
}

/** Normaliza código NBS/item LC 116 para busca (mantém pontos e dígitos). */
export function normalizarCodigo(termo: string): string {
  return termo
    .trim()
    .replace(/\s+/g, '')
    .replace(/[^0-9.]/g, '')
}

/**
 * Busca itens por item LC 116, subitem NBS, descrição ou chaves (CNAE/item).
 * O termo é tratado como conjunção de palavras normalizadas — cada palavra
 * digitada precisa casar em algum ponto do alvo da ficha, em qualquer ordem.
 */
export async function buscarItensServicos(termo: string): Promise<BuscaServicosResultado> {
  const itens = await listarItensLc116Nbs()
  const palavras = normalizarParaBusca(termo)
    .split(' ')
    .filter((p) => p.length > 0)
  if (palavras.length === 0) return { itens: [], termoNormalizado: '' }
  const termoNormalizado = palavras.join(' ')

  const alvoDe = (item: ItemLc116Nbs): string =>
    normalizarParaBusca(
      [item.item_lc116, item.subitem_nbs, item.descricao, item.chaves_busca, item.tratamento]
        .filter(Boolean)
        .join(' '),
    )

  const casados = itens.filter((item) => {
    const alvo = alvoDe(item)
    return palavras.every((parte) => alvo.includes(parte))
  })
  return { itens: casados, termoNormalizado }
}
