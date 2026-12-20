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

/**
 * Testes de regressão dos motores do módulo "Simples na Reforma":
 *  - calculadora DAS 2027 (src/lib/simplesReforma.ts)
 *  - simulador Simples × Regime Regular (src/lib/simplesReformaSimulador.ts)
 *
 * Travam fórmula (alíquota efetiva, DAS, partilha, DAS reduzido art. 22-A,
 * crédito B2B art. 58 §§ 4º/7º, desconto para empatar), parâmetros
 * (partilha-padrão CBS 15,33% / IBS 0,17%, alíq. de referência 10,5%,
 * presunções do lado regular) e marcas CONFIRMADO/SECUNDÁRIO/VALIDAR —
 * a memória de cálculo deve continuar refletindo exatamente o que o motor
 * calcula. Fixtures sintéticas com valores inventados (não são as tabelas
 * do banco da migração 0116, que o motor lê em tempo real).
 */

// ---------------------------------------------------------------------------
// Fixtures sintéticas
// ---------------------------------------------------------------------------

function faixa(parcial: Partial<TabelaFaixa> & { aliquota_nominal: number }): TabelaFaixa {
  return { anexo: 'III', ...parcial } as TabelaFaixa
}

/** Anexo III sintético, 5 faixas, sem partilha gravada (testa o fallback). */
const ANEXO_III: TabelaAnexo = {
  id: 'anx3',
  anexo: 'III',
  rotulo: 'Anexo III (serviços com Fator R)',
  fator_r: true,
  teto_iss_5_faixa: true,
}

const FAIXAS_III: TabelaFaixa[] = [
  faixa({
    faixa: 1,
    rbt12_inicial: 0,
    rbt12_final: 180_000,
    aliquota_nominal: 6,
    parcela_a_deduzir: 0,
  }),
  faixa({
    faixa: 2,
    rbt12_inicial: 180_000,
    rbt12_final: 360_000,
    aliquota_nominal: 11.2,
    parcela_a_deduzir: 9_360,
  }),
  faixa({
    faixa: 3,
    rbt12_inicial: 360_000,
    rbt12_final: 720_000,
    aliquota_nominal: 13.5,
    parcela_a_deduzir: 17_640,
  }),
  faixa({
    faixa: 4,
    rbt12_inicial: 720_000,
    rbt12_final: 1_800_000,
    aliquota_nominal: 16,
    parcela_a_deduzir: 35_640,
  }),
  faixa({
    faixa: 5,
    rbt12_inicial: 1_800_000,
    rbt12_final: 4_800_000,
    aliquota_nominal: 21,
    parcela_a_deduzir: 93_600,
    pct_iss_fixado: 5,
    pct_cbs: 15.33,
    pct_ibs: 0.17,
  }),
]

const ANEXO_COMERCIO: TabelaAnexo = {
  id: 'anx1',
  anexo: 'I',
  rotulo: 'Anexo I (comércio)',
}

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

// ---------------------------------------------------------------------------
// Calculadora DAS (parte 1)
// ---------------------------------------------------------------------------

describe('simplesReforma — calculadora DAS 2027', () => {
  it('fator R: folha12/RBT12 ≥ 28% → III, < 28% → V', () => {
    expect(inferirAnexoPorFatorR(36_000, 120_000).anexo).toBe('III') // 30%
    expect(inferirAnexoPorFatorR(27_999, 100_000).anexo).toBe('V') // 27,999%
  })

  it('alíquota efetiva = (RBT12 × alíq. nominal − PD) ÷ RBT12', () => {
    const r = calcularSimplesReforma(
      { anexo: 'I', rbt12: 240_000, receitaMes: 20_000 },
      ANEXO_COMERCIO,
      FAIXAS_I,
    )
    expect(r.ok).toBe(true)
    // (240000 × 11,2% − 9360) ÷ 240000 = 7,3%
    expect(r.numeroFaixa).toBe(2)
    expect(r.aliquotaEfetiva).toBe(7.3)
    expect(r.valorDas).toBe(1_460) // 20000 × 7,3%
  })

  it('partilha-padrão 2027–2028: CBS 15,33% e IBS 0,17% quando a faixa não traz %', () => {
    const r = calcularSimplesReforma(
      { anexo: 'I', rbt12: 120_000, receitaMes: 10_000 },
      ANEXO_COMERCIO,
      FAIXAS_I,
    )
    expect(r.ok).toBe(true)
    const cbs = r.partes.find((p) => p.sigla === 'CBS')
    const ibs = r.partes.find((p) => p.sigla === 'IBS')
    expect(cbs?.percentual).toBe(15.33)
    expect(cbs?.valor).toBe(91.98) // 600 × 15,33%
    expect(ibs?.percentual).toBe(0.17)
    expect(ibs?.valor).toBe(1.02) // 600 × 0,17%
  })

  it('memória de cálculo registra na ordem correta e reflete o valor calculado', () => {
    const r = calcularSimplesReforma(
      { anexo: 'I', rbt12: 240_000, receitaMes: 20_000 },
      ANEXO_COMERCIO,
      FAIXAS_I,
    )
    expect(r.memoria.map((l) => l.etapa)).toEqual([
      '1. RBT12',
      '2. Faixa localizada',
      '3. Alíquota nominal',
      '4. Parcela a deduzir (PD)',
      '5. Alíquota efetiva',
      '6. DAS do mês',
      '7. Partilha por tributo',
      '8. Verificação: teto de ISS de 5%',
    ])
    // passo 5 cita a fórmula com os valores dos passos 1, 3 e 4
    const passo5 = r.memoria[4]
    expect(passo5.formula).toContain('R$ 240.000,00')
    expect(passo5.formula).toContain('11,20%')
    expect(passo5.formula).toContain('R$ 9.360,00')
    expect(passo5.valor).toBe('7,30%')
    // passo 6 é receita × efetiva, igual ao valorDas do resultado
    const passo6 = r.memoria[5]
    expect(passo6.valor).toContain('R$ 1.460,00')
    // passo 7 lista CBS e IBS com os mesmos valores de `partes`
    const passo7 = r.memoria[6]
    expect(passo7.valor).toContain('CBS R$ 223,82 (15,33%)')
    expect(passo7.valor).toContain('IBS R$ 2,48 (0,17%)')
    const passos = r.memoria.map((l) => l.ordem)
    expect(passos).toEqual([1, 2, 3, 4, 5, 6, 7, 8])
    // só há marcas do padrão CONFIRMADO/VALIDAR na calculadora
    for (const l of r.memoria) {
      expect(['CONFIRMADO', 'VALIDAR']).toContain(l.marca)
    }
  })

  it('teto de ISS de 5% aplicado só na 5ª faixa dos anexos com a marca', () => {
    const r5 = calcularSimplesReforma(
      { anexo: 'III', rbt12: 2_400_000, receitaMes: 200_000, folha12: 700_000 },
      ANEXO_III,
      FAIXAS_III,
    )
    expect(r5.tetoIssAplicado).toBe(true)
    const iss = r5.partes.find((p) => p.sigla === 'ISS')
    expect(iss?.percentual).toBe(5)

    const r4 = calcularSimplesReforma(
      { anexo: 'III', rbt12: 900_000, receitaMes: 75_000, folha12: 260_000 },
      ANEXO_III,
      FAIXAS_III,
    )
    expect(r4.numeroFaixa).toBe(4)
    expect(r4.tetoIssAplicado).toBeUndefined()
  })

  it('RBT12 acima do teto de R$ 4,8 milhões bloqueia o cálculo', () => {
    const r = calcularSimplesReforma(
      { anexo: 'I', rbt12: 4_800_001, receitaMes: 100 },
      ANEXO_COMERCIO,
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
    const cbs = r.partes.find((p) => p.sigla === 'CBS')
    const ibs = r.partes.find((p) => p.sigla === 'IBS')
    expect(cbs?.valor).toBeCloseTo(0.994, 3)
    expect(ibs?.valor).toBeCloseTo(0.006, 3)
  })
})

// ---------------------------------------------------------------------------
// Simulador Simples × Regime Regular (parte 2)
// ---------------------------------------------------------------------------

function entrada(parcial: Partial<EntradaSimulador>): EntradaSimulador {
  return {
    anexo: ANEXO_III,
    faixas: FAIXAS_III,
    receitaAnual: 1_200_000,
    custoAdicionalRegular: 'lucro_presumido',
    perfilClientes: 'b2b',
    folha12: 400_000,
    ...parcial,
  }
}

describe('simplesReformaSimulador — Simples × Regime Regular', () => {
  // Receita 1,2M → RBT12 100k → 1ª faixa do Anexo III (6%, sem PD).
  // DAS anual = 1.200.000 × 6% = 72.000
  const r = calcularSimuladorSimplesRegular(entrada({}))

  it('lado Simples: DAS anual e DAS reduzido do art. 22-A', () => {
    expect(r.ok).toBe(true)
    expect(r.dasSimples.dasAnual).toBe(72_000)
    // fatia CBS+IBS com fallback 15,5% → 11.160
    expect(r.dasSimples.dasParteCbsIbs).toBe(11_160)
    expect(r.dasSimples.dasReduzidoAnual).toBe(60_840)
    // carga total = DAS reduzido + CBS/IBS por fora = DAS cheio
    expect(r.dasSimples.cargaTotal).toBe(72_000)
  })

  it('lado regular Presumido: estimativa (receita × 12% × 34%) + (receita × 3,65%)', () => {
    // 1.200.000 × 0,12 × 0,34 = 48.960; 1.200.000 × 0,0365 = 43.800 → 92.760
    expect(r.regular.cargaTotal).toBe(92_760)
    expect(r.economiaSimples).toBe(20_760)
  })

  it('lado regular Lucro Real: estimativa (receita × 8% × 34%) + (receita × 9,25%)', () => {
    const rReal = calcularSimuladorSimplesRegular(entrada({ custoAdicionalRegular: 'lucro_real' }))
    // 1.200.000 × 0,08 × 0,34 = 32.640; 1.200.000 × 0,0925 = 111.000 → 143.640
    expect(rReal.regular.cargaTotal).toBe(143_640)
    expect(rReal.economiaSimples).toBe(71_640)
  })

  it('crédito B2B do cliente: limitado à fatia do DAS (art. 58 §§ 4º/7º)', () => {
    // crédito no Simples = DAS anual × 15,5% × 100% = 11.160
    expect(r.creditoClienteSimples).toBe(11_160)
    // crédito cheio no regular = receita B2B × 10,5% (CBS 10,4 + IBS 0,1)
    expect(r.creditoClienteRegular).toBe(126_000)
    // desconto para empatar = (126.000 − 11.160) ÷ 1.200.000 = 9,57%
    expect(r.descontoParaEmpatar).toBe(9.57)
  })

  it('receita 100% B2C não gera crédito nem desconto para empatar', () => {
    const rB2c = calcularSimuladorSimplesRegular(entrada({ perfilClientes: 'b2c' }))
    expect(rB2c.creditoClienteSimples).toBe(0)
    expect(rB2c.creditoClienteRegular).toBe(0)
    expect(rB2c.descontoParaEmpatar).toBe(0)
    const passoB2c = rB2c.dasSimples.memoria.find((l) => l.etapa.startsWith('8.'))
    expect(passoB2c?.valor).toBe('Não se aplica')
  })

  it('perfil misto usa peso de 50% no crédito B2B', () => {
    const rMisto = calcularSimuladorSimplesRegular(entrada({ perfilClientes: 'misto' }))
    expect(rMisto.creditoClienteSimples).toBe(5_580) // 11.160 × 50%
    expect(rMisto.creditoClienteRegular).toBe(63_000) // 126.000 × 50%
  })

  it('marcas: regras confirmadas CONFIRMADO, estimativas de alíquotas VALIDAR, referências SECUNDÁRIO', () => {
    const passosSimples = r.dasSimples.memoria
    const porEtapa = (prefixo: string) => passosSimples.find((l) => l.etapa.startsWith(prefixo))
    // passos legais (faixa, efetiva, DAS, fatia, DAS reduzido, crédito limitado)
    expect(porEtapa('1. Faixa')?.marca).toBe('CONFIRMADO')
    expect(porEtapa('2. Alíquota efetiva')?.marca).toBe('CONFIRMADO')
    expect(porEtapa('3. DAS anual')?.marca).toBe('CONFIRMADO')
    expect(porEtapa('4. Fatia')?.marca).toBe('CONFIRMADO')
    expect(porEtapa('5. DAS reduzido')?.marca).toBe('CONFIRMADO')
    expect(porEtapa('8. Crédito limitado')?.marca).toBe('CONFIRMADO')
    // estimativas pendentes de regulamentação (LC 214/2025, art. 349)
    expect(porEtapa('6. CBS + IBS por fora')?.marca).toBe('VALIDAR')
    expect(porEtapa('7. Carga total')?.marca).toBe('VALIDAR')
    expect(porEtapa('9. Crédito do cliente')?.marca).toBe('VALIDAR')
    expect(porEtapa('10. Descasamento')?.marca).toBe('VALIDAR')
    // lado regular inteiro é estimativa
    expect(r.regular.memoria[0].marca).toBe('VALIDAR')
    expect(r.regular.memoria[1].marca).toBe('SECUNDÁRIO')
    // memória B2B exposta = passos 8–10 do lado Simples
    expect(r.memoriaB2b.map((l) => l.ordem)).toEqual([8, 9, 10])
  })

  it('Fator R entra como passo 0 da memória e renumera as linhas seguintes', () => {
    const linhas = r.dasSimples.memoria.map((l) => l.etapa)
    expect(linhas[0]).toBe('0. Verificação do Fator R')
    expect(r.fatorR).toBe(40) // folha 400k ÷ RBT12 100k
    expect(r.anexoSugerido).toBe('III')
    expect(r.dasSimples.memoria.map((l) => l.ordem)).toEqual(
      r.dasSimples.memoria.map((_, i) => i + 1),
    )
  })

  it('guardas: MEI, receita zerada, acima do teto e anexo ausente não simulam', () => {
    expect(calcularSimuladorSimplesRegular(entrada({ anexo: ANEXO_MEI })).erro).toContain('MEI')
    expect(calcularSimuladorSimplesRegular(entrada({ receitaAnual: 0 })).erro).toContain(
      'receita anual',
    )
    expect(calcularSimuladorSimplesRegular(entrada({ receitaAnual: 4_800_001 })).erro).toContain(
      'teto',
    )
    expect(calcularSimuladorSimplesRegular(entrada({ anexo: undefined })).erro).toContain('Anexo')
  })

  it('coerência memória × motor: fórmulas citam os valores calculados', () => {
    const passo3 = r.dasSimples.memoria.find((l) => l.etapa.startsWith('3.'))
    expect(passo3?.valor).toContain('R$ 72.000,00')
    const passo5 = r.dasSimples.memoria.find((l) => l.etapa.startsWith('5.'))
    expect(passo5?.formula).toContain('R$ 72.000,00')
    expect(passo5?.formula).toContain('R$ 11.160,00')
    expect(passo5?.valor).toContain('R$ 60.840,00')
    const passo10 = r.dasSimples.memoria.find((l) => l.etapa.startsWith('10.'))
    expect(passo10?.valor).toContain('9,57%')
  })
})
