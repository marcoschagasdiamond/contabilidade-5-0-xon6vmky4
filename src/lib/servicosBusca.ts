/**
 * Busca tolerante e sugestões da Consulta por código (módulo Serviços na
 * Reforma) — lógica pura, compartilhada pelo autocomplete e pela listagem.
 *
 * Casamento ignorando pontuação de código (pontos do item LC 116 / NBS),
 * acentos e caixa, via normalizarParaBusca de matrizArtigos.ts. Para CÓDIGOS,
 * o alvo é reduzido a dígitos: assim "103" acha "1.03", "015111523000" acha
 * "1.51.11.52-3.000" (se existisse) e "2000" lista todos os 2000xx.
 *
 * A base é PARCIAL por decisão do usuário (cclass_trib_nfse com 12 códigos e
 * itens_lc116_nbs com 4 linhas) — o estado vazio da Consulta lista o que
 * EXISTE para o usuário clicar, em vez de responder vazio em silêncio.
 */
import { normalizarParaBusca } from '@/services/matrizArtigos'
import type { ItemLc116Nbs } from '@/lib/servicosReforma'
import type { CClassTribNfse } from '@/services/servicosReforma'

/** Só dígitos, sem espaços nem pontuação — para comparar códigos. */
const soDigitos = (s: string): string => s.replace(/\D/g, '')

/**
 * Palavras do termo bruto normalizadas (conjunção: todas precisam casar em
 * algum campo). Igual ao padrão palavrasDeBusca de matrizArtigos.ts.
 */
export function palavrasServicos(termo: string): string[] {
  return normalizarParaBusca(termo)
    .split(' ')
    .filter((p) => p.length > 0)
}

/**
 * Casamento tolerante de UM termo com UM alvo:
 *  - código (termo essencialmente numérico): contém de dígitos — "103" casa
 *    com "1.03", "2000" casa com "200056" (busca parcial);
 *  - texto: palavra normalizada dentro do alvo normalizado (contém).
 */
function casaTermoComAlvo(termo: string, alvoNormalizado: string, alvoDigitos: string): boolean {
  const termoNorm = normalizarParaBusca(termo)
  if (!termoNorm) return false
  const termoDig = soDigitos(termoNorm)
  const termoSemEspaco = termoNorm.replace(/\s/g, '')
  const termoEDigito = termoSemEspaco.length > 0 && termoDig.length === termoSemEspaco.length
  if (termoEDigito) {
    return alvoDigitos.includes(termoDig)
  }
  return alvoNormalizado.includes(termoNorm)
}

/** Alvo de busca de um item LC 116 × NBS (campos concatenados + só-dígitos). */
export function alvoBuscaItem(item: ItemLc116Nbs): { texto: string; digitos: string } {
  const texto = normalizarParaBusca(
    [item.item_lc116, item.subitem_nbs, item.descricao, item.chaves_busca, item.cclass_trib]
      .filter(Boolean)
      .join(' '),
  )
  return {
    texto,
    digitos: soDigitos([item.item_lc116, item.subitem_nbs, item.cclass_trib].join(' ')),
  }
}

/** Alvo de busca de um cClassTrib (código, nome, descrição, CST pai). */
export function alvoBuscaCclass(c: CClassTribNfse): { texto: string; digitos: string } {
  return {
    texto: normalizarParaBusca(
      [c.codigo, c.nome_resumido, c.descricao_completa, c.cst_descricao, c.base_legal]
        .filter(Boolean)
        .join(' '),
    ),
    digitos: soDigitos(c.codigo),
  }
}

/**
 * Casamento tolerante de um termo digitado contra um alvo {texto, digitos} —
 * usado pelo autocomplete (sugerirServicos) e pelo filtro de fichas da Consulta.
 */
export function casaBuscaServicos(
  termoDigitado: string,
  alvo: { texto: string; digitos: string },
): boolean {
  const partes = palavrasServicos(termoDigitado)
  if (partes.length === 0) return false
  return partes.every((p) => casaTermoComAlvo(p, alvo.texto, alvo.digitos))
}

export type TipoSugestao = 'item_lc116' | 'nbs' | 'cclass_trib'

export interface SugestaoServico {
  /** Chave estável do item na lista (React key). */
  id: string
  tipo: TipoSugestao
  /** Rótulo curto da linha do dropdown (ex.: "Item 1.03 da LC 116 · NBS 01030100"). */
  rotulo: string
  /** Complemento em texto menor (descrição / nome do cClassTrib). */
  detalhe: string
  /** Termo a colocar na busca ao clicar — abre a ficha. */
  termoAbrir: string
}

/** Monta a sugestão clicável de um item da matriz LC 116 × NBS. */
function sugestaoDoItem(item: ItemLc116Nbs): SugestaoServico {
  const temNbs = !!item.subitem_nbs
  return {
    id: `item:${item.id}`,
    tipo: temNbs ? 'nbs' : 'item_lc116',
    rotulo: temNbs
      ? `NBS ${item.subitem_nbs} · item ${item.item_lc116}`
      : `Item ${item.item_lc116} da LC 116`,
    detalhe: item.descricao,
    termoAbrir: temNbs ? item.subitem_nbs : item.item_lc116,
  }
}

/** Monta a sugestão clicável de um cClassTrib. */
function sugestaoDoCclass(c: CClassTribNfse): SugestaoServico {
  return {
    id: `cclass:${c.id}`,
    tipo: 'cclass_trib',
    rotulo: `cClassTrib ${c.codigo} — ${c.nome_resumido}`,
    detalhe: c.descricao_completa,
    termoAbrir: c.codigo,
  }
}

/**
 * Sugestões para o dropdown do autocomplete: casa o termo contra itens LC 116,
 * subitens NBS e códigos cClassTrib. Ordem: códigos exatos/por prefixo de
 * dígitos primeiro, depois texto. Sem termo → [] (o chamador decide).
 */
export function sugerirServicos(
  termo: string,
  itens: ItemLc116Nbs[],
  cclass: CClassTribNfse[],
  limite = 8,
): SugestaoServico[] {
  const palavras = palavrasServicos(termo)
  if (palavras.length === 0) return []

  const casadosItens = itens.filter((item) => casaBuscaServicos(termo, alvoBuscaItem(item)))
  const casadosCclass = cclass.filter((c) => casaBuscaServicos(termo, alvoBuscaCclass(c)))

  // Exato em dígitos (ex.: "103" → 1.03; "200056") sobe para o topo.
  const termoDig = soDigitos(normalizarParaBusca(termo))
  const pontuar = (digitosAlvo: string): number => (digitosAlvo === termoDig ? 0 : 1)

  const sugestoes: Array<{ s: SugestaoServico; ordem: number }> = [
    ...casadosItens.map((item) => ({
      s: sugestaoDoItem(item),
      ordem: pontuar(soDigitos([item.item_lc116, item.subitem_nbs].join(' '))),
    })),
    ...casadosCclass.map((c) => ({
      s: sugestaoDoCclass(c),
      ordem: pontuar(soDigitos(c.codigo)),
    })),
  ]

  return sugestoes
    .sort((a, b) => a.ordem - b.ordem)
    .slice(0, limite)
    .map((x) => x.s)
}

/**
 * TODA a base como chips clicáveis (estado vazio da Consulta): itens LC 116 ×
 * NBS primeiro, depois os cClassTrib por código. `sugerirServicos('', …)`
 * devolve [] por contrato — a listagem completa é ESTA função.
 */
export function listarTodaBase(itens: ItemLc116Nbs[], cclass: CClassTribNfse[]): SugestaoServico[] {
  return [...itens.map(sugestaoDoItem), ...cclass.map(sugestaoDoCclass)]
}
