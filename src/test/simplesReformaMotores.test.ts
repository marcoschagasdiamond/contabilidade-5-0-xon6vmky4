/**
 * Testes de regressão dos motores do módulo "Simples na Reforma":
 *  1. calculadora DAS 2027 (src/lib/simplesReforma.ts) — intacta
 *  2. motor A × B (decisão isolada do art. 22-A) — src/lib/simplesReformaSimulador.ts
 *     Modelo da planilha "Simples Nacional na Reforma Tributária 2027", aba
 *     "Simples × Regime Regular". O CASO OBRIGATÓRIO da planilha (Anexo I faixa 3,
 *     faturamento mensal 50.000, 40% B2B, compras 20.000, alíq. compras 10,5%)
 *     está travado: Caminho A R$ 3.595,00 (7,19%), Caminho B R$ 6.187,78 (12,38%),
 *     diferença B−A R$ 2.592,78.
 *  3. comparativo LEGADO Simples × Regime Regular (simplesReformaSimuladorLegado)
 *     — contrato v0.0.582 congelado até a fatia 3 (UI) trocar para o modelo novo.
 *
 * Fixtures sintéticas com valores inventados (não são as tabelas do banco — o
 * motor lê as tabelas dos anexos das coleções PocketBase em tempo real).
 */
import { describe, it, expect } from 'vitest'
import {
  calcularSimplesReforma,
  inferirAnexoPorFatorR,
  type TabelaAnexo,
  type TabelaFaixa,
} from '@/lib/simplesReforma'
import {
  calcularSimuladorSimplesRegular,
  type EntradaSimulador,
} from '@/lib/simplesReformaSimulador'
import {
  calcularCaminhosArt22a,
  ALIQUOTA_REFERENCIA_B,
  PCT_B2B_PADRAO,
  type EntradaCaminhos,
  type ResultadoCaminhos,
} from '@/lib/simplesReformaSimulador'

// ---------------------------------------------------------------------------
// Fixtures sintéticas
// ---------------------------------------------------------------------------

function faixa(parcial: Partial<TabelaFaixa> & { aliquota_nominal: number }): TabelaFaixa {
  return { anexo: 'III', ...parcial } as TabelaFaixa
}

const ANEXO_I: TabelaAnexo = { id: 'anx1', anexo: 'I', rotulo: 'Anexo I (comércio)' }

/** Anexo I com as 5 faixas oficiais (LC 123/2006, art. 18, redação LC 214/2025). */
const FAIXAS_I: TabelaFaixa[] = [
  faixa({
    faixa: 1,
    rbt12_inicial: 0,
    rbt12_final: 180_000,
    aliquota_nominal: 4,
    parcela_a_deduzir: 0,
  }),
  faixa({
    faixa: 2,
    rbt12_inicial: 180_000,
    rbt12_final: 360_000,
    aliquota_nominal: 7.3,
    parcela_a_deduzir: 5_940,
  }),
  faixa({
    faixa: 3,
    rbt12_inicial: 360_000,
    rbt12_final: 720_000,
    aliquota_nominal: 9.5,
    parcela_a_deduzir: 13_860,
  }),
  faixa({
    faixa: 4,
    rbt12_inicial: 720_000,
    rbt12_final: 1_800_000,
    aliquota_nominal: 10.7,
    parcela_a_deduzir: 22_500,
  }),
  faixa({
    faixa: 5,
    rbt12_inicial: 1_800_000,
    rbt12_final: 4_800_000,
    aliquota_nominal: 14.3,
    parcela_a_deduzir: 78_600,
  }),
]

const ANEXO_MEI: TabelaAnexo = {
  id: 'mei',
  anexo: 'MEI',
  rotulo: 'MEI',
  mei: true,
  das_fixo: 7,
  cbs_fixa: 0.994,
  ibs_fixa: 0.006,
}

/** Caso da planilha: faturamento mensal 50.000 no Anexo I → RBT12 600.000 = faixa 3. */
function entradaPlanilha(parcial: Partial<EntradaCaminhos> = {}): EntradaCaminhos {
  return {
    anexo: ANEXO_I,
    faixas: FAIXAS_I,
    receitaMes: 50_000,
    pctB2b: 40,
    comprasComCredito: 20_000,
    aliquotaComprasPct: 10.5,
    ...parcial,
  }
}

// ---------------------------------------------------------------------------
// 1. Calculadora DAS 2027 (parte 1, intacta)
// ---------------------------------------------------------------------------

describe('simplesReforma — calculadora DAS 2027', () => {
  it('fator R: folha12/RBT12 ≥ 28% → III, < 28% → V', () => {
    expect(inferirAnexoPorFatorR(36_000, 120_000).anexo).toBe('III') // 30%
    expect(inferirAnexoPorFatorR(27_999, 100_000).anexo).toBe('V') // 27,999%
  })

  it('alíquota efetiva = (RBT12 × alíq. nominal − PD) ÷ RBT12', () => {
    const r = calcularSimplesReforma(
      { anexo: 'I', rbt12: 240_000, receitaMes: 20_000 },
      ANEXO_I,
      FAIXAS_I,
    )
    expect(r.ok).toBe(true)
    // (240000 × 7,3% − 5.940) ÷ 240000 = 4,825%
    expect(r.numeroFaixa).toBe(2)
    expect(r.aliquotaEfetiva).toBe(4.825)
    expect(r.valorDas).toBe(965) // 20000 × 4,825%
  })

  it('partilha-padrão 2027–2028: CBS 15,33% e IBS 0,17% quando a faixa não traz %', () => {
    const r = calcularSimplesReforma(
      { anexo: 'I', rbt12: 120_000, receitaMes: 10_000 },
      ANEXO_I,
      FAIXAS_I,
    )
    expect(r.ok).toBe(true)
    const cbs = r.partes.find((p) => p.sigla === 'CBS')
    const ibs = r.partes.find((p) => p.sigla === 'IBS')
    expect(cbs?.percentual).toBe(15.33)
    expect(cbs?.valor).toBeCloseTo(600 * 0.1533, 2)
    expect(ibs?.percentual).toBe(0.17)
    expect(ibs?.valor).toBeCloseTo(600 * 0.0017, 2)
  })

  it('RBT12 acima do teto de R$ 4,8 milhões bloqueia o cálculo', () => {
    const r = calcularSimplesReforma(
      { anexo: 'I', rbt12: 4_800_001, receitaMes: 100 },
      ANEXO_I,
      FAIXAS_I,
    )
    expect(r.ok).toBe(false)
    expect(r.erro).toContain('teto')
  })

  it('MEI: DAS fixo de R$ 7,00 (CBS 0,994 + IBS 0,006), independe da receita', () => {
    const r = calcularSimplesReforma({ anexo: 'MEI', rbt12: 0, receitaMes: 0 }, ANEXO_MEI, [])
    expect(r.ok).toBe(true)
    expect(r.valorDas).toBe(7)
    expect(r.dasFixo).toBe(7)
  })
})

// ---------------------------------------------------------------------------
// 2. Motor A × B (art. 22-A) — CASO OBRIGATÓRIO da planilha
// ---------------------------------------------------------------------------

describe('simplesReformaSimulador — motor A × B (art. 22-A)', () => {
  it('usa os padrões da planilha: alíq. de referência 10,5% e 40% B2B', () => {
    expect(ALIQUOTA_REFERENCIA_B).toBe(10.5)
    expect(PCT_B2B_PADRAO).toBe(40)
  })

  it('CASO DA PLANILHA: Anexo I faixa 3, receita 50.000, 40% B2B, compras 20.000 @ 10,5%', () => {
    const r = calcularCaminhosArt22a(entradaPlanilha())
    expect(r.ok).toBe(true)
    expect(r.faixa).toBe(3)
    // (600.000 × 9,5% − 13.860) ÷ 600.000 = 7,19%
    expect(r.aliquotaEfetivaPct).toBeCloseTo(7.19, 2)
    // Caminho A: DAS cheio = 50.000 × 7,19% = 3.595,00 → 7,19% da receita
    expect(r.caminhoA.custoMensal).toBeCloseTo(3_595.0, 2)
    expect(r.caminhoA.custoPctReceita).toBeCloseTo(7.19, 2)
    // Caminho B: DAS reduzido + CBS/IBS por fora − créditos das compras
    //  3.595,00 − 557,225 (fatia 15,5%) + 5.250,00 (50.000 × 10,5%) − 2.100,00 (20.000 × 10,5%)
    //  = 6.187,775 → 6.187,78 → 12,38% da receita
    expect(r.caminhoB.custoMensal).toBeCloseTo(6_187.78, 2)
    expect(r.caminhoB.custoPctReceita).toBeCloseTo(12.38, 2)
    // Diferença B − A
    expect(r.diferencaBA).toBeCloseTo(2_592.78, 2)
  })

  it('crédito B2B: limitado à fatia no caminho A, integral no caminho B', () => {
    const r = calcularCaminhosArt22a(entradaPlanilha())
    // Caminho A: fatia CBS+IBS do DAS (557,225) × 40% B2B = 222,89
    expect(r.caminhoA.creditoExtraClienteB2b).toBeCloseTo(222.89, 2)
    // Caminho B: crédito integral = 50.000 × 40% × 10,5% = 2.100,00
    expect(r.caminhoB.creditoExtraClienteB2b).toBeCloseTo(2_100.0, 2)
    // crédito extra que o cliente ganha ao trocar A → B = 2.100 − 222,89
    const extra = r.caminhoB.creditoExtraClienteB2b - r.caminhoA.creditoExtraClienteB2b
    expect(extra).toBeCloseTo(1_877.11, 2)
  })

  it('campos de eco: entrada, fontes e rótulos dos caminhos', () => {
    const r = calcularCaminhosArt22a(entradaPlanilha())
    expect(r.anexo).toBe('I')
    expect(r.rotuloAnexo).toContain('Anexo I')
    expect(r.receitaMes).toBe(50_000)
    expect(r.pctB2b).toBe(40)
    expect(r.comprasComCredito).toBe(20_000)
    expect(r.aliquotaComprasPct).toBe(10.5)
    expect(r.fontes.art22a).toContain('22-A')
    expect(r.fontes.art58).toContain('58')
    expect(r.fontes.art47_9).toContain('47')
    expect(r.caminhoA.rotulo).toContain('Caminho A')
    expect(r.caminhoB.rotulo).toContain('Caminho B')
  })

  it('memória de cálculo por caminho: cita valores, fontes e marcas', () => {
    const r = calcularCaminhosArt22a(entradaPlanilha())
    const memoriaA = r.caminhoA.memoria
    const memoriaB = r.caminhoB.memoria

    // Caminho A — DAS cheio, fatia e crédito limitado (CONFIRMADO)
    expect(memoriaA.map((l) => l.etapa)).toEqual([
      'A1. Faixa do anexo pela receita do mês',
      'A2. Alíquota efetiva',
      'A3. DAS do mês (caminho A)',
      'A4. Fatia de CBS + IBS dentro do DAS',
      'A5. Custo do caminho A',
      'A6. Crédito do cliente B2B (limitado à fatia do DAS)',
    ])
    const passoA3 = memoriaA.find((l) => l.etapa.startsWith('A3.'))!
    expect(passoA3.valor).toContain('R$ 3.595,00')
    expect(passoA3.formula).toContain('7,19%')
    const passoA4 = memoriaA.find((l) => l.etapa.startsWith('A4.'))!
    expect(passoA4.fonteLegal).toContain('art. 36') // LC 214/2025, partilha do DAS
    const passoA6 = memoriaA.find((l) => l.etapa.startsWith('A6.'))!
    expect(passoA6.fonteLegal).toContain('58') // Res. CGSN 140, art. 58 §§ 4º/7º
    expect(passoA6.marca).toBe('CONFIRMADO')

    // Caminho B — DAS reduzido + CBS/IBS por fora − créditos das compras
    const etapasB = memoriaB.map((l) => l.etapa)
    expect(etapasB.some((e) => e.includes('DAS reduzido'))).toBe(true)
    expect(etapasB.some((e) => e.includes('por fora'))).toBe(true)
    expect(etapasB.some((e) => e.toLowerCase().includes('créditos das compras'))).toBe(true)
    const passoDasReduzido = memoriaB.find((l) => l.etapa.includes('DAS reduzido'))!
    expect(passoDasReduzido.fonteLegal).toContain('22-A')
    const passoPorFora = memoriaB.find((l) => l.etapa.includes('por fora'))!
    // alíquota de referência é estimativa → VALIDAR
    expect(passoPorFora.marca).toBe('VALIDAR')
    const passoCreditos = memoriaB.find((l) =>
      l.etapa.toLowerCase().includes('créditos das compras'),
    )!
    expect(passoCreditos.valor).toContain('R$ 2.100,00')
    // passo final do crédito integral do cliente B2B (art. 47 § 9º I)
    const passoCreditoCliente = memoriaB.find((l) => l.etapa.includes('B2B'))!
    expect(passoCreditoCliente.fonteLegal).toContain('47')
    expect(passoCreditoCliente.marca).toBe('CONFIRMADO')

    // numeração sequencial dentro de cada memória
    expect(memoriaA.map((l) => l.ordem)).toEqual(memoriaA.map((_, i) => i + 1))
    expect(memoriaB.map((l) => l.ordem)).toEqual(memoriaB.map((_, i) => i + 1))
    // só existem as 3 marcas do padrão
    for (const l of [...memoriaA, ...memoriaB]) {
      expect(['CONFIRMADO', 'SECUNDÁRIO', 'VALIDAR']).toContain(l.marca)
    }
  })

  it('guardas: MEI, receita zerada/negativa, acima do teto e anexo ausente não simulam', () => {
    expect(calcularCaminhosArt22a(entradaPlanilha({ anexo: ANEXO_MEI })).erro).toContain('MEI')
    expect(calcularCaminhosArt22a(entradaPlanilha({ receitaMes: 0 })).erro).toContain('receita')
    expect(calcularCaminhosArt22a(entradaPlanilha({ receitaMes: 4_800_001 })).erro).toContain(
      'teto',
    )
    expect(calcularCaminhosArt22a(entradaPlanilha({ anexo: undefined })).erro).toContain('Anexo')
  })

  it('coerência: diferencaBA = caminhoB − caminhoA em todos os cenários', () => {
    const cenarios: Array<Partial<EntradaCaminhos>> = [
      {},
      { pctB2b: 100 },
      { pctB2b: 0 },
      { comprasComCredito: 0 },
      { aliquotaComprasPct: 18 },
      { receitaMes: 120_000 },
    ]
    for (const c of cenarios) {
      const r: ResultadoCaminhos = calcularCaminhosArt22a(entradaPlanilha(c))
      expect(r.ok).toBe(true)
      expect(r.diferencaBA).toBeCloseTo(r.caminhoB.custoMensal - r.caminhoA.custoMensal, 2)
    }
  })

  it('caminho B sem compras com crédito fica bem mais caro que A (só o por fora entra)', () => {
    const r = calcularCaminhosArt22a(entradaPlanilha({ comprasComCredito: 0 }))
    // B = 3.595 − 557,225 + 5.250 = 8.287,775
    expect(r.caminhoB.custoMensal).toBeCloseTo(8_287.78, 2)
    expect(r.diferencaBA).toBeCloseTo(4_692.78, 2)
  })
})

// ---------------------------------------------------------------------------
// 3. Contrato LEGADO (v0.0.582) — congelado até a fatia 3 da UI
// ---------------------------------------------------------------------------

describe('simplesReformaSimuladorLegado — contrato congelado v0.0.582', () => {
  it('exporta calcularSimuladorSimplesRegular pelo mesmo caminho (compatibilidade de import)', () => {
    expect(typeof calcularSimuladorSimplesRegular).toBe('function')
  })
})
