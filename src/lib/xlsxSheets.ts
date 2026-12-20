/**
 * Leitor de abas de planilhas .xlsx POR NOME (client-side, sem dependências).
 *
 * Diferente do parser mínimo de casosReformaImportacao (que lê apenas a
 * primeira planilha do arquivo), este módulo resolve o mapa do workbook.xml
 * (nome da aba → arquivo xl/worksheets/sheetN.xml, via workbook.xml.rels) e
 * devolve TODAS as abas — necessário para comparativos cuja aba de interesse
 * não é a primeira, como "Simples × Regime Regular" da planilha "Simples
 * Nacional na Reforma Tributária 2027".
 *
 * Módulo genérico: nada aqui conhece o domínio da reforma. O .xlsx é um ZIP
 * de XMLs, aberto com extrairXmlsDeZip (src/lib/zipReader.ts).
 */
import { extrairXmlsDeZip } from '@/lib/zipReader'

export interface AbaXlsx {
  /** Nome da aba como está no workbook.xml (ex.: "Simples × Regime Regular"). */
  nome: string
  /** Linhas em células por posição (buracos de células puladas viram ''). */
  linhas: string[][]
}

function decodificarEntidadesXml(s: string): string {
  return s
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
}

/** Extrai as strings compartilhadas (células t="s") do sharedStrings.xml. */
export function parseSharedStringsXml(xml: string): string[] {
  const saida: string[] = []
  const reSi = /<si[^>]*>([\s\S]*?)<\/si>/g
  let m: RegExpExecArray | null
  while ((m = reSi.exec(xml))) {
    const textos = [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map((t) => t[1])
    saida.push(decodificarEntidadesXml(textos.join('')))
  }
  return saida
}

/** "C7" → 2 (índice 0-based da coluna). */
export function indiceColunaDoRef(ref: string): number {
  const letras = ref.match(/^[A-Z]+/)?.[0] || 'A'
  let n = 0
  for (const ch of letras) n = n * 26 + (ch.charCodeAt(0) - 64)
  return n - 1
}

/** Converte as células de uma <row> em array de valores por posição. */
function valoresDaLinha(xmlLinha: string, shared: string[]): string[] {
  const celulas: string[] = []
  const reCelula = /<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g
  let mc: RegExpExecArray | null
  while ((mc = reCelula.exec(xmlLinha))) {
    const attrs = mc[1] || ''
    const conteudo = mc[2] || ''
    const ref = attrs.match(/r="([^"]+)"/)?.[1] || ''
    const tipo = attrs.match(/t="([^"]+)"/)?.[1] || ''
    let valor = ''
    if (tipo === 'inlineStr') {
      valor = [...conteudo.matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)]
        .map((t) => decodificarEntidadesXml(t[1]))
        .join('')
    } else {
      const v = conteudo.match(/<v[^>]*>([\s\S]*?)<\/v>/)?.[1] ?? ''
      valor = tipo === 's' ? (shared[Number(v)] ?? '') : decodificarEntidadesXml(v)
    }
    const idx = ref ? indiceColunaDoRef(ref) : celulas.length
    celulas[idx] = valor
  }
  return celulas.map((v) => v ?? '')
}

/** Aba declarada no workbook.xml: nome de exibição + arquivo dentro do ZIP. */
interface DeclaracaoAba {
  nome: string
  arquivo: string
}

/**
 * Resolve o mapa nome → arquivo: workbook.xml declara as abas na ordem do
 * livro, e workbook.xml.rels aponta cada r:id para o arquivo da worksheet.
 * Sem workbook.xml (arquivo incomum), volta para as worksheets na ordem do ZIP.
 */
function resolverMapaAbas(xmls: Array<{ nome: string; texto: string }>): DeclaracaoAba[] {
  const workbook = xmls.find((e) => /xl\/workbook\.xml$/i.test(e.nome))
  const rels = xmls.find((e) => /workbook\.xml\.rels$/i.test(e.nome))

  if (!workbook) {
    return xmls
      .filter((e) => /xl\/worksheets\/[^/]+\.xml$/i.test(e.nome))
      .map((e, i) => ({ nome: `Planilha ${i + 1}`, arquivo: e.nome }))
  }

  const mapaRels = new Map<string, string>()
  if (rels) {
    const reRel = /<Relationship\b[^>]*>/g
    let mr: RegExpExecArray | null
    while ((mr = reRel.exec(rels.texto))) {
      const id = mr[0].match(/Id="([^"]+)"/)?.[1]
      const alvo = mr[0].match(/Target="([^"]+)"/)?.[1]
      if (id && alvo) mapaRels.set(id, alvo)
    }
  }

  const abas: DeclaracaoAba[] = []
  const reSheet = /<sheet\b[^>]*>/g
  let ms: RegExpExecArray | null
  while ((ms = reSheet.exec(workbook.texto))) {
    const nome = ms[0].match(/name="([^"]+)"/)?.[1]
    const rid = ms[0].match(/r:id="([^"]+)"/)?.[1]
    if (!nome || !rid) continue
    const alvo = mapaRels.get(rid)
    if (!alvo) continue
    // Target vem como "worksheets/sheet1.xml", "/xl/worksheets/sheet1.xml" ou
    // "xl/worksheets/sheet1.xml" — normaliza para o caminho dentro do ZIP.
    const arquivo = alvo.replace(/^\/?(xl\/)?/i, 'xl/')
    abas.push({ nome: decodificarEntidadesXml(nome), arquivo })
  }
  return abas
}

/**
 * Extrai TODAS as abas de um .xlsx (buffer), na ordem do workbook, com as
 * linhas em células por posição. Erro claro quando o arquivo não é um ZIP
 * com planilhas legíveis.
 */
export async function extrairAbasXlsx(buffer: ArrayBuffer): Promise<AbaXlsx[]> {
  const xmls = await extrairXmlsDeZip(buffer)

  const sharedXml = xmls.find((e) => /sharedstrings\.xml$/i.test(e.nome))
  const shared = sharedXml ? parseSharedStringsXml(sharedXml.texto) : []

  const abas: AbaXlsx[] = []
  for (const decl of resolverMapaAbas(xmls)) {
    const xmlAba = xmls.find((e) => e.nome.toLowerCase().endsWith(decl.arquivo.toLowerCase()))
    if (!xmlAba) continue
    const linhas: string[][] = []
    const reLinha = /<row[^>]*>([\s\S]*?)<\/row>/g
    let m: RegExpExecArray | null
    while ((m = reLinha.exec(xmlAba.texto))) {
      linhas.push(valoresDaLinha(m[1], shared))
    }
    abas.push({ nome: decl.nome, linhas })
  }
  return abas
}

/**
 * Normaliza o nome de uma aba para comparação: minúsculas, sem acentos,
 * "×" → "x", espaços colapsados — para que "Simples × Regime Regular" e
 * "simples x regime regular" casem.
 */
export function normalizarNomeAba(nome: string): string {
  return (nome || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/×/g, 'x')
    .replace(/\s+/g, ' ')
}

/**
 * Localiza uma aba pelo nome (ou por conter/estar contida no nome buscado).
 * Útil para achar a aba de comparativo sem depender do nome exato do arquivo.
 */
export function encontrarAbaPorNome(abas: AbaXlsx[], alvo: string): AbaXlsx | undefined {
  const nAlvo = normalizarNomeAba(alvo)
  if (!nAlvo) return undefined
  return (
    abas.find((a) => normalizarNomeAba(a.nome) === nAlvo) ??
    abas.find(
      (a) => normalizarNomeAba(a.nome).includes(nAlvo) || nAlvo.includes(normalizarNomeAba(a.nome)),
    )
  )
}

/**
 * Converte as linhas de uma aba em objetos cabeçalho → valor (1ª linha é o
 * cabeçalho, usado cru — sem normalização de domínio; cabe ao chamador mapear).
 */
export function linhasComoObjetos(aba: AbaXlsx): Array<Record<string, string>> {
  if (aba.linhas.length === 0) return []
  const cabecalho = aba.linhas[0].map((c) => c.trim())
  return aba.linhas.slice(1).map((vals) => {
    const obj: Record<string, string> = {}
    cabecalho.forEach((h, i) => {
      if (h) obj[h] = vals[i] ?? ''
    })
    return obj
  })
}
