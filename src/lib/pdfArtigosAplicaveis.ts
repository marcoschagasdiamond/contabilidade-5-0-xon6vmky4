import type { jsPDF } from 'jspdf'
import type { ArtigoMatriz } from '@/types/matrizArtigos'
import { cruzarArtigosComPerfil, type PerfilEmpresaParaArtigos } from '@/lib/artigosAplicaveis'
import { rotuloSelo } from '@/services/matrizArtigos'

/**
 * Seção 07 — ARTIGOS APLICÁVEIS do PDF do Relatório Consolidado
 * (/diagnostico-relatorio). Reproduz no PDF EXATAMENTE a mesma lista da aba
 * "07. Artigos Aplicáveis" da tela: mesmo cruzamento (cruzarArtigosComPerfil,
 * v0.0.514), mesmos campos por artigo e o MESMO estado vazio inteligente.
 *
 * FIDELIDADE TELA ↔ PDF: a medição de altura e o desenho compartilham o MESMO
 * layout (calcularLayoutCard) — splitTextToSize não desenha nada, então medir
 * com o documento real é seguro e o card nunca quebra no meio (o loop decide a
 * quebra de página ANTES de desenhar, com a altura exata).
 */

// Cores Diamond Group — MESMA PALETA de pdfRelatoriosDiagnosticos.ts
const COR_NAVY = [7, 19, 43] as const // #07132B
const COR_GOLD = [212, 175, 55] as const // #D4AF37
const COR_TEXTO = [30, 41, 59] as const // slate-800
const COR_MUTED = [100, 116, 139] as const // slate-500
const COR_BG_LIGHT = [248, 250, 252] as const // slate-50
const COR_BORDA = [226, 232, 240] as const // slate-200
const COR_AMBER = [180, 83, 9] as const // amber-700

const RODAPE =
  'Documento gerado automaticamente a partir da matriz de artigos da Reforma Tributária (LC 214/2025). Conferir sempre a redação vigente no texto oficial.'

// Incrementos tipográficos compartilhados entre medição e desenho (mm)
const ESP_ROTULO = 3.4 // baseline do rótulo → primeira linha do texto
const ESP_LINHA = 3 // entre linhas de texto corrido 6.8pt
const ESP_LINHA_EX = 3.2 // entre linhas do exemplo numérico
const ESP_CAB = 3.6 // entre linhas do cabeçalho 7.6pt
const ESP_SUBCAB = 3 // entre linhas do subtítulo 6.6pt

export type PerfilArtigosParaPdf = PerfilEmpresaParaArtigos

export interface OpcoesSecaoArtigosPdf {
  /** true quando a leitura da matriz_artigos ainda não terminou na página. */
  carregando?: boolean
}

interface LayoutCardArtigo {
  altura: number
  linhasCab: string[]
  subCab: string[]
  linhasExpl: string[]
  linhasVigencia: string[]
  linhasPratica: string[]
  linhasExemplo: string[]
  linhasAtencao: string[]
  linhaNorma: string | null
}

/** Faixa de vigência formatada: "2026–2033", "2026" ou "—". */
function faixaVigencia(artigo: ArtigoMatriz): string {
  const anos = [...(artigo.vigencia_anos ?? [])].sort((a, b) => a - b)
  if (anos.length === 0) return '—'
  return anos[0] === anos[anos.length - 1] ? `${anos[0]}` : `${anos[0]}–${anos[anos.length - 1]}`
}

/**
 * Calcula TODAS as quebras de linha e a altura total do card SEM desenhar
 * (splitTextToSize é medição pura). O desenho consome exatamente este layout,
 * então medição e desenho nunca divergem.
 */
function calcularLayoutCard(doc: jsPDF, artigo: ArtigoMatriz, largura: number): LayoutCardArtigo {
  const pad = 4
  const larguraTexto = largura - pad * 2

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.6)
  const linhasCab = doc.splitTextToSize(
    `${artigo.lei} • ${artigo.numero_artigo} — ${artigo.tema}`,
    larguraTexto,
  ) as string[]
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.6)
  const subCab = artigo.titulo ? (doc.splitTextToSize(artigo.titulo, larguraTexto) as string[]) : []

  doc.setFontSize(6.8)
  const linhasExpl = doc.splitTextToSize(artigo.explicacao_simples || '—', larguraTexto) as string[]

  const selos = artigo.selos ?? { perfil: [], regimes: [], setores: [] }
  const linhaSelos =
    [
      (selos.perfil ?? []).length > 0
        ? `Perfil: ${(selos.perfil ?? []).map(rotuloSelo).join(', ')}`
        : null,
      (selos.regimes ?? []).length > 0
        ? `Regime: ${(selos.regimes ?? []).map(rotuloSelo).join(', ')}`
        : null,
      (selos.setores ?? []).length > 0
        ? `Setor: ${(selos.setores ?? []).map(rotuloSelo).join(', ')}`
        : null,
    ]
      .filter(Boolean)
      .join('  •  ') || '—'
  const linhasVigencia = doc.splitTextToSize(
    `Vale a partir de ${faixaVigencia(artigo)} • Selos: ${linhaSelos}`,
    larguraTexto,
  ) as string[]

  const linhasPratica = doc.splitTextToSize(artigo.na_pratica || '—', larguraTexto) as string[]
  const linhasExemplo = doc.splitTextToSize(
    artigo.exemplo_numerico || '—',
    larguraTexto,
  ) as string[]
  const linhasAtencao = doc.splitTextToSize(artigo.pontos_atencao || '—', larguraTexto) as string[]
  const linhaNorma = artigo.norma_relacionada
    ? `Ficha relacionada na legislação: ${artigo.norma_relacionada} (consulte a aba Legislação da plataforma)`
    : null

  // Altura = mesmos incrementos que o desenho efetivo consome, na mesma ordem.
  let altura = 5 + 2 * pad // topo interno + rodapé interno do card
  altura += linhasCab.length * ESP_CAB + subCab.length * ESP_SUBCAB
  altura += 1 + (ESP_ROTULO + linhasExpl.length * ESP_LINHA + 1) // explicação
  altura += 1 + ESP_ROTULO + linhasVigencia.length * ESP_LINHA_EX // vigência+selos
  altura += 1 + (ESP_ROTULO + linhasPratica.length * ESP_LINHA + 1) // na prática
  altura += 0.5 + ESP_ROTULO + linhasExemplo.length * ESP_LINHA_EX + 1.4 // exemplo
  altura += 1 + ESP_ROTULO + linhasAtencao.length * ESP_LINHA // pontos de atenção
  if (linhaNorma) altura += 1.5 + 2.6

  return {
    altura,
    linhasCab,
    subCab,
    linhasExpl,
    linhasVigencia,
    linhasPratica,
    linhasExemplo,
    linhasAtencao,
    linhaNorma,
  }
}

/**
 * Desenha UM artigo completo (card com tarja gold) e devolve a altura consumida.
 * Nunca quebra no meio: o chamador mede com calcularLayoutCard antes.
 */
function desenharCardArtigoPdf(
  doc: jsPDF,
  artigo: ArtigoMatriz,
  x: number,
  y: number,
  largura: number,
): number {
  const layout = calcularLayoutCard(doc, artigo, largura)
  const pad = 4
  const larguraTexto = largura - pad * 2

  // Fundo do card + tarja lateral gold
  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(COR_BORDA[0], COR_BORDA[1], COR_BORDA[2])
  doc.roundedRect(x, y, largura, layout.altura, 1.5, 1.5, 'FD')
  doc.setFillColor(COR_GOLD[0], COR_GOLD[1], COR_GOLD[2])
  doc.roundedRect(x, y, 1.8, layout.altura, 0.8, 0.8, 'F')

  let cy = y + 5
  const ix = x + pad + 1.8

  // Cabeçalho
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.6)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  for (const linha of layout.linhasCab) {
    doc.text(linha, ix, cy)
    cy += ESP_CAB
  }
  if (layout.subCab.length > 0) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.6)
    doc.setTextColor(COR_MUTED[0], COR_MUTED[1], COR_MUTED[2])
    for (const linha of layout.subCab) {
      doc.text(linha, ix, cy)
      cy += ESP_SUBCAB
    }
  }

  // Explicação simples
  cy += 1
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  doc.text('Explicação simples', ix, cy)
  cy += ESP_ROTULO
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  doc.setTextColor(COR_TEXTO[0], COR_TEXTO[1], COR_TEXTO[2])
  for (const linha of layout.linhasExpl) {
    doc.text(linha, ix, cy)
    cy += ESP_LINHA
  }
  cy += 1

  // Vigência + selos
  cy += 1
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  doc.text('Vigência', ix, cy)
  cy += ESP_ROTULO
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  doc.setTextColor(COR_TEXTO[0], COR_TEXTO[1], COR_TEXTO[2])
  for (const linha of layout.linhasVigencia) {
    doc.text(linha, ix, cy)
    cy += ESP_LINHA_EX
  }

  // Na prática
  cy += 1
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  doc.text('Na prática', ix, cy)
  cy += ESP_ROTULO
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  doc.setTextColor(COR_TEXTO[0], COR_TEXTO[1], COR_TEXTO[2])
  for (const linha of layout.linhasPratica) {
    doc.text(linha, ix, cy)
    cy += ESP_LINHA
  }
  cy += 1

  // Exemplo numérico (destaque com fundo)
  cy += 0.5
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  doc.text('Exemplo numérico', ix, cy)
  cy += ESP_ROTULO
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  doc.setTextColor(COR_TEXTO[0], COR_TEXTO[1], COR_TEXTO[2])
  const hFundoExemplo = layout.linhasExemplo.length * ESP_LINHA_EX + 2.4
  doc.setFillColor(COR_BG_LIGHT[0], COR_BG_LIGHT[1], COR_BG_LIGHT[2])
  doc.roundedRect(ix - 1, cy - 2.8, larguraTexto + 2, hFundoExemplo, 1, 1, 'F')
  for (const linha of layout.linhasExemplo) {
    doc.text(linha, ix, cy)
    cy += ESP_LINHA_EX
  }
  cy += 1.4

  // Pontos de atenção (destaque âmbar)
  cy += 1
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7)
  doc.setTextColor(COR_AMBER[0], COR_AMBER[1], COR_AMBER[2])
  doc.text('Pontos de atenção', ix, cy)
  cy += ESP_ROTULO
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  doc.setTextColor(COR_TEXTO[0], COR_TEXTO[1], COR_TEXTO[2])
  for (const linha of layout.linhasAtencao) {
    doc.text(linha, ix, cy)
    cy += ESP_LINHA
  }

  // Norma relacionada — sem link no PDF (papel não clica): só menção textual
  if (layout.linhaNorma) {
    cy += 1.5
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(6.4)
    doc.setTextColor(COR_MUTED[0], COR_MUTED[1], COR_MUTED[2])
    doc.text(layout.linhaNorma, ix, cy)
  }
  return layout.altura
}

/** Caixa de aviso simples (estado vazio / indisponível / carregando). */
function desenharCaixaAvisoPdf(
  doc: jsPDF,
  x: number,
  y: number,
  largura: number,
  linhasPrincipais: string[],
  linhasSecundarias: string[],
): number {
  const pad = 5
  const larguraTexto = largura - pad * 2
  const altura =
    6 +
    linhasPrincipais.length * 3.2 +
    (linhasSecundarias.length > 0 ? 1.5 + linhasSecundarias.length * 3 : 0) +
    6

  doc.setFillColor(COR_BG_LIGHT[0], COR_BG_LIGHT[1], COR_BG_LIGHT[2])
  doc.setDrawColor(COR_BORDA[0], COR_BORDA[1], COR_BORDA[2])
  doc.roundedRect(x, y, largura, altura, 1.5, 1.5, 'FD')

  let ty = y + 6
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.2)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  for (const linha of linhasPrincipais) {
    doc.text(linha, x + pad, ty)
    ty += 3.2
  }
  if (linhasSecundarias.length > 0) {
    ty += 1.5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.6)
    doc.setTextColor(COR_MUTED[0], COR_MUTED[1], COR_MUTED[2])
    for (const linha of linhasSecundarias) {
      doc.text(linha, x + pad, ty)
      ty += 3
    }
  }
  return altura
}

/**
 * Estado vazio inteligente em PDF — MESMO TEXTO da tela
 * (EstadoVazioPerfilSemMaterial da AbaArtigosAplicaveis).
 */
function desenharEstadoVazioPdf(
  doc: jsPDF,
  x: number,
  y: number,
  largura: number,
  seloRegime: string | null,
  seloSetor: string | null,
): number {
  const pad = 5
  const larguraTexto = largura - pad * 2

  const recorte = [
    seloRegime ? `regime ${rotuloSelo(seloRegime)}` : null,
    seloSetor ? `setor ${rotuloSelo(seloSetor)}` : null,
  ]
    .filter(Boolean)
    .join(' + ')

  const frase1 = recorte
    ? `Este recorte ainda não tem material: a matriz de artigos ainda não cobre ${recorte} para este perfil.`
    : 'Este recorte ainda não tem material: a matriz de artigos ainda não cobre o perfil desta empresa.'
  const frase2 = 'A matriz é construída por blocos e novos setores/regimes entram em levas futuras.'
  const frase3 =
    'Use a consulta completa da plataforma para ver os recortes já publicados (Comércio, Indústria, Serviços, Agro, Imobiliário…) e acompanhar a publicação de novos blocos.'

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.2)
  const linhas1 = doc.splitTextToSize(`${frase1} ${frase2}`, larguraTexto) as string[]
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.6)
  const linhas3 = doc.splitTextToSize(frase3, larguraTexto) as string[]

  return desenharCaixaAvisoPdf(doc, x, y, largura, linhas1, linhas3)
}

/**
 * Entrada: desenha a seção completa no documento a partir do cursor (doc, y)
 * e devolve o novo y. O cruzamento usa o MESMO critério da aba 07 da tela
 * (cruzarArtigosComPerfil sobre os artigos já lidos da matriz_artigos), para
 * tela e PDF nunca divergirem.
 *
 * `artigos` null/undefined (snapshot antigo, sem o campo) ou `carregando`
 * desenha uma caixa explicativa — nunca uma seção em branco nem um "zero
 * artigos" mentiroso.
 */
export function desenharSecaoArtigosAplicaveisPdf(
  doc: jsPDF,
  yInicial: number,
  artigos: ArtigoMatriz[] | null | undefined,
  perfil: PerfilArtigosParaPdf,
  opcoes?: OpcoesSecaoArtigosPdf,
): number {
  const margin = 16
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const contentWidth = pageWidth - margin * 2
  const LIMITE_INFERIOR = pageHeight - 22 // respeita o rodapé da página

  let y = yInicial

  // Novo capítulo sempre em página nova quando não cabe o título + resumo
  if (y > LIMITE_INFERIOR - 30) {
    doc.addPage()
    y = 20
  }

  // Título da seção — MESMO NÚMERO da aba da tela ("07. Artigos Aplicáveis")
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  doc.text(
    '7. ARTIGOS APLICÁVEIS (CRUZAMENTO AUTOMÁTICO PERFIL × MATRIZ DE ARTIGOS)',
    margin,
    y + 4,
  )
  y += 7

  // Snapshot antigo ou matriz ainda carregando — caixa explicativa, nunca em branco
  if (artigos === null || artigos === undefined) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.2)
    const linhas1 = doc.splitTextToSize(
      'A seção de Artigos Aplicáveis não está disponível nesta versão arquivada do relatório (gerada antes da inclusão do cruzamento com a matriz de artigos).',
      contentWidth - 10,
    ) as string[]
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.6)
    const linhas2 = doc.splitTextToSize(
      'Gere um novo relatório consolidado ou registre um novo snapshot para incluí-la.',
      contentWidth - 10,
    ) as string[]
    const h = desenharCaixaAvisoPdf(doc, margin, y, contentWidth, linhas1, linhas2)
    return y + h + 6
  }
  if (opcoes?.carregando) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.2)
    const linhas1 = doc.splitTextToSize(
      'O cruzamento com a matriz de artigos ainda está sendo carregado.',
      contentWidth - 10,
    ) as string[]
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.6)
    const linhas2 = doc.splitTextToSize(
      'Exporte o relatório novamente em instantes para incluir a seção completa.',
      contentWidth - 10,
    ) as string[]
    const h = desenharCaixaAvisoPdf(doc, margin, y, contentWidth, linhas1, linhas2)
    return y + h + 6
  }

  const cruzamento = cruzarArtigosComPerfil(artigos, perfil)
  const { aplicaveis, contagemPorGrupo, total, selosCliente } = cruzamento

  // Resumo no topo — MESMA regra de contagem da tela
  const partesResumo: string[] = []
  if (contagemPorGrupo.regime > 0) partesResumo.push(`${contagemPorGrupo.regime} do regime`)
  if (contagemPorGrupo.setor > 0) partesResumo.push(`${contagemPorGrupo.setor} do setor`)
  if (contagemPorGrupo.perfil > 0) partesResumo.push(`${contagemPorGrupo.perfil} de perfil`)

  const resumoTexto =
    total > 0
      ? `${total} artigos atingem este cliente${partesResumo.length > 0 ? ` — ${partesResumo.join(', ')}` : ''}.`
      : `Nenhum artigo da matriz casa com o perfil atual: ${
          [
            selosCliente.regime[0] ? `regime ${rotuloSelo(selosCliente.regime[0])}` : null,
            selosCliente.setor[0] ? `setor ${rotuloSelo(selosCliente.setor[0])}` : null,
            selosCliente.perfil[0] ? `perfil ${rotuloSelo(selosCliente.perfil[0])}` : null,
          ]
            .filter(Boolean)
            .join(' + ') || 'perfil incompleto'
        }.`

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.4)
  const linhasResumo = doc.splitTextToSize(resumoTexto, contentWidth - 8) as string[]
  const hResumo = linhasResumo.length * 3.6 + 5
  doc.setFillColor(COR_BG_LIGHT[0], COR_BG_LIGHT[1], COR_BG_LIGHT[2])
  doc.setDrawColor(COR_BORDA[0], COR_BORDA[1], COR_BORDA[2])
  doc.roundedRect(margin, y, contentWidth, hResumo, 1.5, 1.5, 'FD')
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  let ry = y + 6
  for (const linha of linhasResumo) {
    doc.text(linha, margin + 4, ry)
    ry += 3.6
  }
  y += hResumo + 4

  // Estado vazio inteligente no PDF (mesma explicação da tela)
  if (total === 0) {
    const h = desenharEstadoVazioPdf(
      doc,
      margin,
      y,
      contentWidth,
      selosCliente.regime[0] ?? null,
      selosCliente.setor[0] ?? null,
    )
    return y + h + 6
  }

  // Lista de artigos: cada card é medido ANTES — não quebra no meio
  for (const artigo of aplicaveis) {
    const altura = calcularLayoutCard(doc, artigo, contentWidth).altura
    if (y + altura > LIMITE_INFERIOR && y > 20) {
      doc.addPage()
      y = 20
    }
    y += desenharCardArtigoPdf(doc, artigo, margin, y, contentWidth) + 4
  }

  // Nota de rodapé da seção
  if (y > LIMITE_INFERIOR - 14) {
    doc.addPage()
    y = 20
  }
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(6.2)
  doc.setTextColor(COR_MUTED[0], COR_MUTED[1], COR_MUTED[2])
  const notaRodape = doc.splitTextToSize(RODAPE, contentWidth) as string[]
  for (const linha of notaRodape) {
    doc.text(linha, margin, y)
    y += 3
  }

  return y + 4
}
