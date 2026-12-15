// ============================================================
// PDF do RELATÓRIO COMPLETO 360° — capa/sumário + seções 01–10
// Padrão de exportação do projeto (jsPDF + autoTable), seguindo
// a estrutura de pdfSintese360.ts / pdfArtigosAplicaveis.ts.
// Seção pendente => aviso textual de pendência, NUNCA "R$ 0".
// ============================================================

import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import { renderizarRodapeEscritorioPdf } from './pdfIdentidadeEscritorio'
import type { RelatorioCompleto360, SecaoRelatorio } from './relatorioCompleto360'

const AZUL = '#07132B'
const DOURADO = '#D4AF37'

interface Tema {
  azul: [number, number, number]
  dourado: [number, number, number]
}

function hexParaRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function cabecalho(doc: jsPDF, tema: Tema, rel: RelatorioCompleto360, titulo: string) {
  const w = doc.internal.pageSize.getWidth()
  doc.setFillColor(...tema.azul)
  doc.rect(0, 0, w, 22, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(11)
  doc.text('RELATÓRIO COMPLETO 360°', 14, 10)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(`${rel.clienteNome}${rel.cnpj ? ` • CNPJ ${rel.cnpj}` : ''}`, 14, 16)
  doc.setTextColor(...tema.dourado)
  doc.setFontSize(8)
  doc.text(titulo, w - 14, 16, { align: 'right' })
  doc.setTextColor(0, 0, 0)
}

function rodape(doc: jsPDF) {
  const paginas = doc.getNumberOfPages()
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i)
    const h = doc.internal.pageSize.getHeight()
    renderizarRodapeEscritorioPdf(doc, i, paginas, h - 9)
  }
}

function garanteEspaco(doc: jsPDF, y: number, necessario: number): number {
  const h = doc.internal.pageSize.getHeight()
  if (y + necessario > h - 16) {
    doc.addPage()
    return 30
  }
  return y
}

function secaoPendente(
  doc: jsPDF,
  tema: Tema,
  rel: RelatorioCompleto360,
  s: SecaoRelatorio,
  yIni: number,
): number {
  let y = yIni
  const w = doc.internal.pageSize.getWidth()
  cabecalho(doc, tema, rel, `§ ${s.numero} ${s.titulo}`)
  y = 34
  doc.setFillColor(255, 247, 220)
  doc.setDrawColor(217, 180, 60)
  const linhasAviso = doc.splitTextToSize(s.avisoPendencia, w - 40)
  doc.roundedRect(14, y, w - 28, 12 + linhasAviso.length * 5, 2, 2, 'FD')
  doc.setTextColor(140, 100, 10)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.text('PENDENTE — NÃO INCLUÍDO / AGUARDANDO DADOS', 20, y + 7)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.text(linhasAviso, 20, y + 14)
  y += 16 + linhasAviso.length * 5
  if (s.rotaCompletar) {
    doc.setTextColor(90, 90, 90)
    doc.text(`Completar em: ${s.rotaCompletar}`, 20, y + 2)
    y += 8
  }
  return y
}

function corpoSecao(doc: jsPDF, tema: Tema, rel: RelatorioCompleto360, s: SecaoRelatorio): void {
  if (s.status === 'pendente') {
    const y = secaoPendente(doc, tema, rel, s, 30)
    void y
    return
  }

  cabecalho(doc, tema, rel, `§ ${s.numero} ${s.titulo}`)
  let y = 32
  const w = doc.internal.pageSize.getWidth()

  if (s.linhas.length > 0) {
    autoTable(doc, {
      startY: y,
      head: [['Campo', 'Valor']],
      body: s.linhas.map((l) => [l.rotulo, l.valor ?? '—']),
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2.5 },
      headStyles: { fillColor: [7, 19, 43], textColor: [212, 175, 55], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [248, 248, 250] },
      margin: { left: 14, right: 14 },
    })
    const t = (doc as any).lastAutoTable
    y = (t?.finalY ?? y) + 8
  }

  if (s.itens && s.itens.length > 0) {
    y = garanteEspaco(doc, y, 12 + s.itens.length * 6)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...tema.azul)
    doc.text(s.numero === '10' ? 'Ações recomendadas' : 'Detalhamento', 14, y)
    y += 6
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(50, 50, 50)
    s.itens.forEach((item) => {
      const linhas = doc.splitTextToSize(`• ${item}`, w - 34)
      y = garanteEspaco(doc, y, linhas.length * 5 + 2)
      doc.text(linhas, 18, y)
      y += linhas.length * 5 + 2
    })
    y += 4
  }

  if (s.risco) {
    y = garanteEspaco(doc, y, 30)
    const nivelTxt =
      s.risco.nivel === 'alto' ? 'ALTO' : s.risco.nivel === 'medio' ? 'MÉDIO' : 'BAIXO'
    const fundo =
      s.risco.nivel === 'alto'
        ? [254, 226, 226]
        : s.risco.nivel === 'medio'
          ? [254, 243, 199]
          : [209, 250, 229]
    const linhasRec = (s.risco.recomendacoes || []).slice(0, 6)
    const alturaBox = 16 + linhasRec.length * 5
    doc.setFillColor(fundo[0], fundo[1], fundo[2])
    doc.setDrawColor(150, 150, 150)
    doc.roundedRect(14, y, w - 28, alturaBox, 2, 2, 'FD')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(9)
    doc.setTextColor(...tema.azul)
    doc.text(`Conclusão de Risco de Fornecedores: ${nivelTxt}`, 20, y + 7)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(40, 40, 40)
    linhasRec.forEach((r, i) => {
      doc.text(doc.splitTextToSize(`• ${r}`, w - 44), 20, y + 13 + i * 5)
    })
    y += alturaBox + 6
  }

  void y
}

/**
 * Seção compacta do RELATÓRIO COMPLETO 360° dentro do PDF CONSOLIDADO
 * (pdfRelatoriosDiagnosticos.ts) — desenhada depois da Síntese 360° e antes
 * do aviso legal. Reaproveita o mesmo rel já montado pela tela: capa com
 * frase-síntese + 3 números-destaque, índice e linhas de cada seção
 * (seção pendente => aviso "não incluído/pendente", nunca R$ 0).
 */
export function desenharSecaoRelatorioCompleto360Pdf(
  doc: jsPDF,
  yInicial: number,
  rel: RelatorioCompleto360,
): number {
  const margin = 14
  const w = doc.internal.pageSize.getWidth()
  const contentWidth = w - margin * 2
  const LIMITE_INFERIOR = doc.internal.pageSize.getHeight() - 22

  let y = yInicial
  if (y > LIMITE_INFERIOR - 30) {
    doc.addPage()
    y = 20
  }

  // Título
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(7, 19, 43)
  doc.text('9. RELATÓRIO COMPLETO 360° (CONSOLIDAÇÃO DAS 10 SEÇÕES)', margin, y + 4)
  y += 8

  // Frase-síntese em caixa navy
  const textoFrase =
    rel.fraseSintese ??
    'Frase-síntese pendente — complete as etapas do diagnóstico para gerar a conclusão.'
  const linhasFrase = doc.splitTextToSize(textoFrase, contentWidth - 10) as string[]
  const hFrase = 8 + linhasFrase.length * 3.2 + 4
  doc.setFillColor(7, 19, 43)
  doc.roundedRect(margin, y, contentWidth, hFrase, 1.5, 1.5, 'F')
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(6.4)
  doc.setTextColor(212, 175, 55)
  doc.text('CONCLUSÃO', margin + 5, y + 5)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(6.8)
  doc.setTextColor(255, 255, 255)
  let fy = y + 9.5
  for (const linha of linhasFrase) {
    doc.text(linha, margin + 5, fy)
    fy += 3.2
  }
  y += hFrase + 3.5

  // Números-destaque (uma linha por número; pendente => "— pendente")
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(7.4)
  doc.setTextColor(7, 19, 43)
  doc.text('NÚMEROS-DESTAQUE', margin, y)
  y += 4.5
  for (const n of rel.numerosDestaque) {
    if (y > LIMITE_INFERIOR - 6) {
      doc.addPage()
      y = 20
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8.4)
    doc.setTextColor(7, 19, 43)
    doc.text(n.valor, margin, y)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    doc.setTextColor(90, 90, 100)
    doc.text(n.rotulo, margin + 34, y)
    y += 5
  }
  y += 2

  // Índice + linhas de cada seção (pendente => aviso, nunca R$ 0)
  for (const s of rel.secoes) {
    if (y > LIMITE_INFERIOR - 18) {
      doc.addPage()
      y = 20
    }
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.6)
    doc.setTextColor(7, 19, 43)
    doc.text(`§ ${s.numero} — ${s.titulo}`, margin, y)
    y += 4

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7)
    if (s.status === 'pendente') {
      doc.setTextColor(140, 100, 10)
      const av = doc.splitTextToSize(`PENDENTE — ${s.avisoPendencia}`, contentWidth - 4) as string[]
      for (const linha of av) {
        if (y > LIMITE_INFERIOR - 5) {
          doc.addPage()
          y = 20
        }
        doc.text(linha, margin + 3, y)
        y += 3.2
      }
    } else {
      doc.setTextColor(50, 50, 55)
      for (const l of s.linhas) {
        const par = `${l.rotulo}: ${l.valor ?? '—'}`
        const ls = doc.splitTextToSize(par, contentWidth - 4) as string[]
        for (const linha of ls) {
          if (y > LIMITE_INFERIOR - 5) {
            doc.addPage()
            y = 20
          }
          doc.text(linha, margin + 3, y)
          y += 3.2
        }
      }
      for (const item of s.itens || []) {
        const ls = doc.splitTextToSize(`• ${item}`, contentWidth - 6) as string[]
        for (const linha of ls) {
          if (y > LIMITE_INFERIOR - 5) {
            doc.addPage()
            y = 20
          }
          doc.text(linha, margin + 5, y)
          y += 3.2
        }
      }
    }
    y += 2.5
  }

  return y + 2
}

export function gerarPdfRelatorioCompleto360(
  rel: RelatorioCompleto360,
  nomeArquivo?: string,
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const tema: Tema = {
    azul: hexParaRgb(AZUL),
    dourado: hexParaRgb(DOURADO),
  }
  const w = doc.internal.pageSize.getWidth()
  const h = doc.internal.pageSize.getHeight()

  // ---------------- CAPA / SUMÁRIO EXECUTIVO
  doc.setFillColor(...tema.azul)
  doc.rect(0, 0, w, h, 'F')
  doc.setFillColor(...tema.dourado)
  doc.rect(0, 0, w, 6, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.text('RELATÓRIO COMPLETO 360°', 20, 42)
  doc.setFontSize(12)
  doc.setTextColor(...tema.dourado)
  doc.text(rel.clienteNome, 20, 52)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(200, 200, 210)
  if (rel.cnpj) doc.text(`CNPJ ${rel.cnpj}`, 20, 58)
  doc.text(`Gerado em ${rel.geradoEm}`, 20, 64)

  // Frase-síntese
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...tema.dourado)
  doc.text('FRASE-SÍNTESE', 20, 80)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(255, 255, 255)
  const frase = doc.splitTextToSize(
    rel.fraseSintese ??
      'Complete as etapas do diagnóstico para gerar a frase-síntese deste cliente.',
    w - 40,
  )
  doc.text(frase, 20, 87)

  // 3 números-destaque
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...tema.dourado)
  doc.text('TRÊS NÚMEROS-DESTAQUE', 20, 108)
  let ny = 116
  rel.numerosDestaque.forEach((n) => {
    doc.setFillColor(255, 255, 255)
    doc.roundedRect(20, ny, w - 40, 16, 2, 2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(12)
    doc.setTextColor(...tema.azul)
    doc.text(n.valor, 25, ny + 8)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(90, 90, 100)
    doc.text(n.rotulo, 25, ny + 13.5)
    ny += 20
  })

  // Sumário (índice das seções)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9)
  doc.setTextColor(...tema.dourado)
  doc.text('SUMÁRIO', 20, ny + 8)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(230, 230, 235)
  let sy = ny + 15
  rel.secoes.forEach((s) => {
    doc.text(`§ ${s.numero} — ${s.titulo}${s.status === 'pendente' ? '  (pendente)' : ''}`, 20, sy)
    sy += 5.5
  })
  doc.setFontSize(7)
  doc.setTextColor(180, 180, 190)
  doc.text('Documento orientativo gerado pela plataforma Contabilidade 5.0.', 20, h - 14)

  // ---------------- SEÇÕES
  rel.secoes.forEach((s) => {
    doc.addPage()
    corpoSecao(doc, tema, rel, s)
  })

  // ---------------- AVISO LEGAL
  doc.addPage()
  cabecalho(doc, tema, rel, 'Aviso legal')
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8)
  doc.setTextColor(70, 70, 70)
  const aviso = doc.splitTextToSize(
    'Este relatório é um documento orientativo, elaborado com base nas informações ' +
      'fornecidas pelo próprio contribuinte e nas simulações registradas na plataforma, ' +
      'considerando a legislação da Reforma Tributária (EC 132/2023, LC 214/2025 e ' +
      'alterações posteriores) em vigor na data de geração. Não constitui parecer fiscal ' +
      'formal nem substitui a análise individualizada de um profissional habilitado. ' +
      'Seções marcadas como pendentes não possuem dados suficientes — os valores ' +
      'correspondentes NÃO devem ser interpretados como zero.',
    w - 28,
  )
  doc.text(aviso, 14, 36)
  rodape(doc)

  const nome = nomeArquivo ?? `relatorio-completo-360-${new Date().toISOString().slice(0, 10)}.pdf`
  doc.save(nome)
}
