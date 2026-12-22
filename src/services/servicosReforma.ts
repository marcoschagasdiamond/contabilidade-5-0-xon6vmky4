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
 * PARSING TOLERANTE (bug v0.0.59x: campo inesperado derrubava a tela): toda
 * linha passa por normalização com COERÇÃO SEGURA — string/number/boolean/null
 * de qualquer formato viram os tipos do contrato, um registro malformado é
 * descartado (nunca joga exceção para o chamador) e um campo estranho vira
 * fallback ('' / 0 / false / marca VALIDAR) em vez de quebrar a renderização.
 *
 * A busca usa normalizarParaBusca/casaTermoBusca de matrizArtigos.ts
 * (minúsculas, sem diacríticos, palavras como conjunção) — regra pedida.
 */
import pb from '@/lib/pocketbase/client'
import { restaurarAuthStoreDoStorage, aguardarHidratacaoSessao } from '@/lib/sessaoPocketBase'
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

// ============================================================
// COERÇÃO SEGURA — nunca lança; campo inesperado vira fallback
// ============================================================

function textoSeguro(v: unknown): string {
  if (typeof v === 'string') return v
  if (v === null || v === undefined) return ''
  if (typeof v === 'number' && Number.isFinite(v)) return String(v)
  if (typeof v === 'boolean') return v ? 'true' : 'false'
  return ''
}

function numeroSeguro(v: unknown): number {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string') {
    let s = v.trim().replace(/\s/g, '')
    if (s === '') return 0
    // "1.234,56" (pt-BR com milhar) vira 1234.56; "0.9" permanece 0.9.
    if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.')
    const n = Number(s)
    if (Number.isFinite(n)) return n
  }
  return 0
}

function boolSeguro(v: unknown): boolean {
  return v === true || v === 'true' || v === 1 || v === '1'
}

const MARCAS_VALIDAS: MarcaConfianca[] = ['CONFIRMADO', 'VALIDAR']
const SEGURANCAS_VALIDAS: SegurancaFicha[] = [
  'lista_oficial',
  'conferir_condicao',
  'validar_contador',
  'regra_geral',
]

function marcaSegura(v: unknown): MarcaConfianca {
  return MARCAS_VALIDAS.includes(v as MarcaConfianca) ? (v as MarcaConfianca) : 'VALIDAR'
}

function segurancaSegura(v: unknown): SegurancaFicha {
  return SEGURANCAS_VALIDAS.includes(v as SegurancaFicha)
    ? (v as SegurancaFicha)
    : 'validar_contador'
}

function textoOuUndefined(v: unknown): string | undefined {
  const t = textoSeguro(v)
  return t === '' ? undefined : t
}

/** Normaliza uma linha crua do PocketBase para o contrato CClassTribNfse. */
function normalizarCClass(bruto: Record<string, unknown>, indice: number): CClassTribNfse {
  return {
    id: textoSeguro(bruto.id) || `cclass-sem-id-${indice}`,
    cst_pai: textoSeguro(bruto.cst_pai),
    cst_descricao: textoSeguro(bruto.cst_descricao),
    codigo: textoSeguro(bruto.codigo),
    nome_resumido: textoSeguro(bruto.nome_resumido),
    descricao_completa: textoSeguro(bruto.descricao_completa),
    reducao_ibs: numeroSeguro(bruto.reducao_ibs),
    reducao_cbs: numeroSeguro(bruto.reducao_cbs),
    base_legal: textoSeguro(bruto.base_legal),
    doc_nfe: boolSeguro(bruto.doc_nfe),
    doc_nfce: boolSeguro(bruto.doc_nfce),
    doc_nfse: boolSeguro(bruto.doc_nfse),
    doc_cte: boolSeguro(bruto.doc_cte),
    vigente_ate: textoOuUndefined(bruto.vigente_ate),
    link_norma: textoSeguro(bruto.link_norma),
    marca: marcaSegura(bruto.marca),
  }
}

/** Normaliza uma linha crua para o contrato ItemLc116Nbs. */
function normalizarItem(bruto: Record<string, unknown>, indice: number): ItemLc116Nbs {
  return {
    id: textoSeguro(bruto.id) || `item-sem-id-${indice}`,
    item_lc116: textoSeguro(bruto.item_lc116),
    subitem_nbs: textoSeguro(bruto.subitem_nbs),
    descricao: textoSeguro(bruto.descricao),
    cclass_trib: textoSeguro(bruto.cclass_trib),
    tratamento: textoSeguro(bruto.tratamento),
    reducao_ibs: numeroSeguro(bruto.reducao_ibs),
    reducao_cbs: numeroSeguro(bruto.reducao_cbs),
    ibs_efetivo_2026:
      bruto.ibs_efetivo_2026 == null ? undefined : numeroSeguro(bruto.ibs_efetivo_2026),
    cbs_efetivo_2027:
      bruto.cbs_efetivo_2027 == null ? undefined : numeroSeguro(bruto.cbs_efetivo_2027),
    seguranca: segurancaSegura(bruto.seguranca),
    condicao: textoSeguro(bruto.condicao),
    outros_cclass_possiveis: textoOuUndefined(bruto.outros_cclass_possiveis),
    local_incidencia_ibs: textoSeguro(bruto.local_incidencia_ibs),
    varia_por_nbs: boolSeguro(bruto.varia_por_nbs),
    base_legal: textoSeguro(bruto.base_legal),
    chaves_busca: textoOuUndefined(bruto.chaves_busca),
  }
}

/** Normaliza uma linha crua para o contrato ReducaoServicosLc214. */
function normalizarReducao(bruto: Record<string, unknown>, indice: number): ReducaoServicosLc214 {
  return {
    id: textoSeguro(bruto.id) || `reducao-sem-id-${indice}`,
    reducao: numeroSeguro(bruto.reducao),
    descricao_servico: textoSeguro(bruto.descricao_servico),
    cclass_trib_vinculados: textoSeguro(bruto.cclass_trib_vinculados),
    condicao: textoSeguro(bruto.condicao),
    artigo: textoSeguro(bruto.artigo),
    seguranca: segurancaSegura(bruto.seguranca),
    qtd_servicos_tabela:
      bruto.qtd_servicos_tabela == null ? undefined : numeroSeguro(bruto.qtd_servicos_tabela),
    marca_validar: bruto.marca_validar == null ? undefined : boolSeguro(bruto.marca_validar),
  }
}

/** Mapa com try/catch POR ITEM: registro malformado é descartado, não derruba. */
function normalizarLista<T>(
  brutos: Record<string, unknown>[],
  normalizar: (bruto: Record<string, unknown>, indice: number) => T,
): T[] {
  const lista: T[] = []
  brutos.forEach((bruto, indice) => {
    try {
      lista.push(normalizar(bruto ?? {}, indice))
    } catch (e) {
      console.warn(
        `[servicosReforma] Registro ${indice} da coleção descartado por formato inesperado:`,
        e,
      )
    }
  })
  return lista
}

async function listarColecao(colecao: string, sort: string): Promise<Record<string, unknown>[]> {
  // CORTE CEDO com restauração de sessão (bug v0.0.60x: guard enxergava a
  // sessão mas o authStore do PocketBase estava vazio e as requisições nem
  // saíam do navegador). Se o authStore está sem token mas o localStorage tem
  // a sessão persistida do SDK, recoloca token+model no authStore ANTES de
  // desistir — e se ainda não houver nada, espera a hidratação uma vez.
  if (!pb.authStore.token) {
    if (!restaurarAuthStoreDoStorage()) {
      await aguardarHidratacaoSessao()
      if (!restaurarAuthStoreDoStorage()) return []
    }
    if (!pb.authStore.token) return []
  }
  try {
    const lista: Record<string, unknown>[] = []
    let pagina = 1
    let mais = true
    while (mais) {
      const res = await pb.collection(colecao).getList<Record<string, unknown>>(pagina, 200, {
        sort,
      })
      lista.push(...(Array.isArray(res.items) ? res.items : []))
      mais = pagina < res.totalPages
      pagina += 1
    }
    // Rede de segurança contra corrida de hidratação do authStore: refaz UMA vez.
    if (lista.length === 0 && pb.authStore.token) {
      const res = await pb.collection(colecao).getList<Record<string, unknown>>(1, 200, { sort })
      return Array.isArray(res.items) ? res.items : []
    }
    return lista
  } catch (e) {
    console.warn(`[servicosReforma] Falha ao listar ${colecao}:`, e)
    return []
  }
}

export async function listarCClassTribNfse(): Promise<CClassTribNfse[]> {
  const brutos = await listarColecao(COLECAO_CCLASS, 'codigo')
  return normalizarLista(brutos, normalizarCClass)
}

export async function listarItensLc116Nbs(): Promise<ItemLc116Nbs[]> {
  const brutos = await listarColecao(COLECAO_ITENS, 'item_lc116,subitem_nbs')
  return normalizarLista(brutos, normalizarItem)
}

export async function listarReducoesServicosLc214(): Promise<ReducaoServicosLc214[]> {
  const brutos = await listarColecao(COLECAO_REDUCOES, 'reducao,descricao_servico')
  return normalizarLista(brutos, normalizarReducao)
}

export async function listarParametrosServicosReforma(): Promise<ParametroAno[]> {
  const brutos = await listarColecao(COLECAO_PARAMETROS, 'ano')
  const linhas = normalizarLista(
    brutos,
    (b, i): ParametroAno => ({
      ano: numeroSeguro(b.ano),
      cbs: numeroSeguro(b.cbs),
      ibs: numeroSeguro(b.ibs),
      icms_iss_pct: numeroSeguro(b.icms_iss_pct),
      marca: marcaSegura(b.marca),
      observacao: textoOuUndefined(b.observacao),
    }),
  ).filter((l) => Number.isFinite(l.ano) && l.ano > 0)
  if (linhas.length > 0) {
    return linhas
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
