// ============================================================
// SEÇÃO "SÍNTESE 360°" DO PDF DO RELATÓRIO CONSOLIDADO
// (/diagnostico-relatorio) — entra ANTES do aviso legal, no
// mesmo ponto da seção "07. Artigos Aplicáveis".
//
// Padrão de src/lib/pdfArtigosAplicaveis.ts:
//   - mede a altura antes de desenhar; se não couber na página,
//     abre em página nova (card NUNCA quebra no meio)
//   - mesmo estilo dos cards da aba (navy #07132B / dourado #D4AF37)
//
// Fonte dos dados: o MESMO estado da aba (a página chama o hook
// useSintese360 UMA vez e passa os resultados para o PDF).
// Em versão arquivada: reproduz a síntese gravada em dados_json
// ("sinteseDiagnostico/sinteseCalculadora/sinteseRecuperador") se
// existir; senão, estado vazio honesto — nunca busca no banco na
// exportação de arquivada.
// ============================================================

import type { jsPDF } from 'jspdf'
import { formatarMoeda } from './calculadoraUtils'
import type {
  DiagnosticoParaSintese,
  SimulacaoCalculadoraParaSintese,
  SimulacaoRecuperadorParaSintese,
} from '@/components/diagnosticos/AbaSintese360'

/** Versão arquivada: síntese gravada no snapshot (dados_json) ou null. */
export interface SinteseSnapshot {
  sinteseDiagnostico?: DiagnosticoParaSintese | null
  sinteseCalculadora?: SimulacaoCalculadoraParaSintese | null
  sinteseRecuperador?: SimulacaoRecuperadorParaSintese | null
}

// Cores Diamond Group — MESMA PALETA de pdfRelatoriosDiagnosticos.ts
const COR_NAVY = [7, 19, 43] as const // #07132B
const COR_GOLD = [212, 175, 55] as const // #D4AF37
const COR_TEXTO = [30, 41, 59] as const // slate-800
const COR_MUTED = [100, 116, 139] as const // slate-500
const COR_BG_LIGHT = [248, 250, 252] as const // slate-50
const COR_BORDA = [226, 232, 240] as const // slate-200

// Incrementos tipográficos compartilhados entre medição e desenho (mm)
const ESP_ROTULO = 3.4 // baseline do rótulo → primeira linha do texto
const ESP_LINHA = 3 // entre linhas de texto 6.8pt
const ESP_CAB = 3.6 // entre linhas do cabeçalho 7.6pt

export interface OpcoesSecaoSintesePdf {
  clienteNome?: string
  diagnostico?: DiagnosticoParaSintese | null
  calculadora?: SimulacaoCalculadoraParaSintese | null
  recuperador?: SimulacaoRecuperadorParaSintese | null
}

interface LayoutCardSintese {
  altura: number
  titulo: string[]
  pares: Array<{ rotulo: string; valor: string; altura: number }>
  rodapeFonte: string[]
}

/** Faixa de data curta pt-BR a partir de ISO (mesma regra da aba). */
function dataCurta(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR')
}

/** Aliquota formatada pt-BR com % (mesma regra da aba). */
function aliquotaTxt(v?: number): string {
  return v != null ? `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%` : '—'
}

/** Moeda pt-BR ou "—" quando ausente (nunca "R$ 0,00" falso). */
function moedaOuTraco(v?: number): string {
  return v != null ? formatarMoeda(v) : '—'
}

// ============================================================
// LAYOUT DE UM CARD (medição pura — splitTextToSize não desenha)
// ============================================================

function calcularLayoutCardSintese(
  doc: jsPDF,
  titulo: string,
  pares: Array<{ rotulo: string; valor: string }>,
  rodapeFonte: string | null,
  largura: number,
): LayoutCardSintese {
  const pad = 4
  const larguraTexto = largura - pad * 2 - 12 // espaço do rotulo à esquerda
  const larguraValor = 34

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.6)
  const linhasTitulo = doc.splitTextToSize(titulo, larguraTexto) as string[]

  const paresLayout = pares.map((p) => ({
    rotulo: p.rotulo,
    valor: p.valor,
    altura: Math.max(
      3,
      (doc.splitTextToSize(p.valor, larguraValor) as string[]).length * ESP_LINHA,
    ),
  }))

  let altura = 5 + 2 * pad // topo + rodapé interno
  altura += linhasTitulo.length * ESP_CAB + 1.5
  for (const p of paresLayout) altura += Math.max(ESP_LINHA, p.altura)
  if (rodapeFonte) altura += 1.5 + 2.6

  return {
    altura,
    titulo: linhasTitulo,
    pares: paresLayout,
    rodapeFonte: rodapeFonte
      ? (doc.setFont('helvetica', 'normal'),
        doc.setFontSize(6.4),
        doc.splitTextToSize(rodapeFonte, largura - pad * 2) as string[])
      : [],
  }
}

// ============================================================
// DESENHO DE UM CARD (consome exatamente o layout medido)
// ============================================================

function desenharCardSintesePdf(
  doc: jsPDF,
  layout: LayoutCardSintese,
  x: number,
  y: number,
  largura: number,
): void {
  const pad = 4
  const ix = x + pad + 1.8

  // Fundo do card + tarja lateral gold (mesmo estilo da aba 07)
  doc.setFillColor(255, 255, 255)
  doc.setDrawColor(COR_BORDA[0], COR_BORDA[1], COR_BORDA[2])
  doc.roundedRect(x, y, largura, layout.altura, 1.5, 1.5, 'FD')
  doc.setFillColor(COR_GOLD[0], COR_GOLD[1], COR_GOLD[2])
  doc.roundedRect(x, y, 1.8, layout.altura, 0.8, 0.8, 'F')

  let cy = y + 5

  // Título
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.6)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  for (const linha of layout.titulo) {
    doc.text(linha, ix, cy)
    cy += ESP_CAB
  }
  cy += 1.5

  // Pares rotulo → valor
  for (const p of layout.pares) {
    const yPar = cy
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7)
    doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
    doc.text(p.rotulo, ix, yPar)
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(COR_TEXTO[0], COR_TEXTO[1], COR_TEXTO[2])
    doc.text(p.valor, x + largura - pad, yPar, { align: 'right' })
    cy += Math.max(ESP_LINHA, p.altura)
  }

  // Fonte/data
  if (layout.rodapeFonte.length > 0) {
    cy += 1.5
    doc.setFont('helvetica', 'italic')
    doc.setFontSize(6.4)
    doc.setTextColor(COR_MUTED[0], COR_MUTED[1], COR_MUTED[2])
    for (const linha of layout.rodapeFonte) {
      doc.text(linha, ix, cy)
      cy += 2.6
    }
  }
}

/** Caixa de aviso simples (estado vazio / indisponível), padrão aba 07. */
function desenharCaixaAvisoPdf(
  doc: jsPDF,
  x: number,
  y: number,
  largura: number,
  linhasPrincipais: string[],
  linhasSecundarias: string[],
): number {
  const pad = 5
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

// ============================================================
// CONSTRUÇÃO DOS PARES DE CADA BLOCO (mesmos números da aba)
// ============================================================

function paresDiagnostico(d: DiagnosticoParaSintese): Array<{ rotulo: string; valor: string }> {
  return [
    { rotulo: 'Regime recomendado', valor: d.regime_recomendado ?? '—' },
    { rotulo: 'Carga atual', valor: moedaOuTraco(d.cargaAtual) },
    { rotulo: 'Carga na reforma', valor: moedaOuTraco(d.cargaNova) },
    { rotulo: 'Economia anual', valor: moedaOuTraco(d.economia_anual) },
  ]
}

function paresCalculadora(s: SimulacaoCalculadoraParaSintese): Array<{
  rotulo: string
  valor: string
}> {
  return [
    { rotulo: 'Alíquota efetiva', valor: aliquotaTxt(s.aliquota_efetiva) },
    { rotulo: 'IBS/CBS', valor: moedaOuTraco(s.ibs) },
    { rotulo: 'Economia projetada', valor: moedaOuTraco(s.economia_anual) },
    { rotulo: 'Regime recomendado', valor: s.regime_recomendado ?? '—' },
  ]
}

function paresRecuperador(s: SimulacaoRecuperadorParaSintese): Array<{
  rotulo: string
  valor: string
}> {
  const pares = [
    { rotulo: 'Total integral', valor: moedaOuTraco(s.total_recuperavel_integral) },
    { rotulo: 'Total conservador (honesto)', valor: moedaOuTraco(s.total_recuperavel_conservador) },
  ]
  if (s.total_pis_cofins != null && s.total_pis_cofins > 0) {
    pares.push({ rotulo: 'PIS/Cofins', valor: formatarMoeda(s.total_pis_cofins) })
  }
  if (s.total_folha != null && s.total_folha > 0) {
    pares.push({ rotulo: 'Folha', valor: formatarMoeda(s.total_folha) })
  }
  return pares
}

// ============================================================
// FRASE-SÍNTESE (mesma regra da aba — fonte da verdade: AbaSintese360)
// ============================================================

function construirFraseSintese(
  nomeCliente: string | undefined,
  d: DiagnosticoParaSintese | null | undefined,
  c: SimulacaoCalculadoraParaSintese | null | undefined,
  r: SimulacaoRecuperadorParaSintese | null | undefined,
): string | null {
  const nome = nomeCliente || 'Este cliente'
  const partes: string[] = []
  if (d?.regime_recomendado) partes.push(`${nome} no regime ${d.regime_recomendado}`)
  if (c?.economia_anual && c.economia_anual > 0) {
    partes.push(`economia projetada de ${formatarMoeda(c.economia_anual)} na reforma`)
  }
  if (r?.total_recuperavel_conservador && r.total_recuperavel_conservador > 0) {
    partes.push(
      `${formatarMoeda(r.total_recuperavel_conservador)} em créditos não aproveitados hoje`,
    )
  }
  if (partes.length === 0) return null
  return `${partes[0]}: ${partes.slice(1).join(' + ')}`
}

// ============================================================
// ENTRADA ÚNICA: desenha a seção completa a partir do cursor (doc, y)
// ============================================================

export function desenharSecaoSintese360Pdf(
  doc: jsPDF,
  yInicial: number,
  opcoes: OpcoesSecaoSintesePdf,
): number {
  const margin = 16
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const contentWidth = pageWidth - margin * 2
  const LIMITE_INFERIOR = pageHeight - 22 // respeita o rodapé da página

  const { clienteNome, diagnostico, calculadora, recuperador } = opcoes
  const temAlgum = Boolean(diagnostico || calculadora || recuperador)

  let y = yInicial

  // Título da seção sempre em página nova quando não cabe título + frase
  if (y > LIMITE_INFERIOR - 30) {
    doc.addPage()
    y = 20
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  doc.text('8. SÍNTESE 360° (DIAGNÓSTICO + CALCULADORA + RECUPERADOR)', margin, y + 4)
  y += 7

  // ------------------------------------------------------------
  // ESTADO VAZIO HONESTO — mesmo texto da aba, nunca "zero" falso
  // ------------------------------------------------------------
  if (!temAlgum) {
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.2)
    const linhas1 = doc.splitTextToSize(
      'Nenhuma simulação vinculada ainda para este cliente.',
      contentWidth - 10,
    ) as string[]
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(6.6)
    const linhas2 = doc.splitTextToSize(
      'Rode o Diagnóstico 360°, a Calculadora IBS/CBS e o Recuperador de Créditos para este cliente; a síntese reúne automaticamente o resultado mais recente de cada ferramenta.',
      contentWidth - 10,
    ) as string[]
    const h = desenharCaixaAvisoPdf(doc, margin, y, contentWidth, linhas1, linhas2)
    return y + h + 6
  }

  // ------------------------------------------------------------
  // FRASE-SÍNTESE em destaque (caixa navy, como na tela)
  // ------------------------------------------------------------
  const frase = construirFraseSintese(clienteNome, diagnostico, calculadora, recuperador)
  const textoFrase =
    frase ?? 'Dados insuficientes para uma síntese completa — complete as ferramentas abaixo.'
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  const linhasFrase = doc.splitTextToSize(textoFrase, contentWidth - 10) as string[]
  const hFrase = 6 + 3.2 + linhasFrase.length * 3.2 + 6
  doc.setFillColor(COR_NAVY[0], COR_NAVY[1], COR_NAVY[2])
  doc.roundedRect(margin, y, contentWidth, hFrase, 1.5, 1.5, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.4)
  doc.setTextColor(COR_GOLD[0], COR_GOLD[1], COR_GOLD[2])
  doc.text('CONCLUSÃO', margin + 5, y + 5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  doc.setTextColor(255, 255, 255)
  let fy = y + 9.2
  for (const linha of linhasFrase) {
    doc.text(linha, margin + 5, fy)
    fy += 3.2
  }
  y += hFrase + 4

  // ------------------------------------------------------------
  // TRÊS CARDS: perfil/regime, transição IBS/CBS, créditos à vista
  // ------------------------------------------------------------
  const cards: Array<{
    titulo: string
    pares: Array<{ rotulo: string; valor: string }>
    fonte: string | null
  }> = []

  if (diagnostico) {
    cards.push({
      titulo: 'Perfil e regime',
      pares: paresDiagnostico(diagnostico),
      fonte: `Fonte: Diagnóstico 360°${dataCurta(diagnostico.created) ? ` (${dataCurta(diagnostico.created)})` : ''}`,
    })
  } else {
    cards.push({
      titulo: 'Perfil e regime',
      pares: [{ rotulo: 'Status', valor: 'Sem diagnóstico 360° para este cliente' }],
      fonte: null,
    })
  }

  if (calculadora) {
    cards.push({
      titulo: 'Transição IBS/CBS',
      pares: paresCalculadora(calculadora),
      fonte: `Fonte: Calculadora IBS/CBS${calculadora.ano_base != null ? ` — ano-base ${calculadora.ano_base}` : ''}${dataCurta(calculadora.created) ? ` (${dataCurta(calculadora.created)})` : ''}`,
    })
  } else {
    cards.push({
      titulo: 'Transição IBS/CBS',
      pares: [{ rotulo: 'Status', valor: 'Sem simulação da Calculadora para este cliente' }],
      fonte: null,
    })
  }

  if (recuperador) {
    cards.push({
      titulo: 'Créditos à vista',
      pares: paresRecuperador(recuperador),
      fonte: `Fonte: Recuperador de Créditos${dataCurta(recuperador.created) ? ` (${dataCurta(recuperador.created)})` : ''}`,
    })
  } else {
    cards.push({
      titulo: 'Créditos à vista',
      pares: [{ rotulo: 'Status', valor: 'Sem simulação do Recuperador para este cliente' }],
      fonte: null,
    })
  }

  // Cada card medido ANTES — não quebra no meio
  for (const card of cards) {
    const layout = calcularLayoutCardSintese(doc, card.titulo, card.pares, card.fonte, contentWidth)
    if (y + layout.altura > LIMITE_INFERIOR && y > 20) {
      doc.addPage()
      y = 20
    }
    desenharCardSintesePdf(doc, layout, margin, y, contentWidth)
    y += layout.altura + 4
  }

  // Nota de rodapé da seção
  if (y > LIMITE_INFERIOR - 14) {
    doc.addPage()
    y = 20
  }
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(6.2)
  doc.setTextColor(COR_MUTED[0], COR_MUTED[1], COR_MUTED[2])
  const nota = doc.splitTextToSize(
    'A síntese considera a simulação mais recente de cada ferramenta vinculada a este cliente. O cenário conservador (jurisprudência pacificada) é o número honesto de recuperação.',
    contentWidth,
  ) as string[]
  for (const linha of nota) {
    doc.text(linha, margin, y)
    y += 3
  }

  return y + 4
}
