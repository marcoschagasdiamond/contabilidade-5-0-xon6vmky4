/**
 * Utilitários da Base de Casos Práticos da Reforma Tributária:
 * parser CSV/XLSX client-side, validação por linha e cálculo de prioridade.
 *
 * A planilha é a ÚNICA fonte de dados — nada é embutido em código (regra do
 * recurso). O arquivo anexado pelo usuário (CSV, separador ";") entra pela
 * tela de importação; este módulo nunca contém casos "de fábrica".
 *
 * XLSX (.xlsx, que é um ZIP de XMLs) é lido com parser mínimo próprio,
 * apoiado em extrairXmlsDeZip (src/lib/zipReader.ts) — sem dependências.
 */
import type { CasoReforma, TipoImpacto } from '@/types/casoReforma'
import { extrairXmlsDeZip } from '@/lib/zipReader'

export interface LinhaRejeitada {
  linha: number
  motivo: string
}

export interface ResultadoParse {
  casos: CasoReforma[]
  rejeitados: LinhaRejeitada[]
  colunasFaltantes: string[]
}

export interface ResumoImportacao {
  novos: number
  atualizados: number
  rejeitados: number
}

/** Colunas obrigatórias (cabeçalhos aceitos, com/sem acento, maiúsc/minúsc). */
export const COLUNAS_OBRIGATORIAS = ['id_caso', 'titulo'] as const

/** Normaliza cabeçalho: minúsculas, sem acentos, espaços → underline. */
export function normalizarCabecalho(h: string): string {
  return (h || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, '_')
    .replace(/[^\w]/g, '')
}

const MAPA_CAMPOS: Record<string, keyof CasoReforma> = {
  id_caso: 'id_caso',
  idcaso: 'id_caso',
  bloco_tematico: 'bloco_tematico',
  blocotematico: 'bloco_tematico',
  tributos_afetados: 'tributos_afetados',
  tributosafetados: 'tributos_afetados',
  tipo_operacao: 'tipo_operacao',
  tipooperacao: 'tipo_operacao',
  regime_contribuinte: 'regime_contribuinte',
  regimecontribuinte: 'regime_contribuinte',
  setor: 'setor',
  titulo: 'titulo',
  situacao: 'situacao',
  questao_central: 'questao_central',
  questaoconcentral: 'questao_central',
  questao_central_: 'questao_central',
  tratamento_entendimento: 'tratamento_entendimento',
  tratamentoentendimento: 'tratamento_entendimento',
  fundamentacao_normativa: 'fundamentacao_normativa',
  fundamentacaonormativa: 'fundamentacao_normativa',
  impacto: 'impacto',
  risco: 'risco',
  esforco: 'esforco',
  prioridade: 'prioridade',
  acao_necessaria: 'acao_necessaria',
  acaonecessaria: 'acao_necessaria',
  area_responsavel: 'area_responsavel',
  arearesponsavel: 'area_responsavel',
  prazo: 'prazo',
  observacoes_lacunas: 'observacoes_lacunas',
  observacoeslacunas: 'observacoes_lacunas',
}

/**
 * Tipo de impacto derivado do texto do caso (usado como filtro combinável).
 * Regra declarada no recurso: Redução de Carga / Aumento de Carga / Impacto Misto.
 */
export function derivarTipoImpacto(
  caso: Pick<CasoReforma, 'impacto' | 'titulo' | 'situacao' | 'tratamento_entendimento'>,
): TipoImpacto {
  const texto = [caso.titulo, caso.situacao, caso.tratamento_entendimento].join(' ').toLowerCase()
  const reduz =
    /redu(ç|c)(ã|a)o|economia|benef(í|i)cio|isen(ç|c)(ã|a)o|cr(é|e)dito|recuperar|exen(ç|c)(ã|a)o|desonera/.test(
      texto,
    )
  const aumenta = /aumento|agrav|majora|reajuste|penalid|risco fiscal|autua(ç|c)(ã|a)o|onera/.test(
    texto,
  )
  if (reduz && aumenta) return 'misto'
  if (aumenta) return 'aumento'
  if (reduz) return 'reducao'
  return 'misto'
}

/** P1 = Impacto Alto + Risco Alto; P2 = Impacto Alto + Risco Médio; P3 = demais. */
export function calcularPrioridade(impacto: string, risco: string): string {
  const imp = normalizarCabecalho(impacto)
  const risc = normalizarCabecalho(risco)
  if (imp === 'alto' && risc === 'alto') return 'P1'
  if (imp === 'alto' && risc === 'medio') return 'P2'
  return 'P3'
}

function limpar(v: unknown): string {
  if (v === null || v === undefined) return ''
  return String(v).trim()
}

function normalizarNivel(v: string): string {
  const s = normalizarCabecalho(v)
  if (s === 'alto' || s === 'high') return 'Alto'
  if (s === 'medio' || s === 'medium') return 'Médio'
  if (s === 'baixo' || s === 'low') return 'Baixo'
  return ''
}

/** Converte uma linha crua (objeto cabeçalho → valor) em CasoReforma validado. */
export function linhaParaCaso(
  linha: Record<string, unknown>,
  numeroLinha: number,
): { caso?: CasoReforma; motivo?: string } {
  const colunas: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(linha)) {
    const campo = MAPA_CAMPOS[normalizarCabecalho(k)]
    if (campo) colunas[campo] = v
  }

  const idCaso = limpar(colunas.id_caso)
  if (!idCaso) return { motivo: 'id_caso vazio' }
  const titulo = limpar(colunas.titulo)
  if (!titulo) return { motivo: 'titulo vazio' }

  const impacto = normalizarNivel(limpar(colunas.impacto))
  const risco = normalizarNivel(limpar(colunas.risco))
  const esforco = normalizarNivel(limpar(colunas.esforco))

  let prioridade = limpar(colunas.prioridade).toUpperCase()
  if (!prioridade || prioridade === '0') prioridade = calcularPrioridade(impacto, risco)

  return {
    caso: {
      id: '',
      id_caso: idCaso,
      bloco_tematico: limpar(colunas.bloco_tematico),
      tributos_afetados: limpar(colunas.tributos_afetados),
      tipo_operacao: limpar(colunas.tipo_operacao),
      regime_contribuinte: limpar(colunas.regime_contribuinte),
      setor: limpar(colunas.setor),
      titulo,
      situacao: limpar(colunas.situacao),
      questao_central: limpar(colunas.questao_central),
      tratamento_entendimento: limpar(colunas.tratamento_entendimento),
      fundamentacao_normativa: limpar(colunas.fundamentacao_normativa),
      impacto: (impacto || null) as CasoReforma['impacto'],
      risco: (risco || null) as CasoReforma['risco'],
      esforco: (esforco || null) as CasoReforma['esforco'],
      prioridade,
      acao_necessaria: limpar(colunas.acao_necessaria),
      area_responsavel: limpar(colunas.area_responsavel),
      prazo: limpar(colunas.prazo),
      observacoes_lacunas: limpar(colunas.observacoes_lacunas),
      tipo_impacto: derivarTipoImpacto({
        impacto: (impacto || null) as CasoReforma['impacto'],
        titulo,
        situacao: limpar(colunas.situacao),
        tratamento_entendimento: limpar(colunas.tratamento_entendimento),
      }),
    },
  }
}

/** Faz o parse do arquivo (CSV com ; ou , — XLSX via parser ZIP mínimo). */
export async function parseArquivoCasos(file: File): Promise<ResultadoParse> {
  const nome = file.name.toLowerCase()
  let linhas: Array<Record<string, unknown>> = []

  if (nome.endsWith('.xlsx')) {
    linhas = await parseXlsxMinimo(file)
  } else {
    const texto = await file.text()
    linhas = parseCsv(texto)
  }

  const casos: CasoReforma[] = []
  const rejeitados: LinhaRejeitada[] = []
  let colunasFaltantes: string[] = []

  linhas.forEach((linha, idx) => {
    const n = idx + 2 // +2: linha 1 é o cabeçalho
    const { caso, motivo } = linhaParaCaso(linha, n)
    if (!caso) {
      rejeitados.push({ linha: n, motivo: motivo || 'linha inválida' })
      return
    }
    casos.push(caso)
  })

  // Validação de colunas obrigatórias: se nem id_caso nem titulo existirem no
  // cabeçalho, tudo é rejeitado com relatório claro.
  const cabecalhos = linhas.length > 0 ? Object.keys(linhas[0]).map(normalizarCabecalho) : []
  const faltam = COLUNAS_OBRIGATORIAS.filter((c) => !cabecalhos.includes(normalizarCabecalho(c)))
  if (faltam.length > 0) {
    return { casos: [], rejeitados, colunasFaltantes: faltam }
  }

  return { casos, rejeitados, colunasFaltantes: [] }
}

/**
 * Parser CSV simples (sem dependências): suporta separador ; ou ,, aspas
 * duplas ("..."""" para escape) e quebras de linha dentro de aspas.
 */
export function parseCsv(texto: string): Array<Record<string, unknown>> {
  const sep = detectarSeparador(texto)
  const linhas: string[][] = []
  let campo = ''
  let linha: string[] = []
  let dentroAspas = false

  for (let i = 0; i < texto.length; i++) {
    const ch = texto[i]
    if (dentroAspas) {
      if (ch === '"') {
        if (texto[i + 1] === '"') {
          campo += '"'
          i++
        } else {
          dentroAspas = false
        }
      } else {
        campo += ch
      }
    } else if (ch === '"') {
      dentroAspas = true
    } else if (ch === sep) {
      linha.push(campo)
      campo = ''
    } else if (ch === '\n') {
      linha.push(campo)
      linhas.push(linha)
      campo = ''
      linha = []
    } else if (ch === '\r') {
      // ignora (tratado com \n)
    } else {
      campo += ch
    }
  }
  if (campo.length > 0 || linha.length > 0) {
    linha.push(campo)
    linhas.push(linha)
  }

  if (linhas.length === 0) return []
  const cabecalho = linhas[0].map(normalizarCabecalho)
  return linhas.slice(1).map((vals) => {
    const obj: Record<string, unknown> = {}
    cabecalho.forEach((h, i) => {
      if (h) obj[h] = vals[i] ?? ''
    })
    return obj
  })
}

function detectarSeparador(texto: string): string {
  const primeiraLinha = texto.split('\n')[0] || ''
  const pt = (primeiraLinha.match(/;/g) || []).length
  const vc = (primeiraLinha.match(/,/g) || []).length
  return pt >= vc ? ';' : ','
}

/* ------------------------------------------------------------------ */
/* Parser XLSX mínimo (.xlsx = ZIP de XMLs; sem dependências)          */
/* ------------------------------------------------------------------ */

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

/** Extrai as strings compartilhadas (células do tipo t="s") do sharedStrings.xml. */
function parseSharedStrings(xml: string): string[] {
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
function indiceColunaDoRef(ref: string): number {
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
  // preenche buracos (células vazias puladas) com ''
  return celulas.map((v) => v ?? '')
}

/**
 * Lê a primeira planilha de um .xlsx e devolve linhas como objetos
 * cabeçalho → valor (mesmo formato do parseCsv). Erro claro quando o
 * arquivo não é um XLSX válido.
 */
export async function parseXlsxMinimo(file: File): Promise<Array<Record<string, unknown>>> {
  const buffer = await file.arrayBuffer()
  let xmls
  try {
    xmls = await extrairXmlsDeZip(buffer)
  } catch (err) {
    throw new Error(
      err instanceof Error ? `Arquivo .xlsx ilegível: ${err.message}` : 'Arquivo .xlsx ilegível.',
    )
  }

  const sharedXml = xmls.find((e) => e.nome.toLowerCase().endsWith('sharedstrings.xml'))
  const shared = sharedXml ? parseSharedStrings(sharedXml.texto) : []

  const sheetXml =
    xmls.find((e) => /worksheets\/sheet1\.xml$/i.test(e.nome)) ||
    xmls.find((e) => /worksheets\/.*\.xml$/i.test(e.nome))
  if (!sheetXml) {
    throw new Error('O .xlsx não contém planilhas legíveis (xl/worksheets).')
  }

  const linhas: string[][] = []
  const reLinha = /<row[^>]*>([\s\S]*?)<\/row>/g
  let m: RegExpExecArray | null
  while ((m = reLinha.exec(sheetXml.texto))) {
    linhas.push(valoresDaLinha(m[1], shared))
  }
  if (linhas.length === 0) return []

  const cabecalho = linhas[0].map(normalizarCabecalho)
  return linhas.slice(1).map((vals) => {
    const obj: Record<string, unknown> = {}
    cabecalho.forEach((h, i) => {
      if (h) obj[h] = vals[i] ?? ''
    })
    return obj
  })
}
