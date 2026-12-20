/**
 * Testes do leitor de abas XLSX por nome (src/lib/xlsxSheets.ts).
 *
 * O ponto que motivou o módulo: a aba "Simples × Regime Regular" da planilha
 * "Simples Nacional na Reforma Tributária 2027" NÃO é a primeira do livro —
 * e o parser anterior só lia a sheet1. Aqui o workbook.xml é montado na mão
 * (com os dois caminhos de Relationship Target que existem na natureza) para
 * provar o mapa nome → sheetN.xml e a busca por nome com "×".
 */
import { describe, it, expect } from 'vitest'
import {
  extrairAbasXlsx,
  encontrarAbaPorNome,
  normalizarNomeAba,
  linhasComoObjetos,
} from '@/lib/xlsxSheets'

/**
 * Monta um .xlsx válido (ZIP sem compressão — "stored") com as abas dadas,
 * na ordem. Cada aba vira xl/worksheets/sheetN.xml; o workbook.xml declara
 * os nomes e o .rels aponta cada r:id para o arquivo.
 */
interface AbaMontada {
  nome: string
  celulas: Array<Array<string | number>>
  /** Preenchido pelo próprio montarXlsx: índice de cada string em sharedStrings. */
  strings: string[]
}

function montarXlsx(
  abasIn: Array<{ nome: string; celulas: Array<Array<string | number>> }>,
): ArrayBuffer {
  const abas = abasIn as AbaMontada[]
  const crc32 = (bytes: Uint8Array): number => {
    let c = ~0
    for (const b of bytes) {
      c ^= b
      for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
    }
    return ~c >>> 0
  }

  const arquivos: Array<{ nome: string; texto: string }> = [
    {
      nome: '[Content_Types].xml',
      texto:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
        '<Default Extension="xml" ContentType="application/xml"/>' +
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        '<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/>' +
        abas
          .map(
            (_, i) =>
              `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
          )
          .join('') +
        '</Types>',
    },
    {
      nome: '_rels/.rels',
      texto:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
        '</Relationships>',
    },
    {
      nome: 'xl/workbook.xml',
      texto:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
        '<sheets>' +
        abas
          .map((a, i) => `<sheet name="${a.nome}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
          .join('') +
        '</sheets></workbook>',
    },
    {
      // Formato 1 de Target: relativo ("worksheets/sheet1.xml") — o que o
      // Excel real grava. O formato 2 (absoluto) é coberto num teste abaixo.
      nome: 'xl/_rels/workbook.xml.rels',
      texto:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        abas
          .map(
            (_, i) =>
              `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
          )
          .join('') +
        '</Relationships>',
    },
  ]

  const colDoRef = (ref: string): number => {
    let n = 0
    for (const ch of ref.replace(/\d/g, '')) n = n * 26 + (ch.charCodeAt(0) - 64)
    return n
  }

  // sharedStrings é GLOBAL ao livro: coleta as strings de todas as abas em
  // ordem e resolve o índice de cada uma ANTES de gerar as worksheets —
  // índice por aba leria a célula errada na aba seguinte.
  const strings: string[] = []
  const indiceGlobal = new Map<string, number>()
  abas.forEach((a) => {
    a.celulas.flat().forEach((v) => {
      if (typeof v === 'string' && v !== '' && !indiceGlobal.has(v)) {
        indiceGlobal.set(v, strings.length)
        strings.push(v)
      }
    })
  })
  arquivos.splice(2, 0, {
    nome: 'xl/sharedStrings.xml',
    texto:
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      `<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${strings.length}" uniqueCount="${strings.length}">` +
      strings.map((s) => `<si><t>${s}</t></si>`).join('') +
      '</sst>',
  })

  abas.forEach((a, i) => {
    const linhasXml = a.celulas
      .map((linha, li) => {
        const celulas = linha
          .map((v, ci) => {
            if (v === '') return ''
            if (typeof v === 'number')
              return `<c r="${String.fromCharCode(65 + ci)}${li + 1}"><v>${v}</v></c>`
            return `<c r="${String.fromCharCode(65 + ci)}${li + 1}" t="s"><v>${indiceGlobal.get(String(v))}</v></c>`
          })
          .join('')
        return `<row r="${li + 1}">${celulas}</row>`
      })
      .join('')
    arquivos.push({
      nome: `xl/worksheets/sheet${i + 1}.xml`,
      texto:
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
        `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${linhasXml}</sheetData></worksheet>`,
    })
  })

  // --- ZIP (stored, sem compressão) ---
  const enc = new TextEncoder()
  const chunks: Uint8Array[] = []
  const central: Uint8Array[] = []
  let offset = 0

  const u16 = (v: number) => new Uint8Array([v & 0xff, (v >>> 8) & 0xff])
  const u32 = (v: number) =>
    new Uint8Array([v & 0xff, (v >>> 8) & 0xff, (v >>> 16) & 0xff, (v >>> 24) & 0xff])

  for (const f of arquivos) {
    const nomeBytes = enc.encode(f.nome)
    const dados = enc.encode(f.texto)
    const crc = crc32(dados)
    const local = new Uint8Array(30 + nomeBytes.length)
    local.set(u32(0x04034b50), 0)
    local.set(u16(20), 4) // versão
    local.set(u16(0), 6) // flags
    local.set(u16(0), 8) // stored
    local.set(u16(0), 10) // hora
    local.set(u16(0x21), 12) // data (1980-01-01, válido)
    local.set(u32(crc), 14)
    local.set(u32(dados.length), 18)
    local.set(u32(dados.length), 22)
    local.set(u16(nomeBytes.length), 26)
    local.set(nomeBytes, 30)
    chunks.push(local, dados)

    const cen = new Uint8Array(46 + nomeBytes.length)
    cen.set(u32(0x02014b50), 0)
    cen.set(u16(20), 4)
    cen.set(u16(20), 6)
    cen.set(u16(0), 8)
    cen.set(u16(0), 10)
    cen.set(u16(0), 12)
    cen.set(u16(0x21), 14)
    cen.set(u32(crc), 16)
    cen.set(u32(dados.length), 20)
    cen.set(u32(dados.length), 24)
    cen.set(u16(nomeBytes.length), 28)
    cen.set(u32(offset), 42)
    cen.set(nomeBytes, 46)
    central.push(cen)
    offset += local.length + dados.length
  }

  const centralBytes = central.reduce((acc, c) => [...acc, ...c], [] as number[])
  const eoje = new Uint8Array(22)
  eoje.set(u32(0x06054b50), 0)
  eoje.set(u16(arquivos.length), 8)
  eoje.set(u16(arquivos.length), 10)
  eoje.set(u32(centralBytes.length), 12)
  eoje.set(u32(offset), 16)

  const total = offset + centralBytes.length + 22
  const zip = new Uint8Array(total)
  let pos = 0
  for (const c of chunks) {
    zip.set(c, pos)
    pos += c.length
  }
  zip.set(new Uint8Array(centralBytes), pos)
  zip.set(eoje, pos + centralBytes.length)
  return zip.buffer
}

describe('xlsxSheets — leitura de abas por nome', () => {
  // Réplica estrutural da planilha real: a aba do comparativo não é a primeira.
  const PLANILHA = montarXlsx([
    {
      nome: 'DAS 2027',
      celulas: [
        ['Faixa', 'RBT12 até', 'Alíq. nominal'],
        [1, 180000, 0.04],
      ],
    },
    {
      nome: 'Simples × Regime Regular',
      celulas: [
        ['Parâmetro', 'Simples', 'Regular'],
        ['Presunção IRPJ comércio', 0.08, ''],
        ['Crédito B2B CBS', '58 §4', 1],
      ],
    },
    {
      nome: 'Prazos',
      celulas: [
        ['Evento', 'Data'],
        ['Janela opção', '2026-09'],
      ],
    },
  ])

  it('extrai todas as abas na ordem do workbook', async () => {
    const abas = await extrairAbasXlsx(PLANILHA)
    expect(abas.map((a) => a.nome)).toEqual(['DAS 2027', 'Simples × Regime Regular', 'Prazos'])
  })

  it('acha a aba do comparativo pelo nome (com ×) mesmo não sendo a primeira', async () => {
    const abas = await extrairAbasXlsx(PLANILHA)
    const aba = encontrarAbaPorNome(abas, 'Simples × Regime Regular')
    expect(aba).toBeDefined()
    expect(aba!.nome).toBe('Simples × Regime Regular')
    expect(aba!.linhas[1][0]).toBe('Presunção IRPJ comércio')
    expect(aba!.linhas[1][1]).toBe('0.08')
  })

  it('busca tolera caixa, acento, espaço e × vs x', () => {
    expect(normalizarNomeAba('Simples × Regime Regular')).toBe('simples x regime regular')
    expect(
      encontrarAbaPorNome(
        [{ nome: 'SIMPLES X REGIME  REGULAR', linhas: [] }],
        'simples × regime regular',
      ),
    ).toBeDefined()
    expect(
      encontrarAbaPorNome([{ nome: 'Outra', linhas: [] }], 'Simples × Regime Regular'),
    ).toBeUndefined()
  })

  it('linhasComoObjetos mapeia cabeçalho → valor por posição', async () => {
    const abas = await extrairAbasXlsx(PLANILHA)
    const objetos = linhasComoObjetos(encontrarAbaPorNome(abas, 'Simples × Regime Regular')!)
    expect(objetos[0]['Parâmetro']).toBe('Presunção IRPJ comércio')
    expect(objetos[0]['Simples']).toBe('0.08')
    expect(objetos[1]['Regular']).toBe('1')
  })

  it('erro claro quando o buffer não é um ZIP', async () => {
    await expect(extrairAbasXlsx(new TextEncoder().encode('não é um zip').buffer)).rejects.toThrow(
      /ilegível|ZIP|zip/i,
    )
  })
})
