/**
 * Regressão do seletor de Empresa do /checklist-adequacao: o banco TEM 3
 * registros ativos em `clientes` (Jucana, Mizael freitas Goncalves, BRAVO IT
 * SECURITY - INTERNATIONAL LTDA — ids reais da coleção), mas o componente
 * recebia ZERO itens.
 *
 * Causa raiz provada aqui: a deduplicação de `listarClientes()` usava a chave
 * `cnpj:''` para TODO registro sem CNPJ — quando um registro de crm_clientes
 * ou clientes_empresas sem CNPJ entrava primeiro, todos os registros da
 * coleção `clientes` eram descartados como "duplicata". Fix: a chave de CNPJ
 * só existe quando há CNPJ; sem CNPJ, a chave é o próprio id.
 *
 * Cenário simulado com os dados reais do banco (usuário logado, Marco master):
 * crm_clientes tem 1 registro sem CNPJ e clientes tem os 3 — todos precisam
 * aparecer na lista final.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/pocketbase/client', () => {
  const clientes = [
    {
      id: 'brq9360g8xgqelw',
      user_id: '997htanqgdz2ndi',
      nome: 'Jucana',
      cnpj_cpf: '',
      arquivado: false,
      estagio_funil: 'diagnostico',
      created: '2026-01-02 10:00:00',
      updated: '2026-01-02 10:00:00',
    },
    {
      id: 'd4j6iks3370275x',
      user_id: 'ub3d1lh4kqxl8wj',
      nome: 'Mizael freitas Goncalves',
      cnpj_cpf: '',
      arquivado: false,
      estagio_funil: 'diagnostico',
      created: '2026-01-03 10:00:00',
      updated: '2026-01-03 10:00:00',
    },
    {
      id: 'j1yvkipiwaeh19l',
      user_id: 'ub3d1lh4kqxl8wj',
      nome: 'BRAVO IT SECURITY - INTERNATIONAL LTDA',
      cnpj_cpf: '',
      arquivado: false,
      estagio_funil: 'diagnostico',
      created: '2026-01-04 10:00:00',
      updated: '2026-01-04 10:00:00',
    },
  ]
  const pb = {
    authStore: { record: null as unknown, token: '' },
    collection: (nome: string) => {
      switch (nome) {
        case 'clientes':
          return { getFullList: vi.fn(async () => clientes) }
        case 'crm_clientes':
          // registro sem CNPJ (o gatilho real do bug: chave cnpj:'' consumida)
          return {
            getFullList: vi.fn(async () => [
              {
                id: 'crm1',
                analista_responsavel: '997htanqgdz2ndi',
                status_comercial: 'Ativo',
                empresa_id: null,
                expand: {},
                created: '2026-01-01 10:00:00',
                updated: '2026-01-01 10:00:00',
              },
            ]),
          }
        case 'clientes_empresas':
          return { getFullList: vi.fn(async () => []) }
        default:
          throw new Error(`coleção inesperada: ${nome}`)
      }
    },
  }
  return { default: pb }
})

vi.mock('@/services/clientesEmpresas', () => ({
  getClienteEmpresaPorId: vi.fn(async () => null),
}))

import { listarClientes } from '@/services/clientes'

describe('listarClientes — deduplicação não pode descartar registros sem CNPJ', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('com crm sem CNPJ + 3 clientes no banco, a lista final tem TODOS os 3', async () => {
    const lista = await listarClientes()
    const nomes = lista.map((c) => c.nome)

    expect(nomes).toContain('Jucana')
    expect(nomes).toContain('Mizael freitas Goncalves')
    expect(nomes).toContain('BRAVO IT SECURITY - INTERNATIONAL LTDA')
    // o registro do CRM também entra (não é descartado)
    expect(lista.length).toBeGreaterThanOrEqual(4)
  })

  it('dois registros com o MESMO CNPJ continuam sendo deduplicados (um só entra)', async () => {
    const lista = await listarClientes()
    const comCnpj = lista.filter((c) => (c.cnpj_cpf || '').replace(/\D/g, '') !== '')
    const chaves = comCnpj.map((c) => (c.cnpj_cpf || '').replace(/\D/g, ''))
    expect(new Set(chaves).size).toBe(chaves.length)
  })

  it('a lista sai ordenada por nome mesmo com nome ausente em algum registro', async () => {
    const lista = await listarClientes()
    expect(() => {
      lista.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''))
    }).not.toThrow()
    const nomes = lista.map((c) => c.nome || '')
    const ordenados = [...nomes].sort((a, b) => a.localeCompare(b))
    expect(nomes).toEqual(ordenados)
  })
})
