/**
 * Testes do motor IBS/CBS de serviços (src/lib/servicosReforma.ts) — módulo
 * "Serviços na Reforma Tributária" (Fatia 1).
 *
 * Os casos obrigatórios vêm da planilha "Serviços na Reforma Tributária 2027"
 * do usuário (e são os mesmos números da validação do pedido):
 *  1. Redução 30% em 2027 (IBS 0,1% × 70% e CBS 10,4% × 70%):
 *     R$ 10.000 → IBS 7,00 e CBS 728,00.
 *  2. Redução 60% em 2027: 10.000 × 10,5% × (1−0,60) = R$ 420,00 (total CBS+IBS).
 *  3. Caso "Meus Serviços" (redução 30%): R$ 735,00 de CBS+IBS.
 *  4. 200025 Pronun (IBS 60% / CBS 100% — reduções DIVERGENTES) em 2027:
 *     R$ 10.000 → IBS 42,00 (0,1% × 40%) e CBS 0 (10,4% × 0).
 *
 * Parametros fixados via PARAMETROS_PADRAO (função pura, sem banco).
 */
import { describe, it, expect } from 'vitest'
import {
  calcularServico,
  marcaDoAno,
  PARAMETROS_PADRAO,
  AVISO_CBS_2028,
} from '@/lib/servicosReforma'

const itens = {
  regraGeral: { reducao_ibs: 0, reducao_cbs: 0 },
  reducao30: { reducao_ibs: 30, reducao_cbs: 30 },
  reducao60: { reducao_ibs: 60, reducao_cbs: 60 },
  reducao70: { reducao_ibs: 70, reducao_cbs: 70 },
  pronun: { reducao_ibs: 60, reducao_cbs: 100 },
  hotelaria: { reducao_ibs: 40, reducao_cbs: 40 },
}

describe('marcas de confiança por ano', () => {
  it('2026 e 2027 são CONFIRMADO', () => {
    expect(marcaDoAno(2026)).toBe('CONFIRMADO')
    expect(marcaDoAno(2027)).toBe('CONFIRMADO')
  })
  it('2028 em diante é VALIDAR', () => {
    for (const ano of [2028, 2029, 2030, 2031, 2032, 2033]) {
      expect(marcaDoAno(ano)).toBe('VALIDAR')
    }
  })
})

describe('calcularServico — casos da planilha', () => {
  it('redução 30% em 2027: 10.000 → IBS 7,00 e CBS 728,00', () => {
    const r = calcularServico(10_000, 2027, itens.reducao30)
    // IBS: 10.000 × 0,1% × 70% = 7,00
    expect(r.aliquotaIbs).toBe(0.1)
    expect(r.aliquotaIbsEfetiva).toBeCloseTo(0.07, 6)
    expect(r.ibs).toBe(7)
    // CBS: 10.000 × 10,4% × 70% = 728,00
    expect(r.aliquotaCbs).toBe(10.4)
    expect(r.aliquotaCbsEfetiva).toBeCloseTo(7.28, 6)
    expect(r.cbs).toBe(728)
    expect(r.total).toBeCloseTo(10_735, 2)
    expect(r.marca).toBe('CONFIRMADO')
    expect(r.avisos).toHaveLength(0)
  })

  it('redução 60% em 2027: 10.000 × 10,5% × 0,4 = 420,00 de CBS+IBS', () => {
    const r = calcularServico(10_000, 2027, itens.reducao60)
    expect(r.ibs + r.cbs).toBe(420)
    // IBS: 0,1% × 40% = 0,04% → 4,00
    expect(r.ibs).toBeCloseTo(4, 2)
    // CBS: 10,4% × 40% = 4,16% → 416,00
    expect(r.cbs).toBeCloseTo(416, 2)
    expect(r.total).toBeCloseTo(10_420, 2)
  })

  it('caso Meus Serviços (redução 30%): R$ 735,00 de CBS+IBS', () => {
    const r = calcularServico(10_000, 2027, itens.reducao30)
    expect(r.ibs + r.cbs).toBe(735)
  })

  it('reduções divergentes (200025 Pronun: IBS 60% / CBS 100%) em 2027', () => {
    const r = calcularServico(10_000, 2027, itens.pronun)
    // IBS: 0,1% × (1−0,60) = 0,04% → 4,00; CBS: 10,4% × (1−1) = 0
    expect(r.ibs).toBe(4)
    expect(r.cbs).toBe(0)
    expect(r.total).toBe(10_004)
  })

  it('regra geral (000001) em 2027: 10.000 → IBS 10,00 e CBS 1.040,00', () => {
    const r = calcularServico(10_000, 2027, itens.regraGeral)
    expect(r.ibs).toBe(10)
    expect(r.cbs).toBe(1_040)
    expect(r.total).toBe(10_750)
  })

  it('redução 70% (locação 200027) em 2026: IBS 0,03% e CBS 0,27% efetivas', () => {
    const r = calcularServico(10_000, 2026, itens.reducao70)
    expect(r.aliquotaIbsEfetiva).toBeCloseTo(0.03, 6)
    expect(r.aliquotaCbsEfetiva).toBeCloseTo(0.27, 6)
    expect(r.ibs).toBe(3)
    expect(r.cbs).toBe(27)
  })
})

describe('avisos de VALIDAR', () => {
  it('2028 traz o aviso fixo da CBS', () => {
    const r = calcularServico(10_000, 2028, itens.regraGeral)
    expect(r.marca).toBe('VALIDAR')
    expect(r.avisos.some((a) => a.mensagem === AVISO_CBS_2028)).toBe(true)
    expect(r.avisos[0].mensagem).toBe('CBS de 2028 ainda não fixada pelo Senado')
  })

  it('2029+ traz aviso da transição do IBS', () => {
    const r = calcularServico(10_000, 2029, itens.regraGeral)
    expect(r.marca).toBe('VALIDAR')
    expect(r.avisos.length).toBeGreaterThan(0)
    expect(r.avisos[0].mensagem).toContain('2029')
  })

  it('2026/2027 não geram avisos', () => {
    expect(calcularServico(1_000, 2026, itens.regraGeral).avisos).toHaveLength(0)
    expect(calcularServico(1_000, 2027, itens.hotelaria).avisos).toHaveLength(0)
  })
})

describe('parâmetros padrão', () => {
  it('espelham a Res. Senado 61/2026 (2026: 0,9/0,1; 2027: 10,4/0,1)', () => {
    const p2026 = PARAMETROS_PADRAO.find((p) => p.ano === 2026)!
    const p2027 = PARAMETROS_PADRAO.find((p) => p.ano === 2027)!
    expect(p2026.cbs).toBe(0.9)
    expect(p2026.ibs).toBe(0.1)
    expect(p2026.marca).toBe('CONFIRMADO')
    expect(p2027.cbs).toBe(10.4)
    expect(p2027.ibs).toBe(0.1)
    expect(p2027.marca).toBe('CONFIRMADO')
  })

  it('transição do IBS 2029–2033: 10/20/30/40/100%', () => {
    const transicao = PARAMETROS_PADRAO.filter((p) => p.ano >= 2029)
    expect(transicao.map((p) => p.ibs)).toEqual([10, 20, 30, 40, 100])
    expect(transicao.map((p) => p.icms_iss_pct)).toEqual([90, 80, 70, 60, 0])
  })

  it('rejeita valor não positivo e ano fora do intervalo', () => {
    expect(() => calcularServico(0, 2027, itens.regraGeral)).toThrow()
    expect(() => calcularServico(-100, 2027, itens.regraGeral)).toThrow()
    expect(() => calcularServico(1_000, 2025, itens.regraGeral)).toThrow()
    expect(() => calcularServico(1_000, 2034, itens.regraGeral)).toThrow()
  })
})
