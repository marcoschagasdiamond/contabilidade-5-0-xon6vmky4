/**
 * Geração de evento .ics de um prazo do Simples na Reforma — 100% no navegador
 * (Blob + download, sem integração externa e sem backend).
 *
 * Só chamado para prazos COM data definida (quando_inicio/quando_fim); prazos
 * "até" genéricos sem dia não têm botão. Evento de dia inteiro (DTSTART;VALUE=DATE)
 * no intervalo de `quando` — janelas viram eventos de vários dias, eventos de
 * data única viram dia único.
 */
import type { PrazoSimplesReforma } from '@/services/prazosSimplesReforma'

/** 2026-03-01T00:00:00.000Z (ou date-only) → '20260301'. */
function diaIcs(valor?: string): string | null {
  if (!valor) return null
  const m = /^\d{4}-\d{2}-\d{2}/.exec(valor)
  return m ? m[0].replace(/-/g, '') : null
}

/** Escapa texto conforme RFC 5545 (\\ ; , \n). */
function escaparIcs(texto: string): string {
  return texto
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\n/g, '\\n')
}

/** Dobra linhas em 75 octetos (RFC 5545 §3.1) para clientes exigentes. */
function dobrarLinha(linha: string): string {
  if (linha.length <= 75) return linha
  const partes: string[] = []
  let restante = linha
  partes.push(restante.slice(0, 75))
  restante = restante.slice(75)
  while (restante.length > 0) {
    partes.push(' ' + restante.slice(0, 74))
    restante = restante.slice(74)
  }
  return partes.join('\r\n')
}

/** Baixa o .ics do prazo (dia inteiro, título + descrição completa). */
export function baixarIcsPrazo(prazo: PrazoSimplesReforma): void {
  const inicio = diaIcs(prazo.quando_inicio) ?? diaIcs(prazo.quando_fim)
  const fim = diaIcs(prazo.quando_fim) ?? diaIcs(prazo.quando_inicio)
  if (!inicio || !fim) return

  const descricao = [prazo.o_que_vale, prazo.traducao_c50, prazo.base_legal]
    .filter(Boolean)
    .join('\n\n')

  const linhas = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Contabilidade 5.0//Prazos Simples na Reforma//PT-BR',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:prazo-${prazo.ordem}-${inicio}@contabilidade50`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 8)}T000000Z`,
    `DTSTART;VALUE=DATE:${inicio}`,
    // DTEND é exclusivo no iCalendar: somar 1 dia ao último (inclusivo na UI)
    `DTEND;VALUE=DATE:${avancarDia(fim)}`,
    `SUMMARY:${escaparIcs(prazo.titulo)}`,
    `DESCRIPTION:${escaparIcs(descricao)}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]

  const conteudo = linhas.map(dobrarLinha).join('\r\n')
  const blob = new Blob([conteudo], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  const slug = prazo.titulo
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  a.download = `prazo-simples-reforma-${slug || prazo.ordem}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

/** 20260331 → 20260401 (DTEND é exclusivo). */
function avancarDia(dia: string): string {
  const ano = Number(dia.slice(0, 4))
  const mes = Number(dia.slice(4, 6))
  const d = Number(dia.slice(6, 8))
  const dt = new Date(Date.UTC(ano, mes - 1, d))
  dt.setUTCDate(dt.getUTCDate() + 1)
  return dt.toISOString().slice(0, 10).replace(/-/g, '')
}

/** O prazo tem data suficiente para virar evento .ics? */
export function temDataParaIcs(prazo: PrazoSimplesReforma): boolean {
  return Boolean(diaIcs(prazo.quando_inicio) ?? diaIcs(prazo.quando_fim))
}
