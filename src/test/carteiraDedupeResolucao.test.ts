/**
 * Regressão v0.0.480 — três bugs da /carteira + /clientes/:id:
 *
 * (1) CARDS DUPLICADOS: a mesma empresa existe em `clientes` E
 *     `clientes_empresas` com o mesmo CNPJ; a carga inicial do
 *     useCarteiraPaginada sobrescrevia a lista com o lote cru, rendendo DOIS
 *     cards por empresa. Fix: deduplicar por CNPJ/id/empresa_id na carga
 *     inicial também (deduplicarClientes), preservando a paginação por fonte.
 *
 * (2) CLIENTE NÃO ENCONTRADO: abrir /clientes/:id pelo id de clientes_empresas
 *     falhava porque a resolução inversa (empresa → cliente) não procurava o
 *     correspondente na coleção `clientes` pelo CNPJ. Fix: procurar por CNPJ
 *     limpo (~) e abrir o cliente canônico (com empresa_id preenchido).
 *
 * (3) EVIDÊNCIAS ZERADAS: os itens do checklist vivem com `empresa` = id de
 *     clientes_empresas; a aba consultava pelo id do card (cliente). Fix no
 *     DetalheCliente (carregarDados): consultar pelo id da empresa resolvido.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/lib/pocketbase/client', () => {
  // Dados REAIS do banco (relato do usuário):
  const clientes = [
    {
      id: 'd4j6iks3370275x',
      user_id: 'ub3d1lh4kqxl8wj',
      nome: 'Mizael freitas Goncalves',
      cnpj_cpf: '14130333000140',
      uf: 'PA',
      segmento: 'Serviços',
      regime_atual: 'Simples Nacional',
      email: 'mgmusicbelem@yahoo.com.br',
      telefone: '91980244694',
      arquivado: false,
      estagio_funil: 'diagnostico',
      created: '2026-11-11 11:24:32',
      updated: '2026-11-22 22:12:06',
    },
    {
      id: 'j1yvkipiwaeh19l',
      user_id: 'ub3d1lh4kqxl8wj',
      nome: 'BRAVO IT SECURITY - INTERNATIONAL LTDA',
      cnpj_cpf: '44461692000140',
      uf: 'SP',
      segmento: 'Tecnologia',
      regime_atual: 'Lucro Presumido',
      email: 'fernando@rs41.com.br',
      telefone: '+55 (41) 99897-3537',
      arquivado: false,
      estagio_funil: 'diagnostico',
      created: '2026-11-22 03:14:18',
      updated: '2026-11-22 22:12:06',
    },
  ]
  const empresas = [
    {
      id: '479qud2jzxynfcq',
      user_id: 'ub3d1lh4kqxl8wj',
      nome_contato: 'Moises freitas Goncalves',
      nome_empresa: 'MIZAEL FREITAS GONCALVES',
      cnpj: '14.130.333/0001-40',
      email: 'mgmusicbelem@yahoo.com.br',
      telefone: '+55 (91) 98024-4694',
      uf_origem: 'SP',
      cidade: 'sp-sao-paulo',
      segmento: 'Serviços',
      regime_atual: 'Simples Nacional',
      estagio_funil: 'diagnostico',
      created: '2026-11-11 11:26:49',
      updated: '2026-11-22 22:12:06',
    },
    {
      id: 'om61kfi9rghwlet',
      user_id: 'ub3d1lh4kqxl8wj',
      nome_contato: 'Fernando Soares dos Santos',
      nome_empresa: 'BRAVO IT SECURITY - INTERNATIONAL LTDA',
      cnpj: '44.461.692/0001-40',
      email: 'fernando@rs41.com.br',
      telefone: '+55 (41) 99897-3537',
      uf_origem: 'SP',
      cidade: 'sp-barueri',
      segmento: 'Tecnologia',
      regime_atual: 'Lucro Presumido',
      estagio_funil: 'diagnostico',
      created: '2026-11-04 12:44:54',
      updated: '2026-11-22 22:12:06',
    },
  ]
  const pb = {
    authStore: {
      record: { id: 'ub3d1lh4kqxl8wj', email: 'tecnico@teste.com' },
      token: 'x',
    },
    collection: (nome: string) => ({
      getFullList: vi.fn(async () => {
        if (nome === 'clientes') return clientes
        if (nome === 'clientes_empresas') return empresas
        return []
      }),
      getList: vi.fn(async (_pag: number, _tam: number, opcoes?: { filter?: string }) => {
        const filtro = opcoes?.filter || ''
        if (nome === 'clientes') {
          // filtro do tipo: cnpj_cpf ~ "14130333..."
          const m = filtro.match(/"(\d{6,})"/)
          const limpo = m ? m[1] : ''
          return { items: clientes.filter((c) => c.cnpj_cpf.replace(/\D/g, '') === limpo) }
        }
        if (nome === 'clientes_empresas') {
          const m = filtro.match(/"([\d./-]{6,})"/)
          const limpo = m ? m[1].replace(/\D/g, '') : ''
          return { items: empresas.filter((e) => e.cnpj.replace(/\D/g, '') === limpo) }
        }
        return { items: [] }
      }),
      getOne: vi.fn(async (alvoId: string) => {
        const cli = clientes.find((c) => c.id === alvoId)
        if (cli) return cli
        const emp = empresas.find((e) => e.id === alvoId)
        if (emp) return emp
        throw new Error('registro inexistente')
      }),
    }),
  }
  return { default: pb }
})

vi.mock('@/services/clientesEmpresas', () => ({
  getClienteEmpresaPorId: vi.fn(async (alvoId: string) => {
    const { default: pb } = await import('@/lib/pocketbase/client')
    try {
      return await pb.collection('clientes_empresas').getOne(alvoId)
    } catch {
      return null
    }
  }),
  getClienteEmpresaPorCnpj: vi.fn(async () => null),
  getClienteEmpresaPorClienteAtivo: vi.fn(async () => null),
}))

import { deduplicarClientes } from '@/hooks/useCarteiraPaginada'
import { listarClientes, resolverClientePorIdOuEmpresa } from '@/services/clientes'
import { limparCnpj } from '@/services/carteiraPaginada'

const MIZAEL_CNPJ = '14130333000140'
const BRAVO_CNPJ = '44461692000140'

describe('v0.0.480 — dedupe de cards, resolução empresa→cliente e evidências', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('(1) a mesma empresa em duas coleções rende UM único card (carga inicial)', async () => {
    const lote = await listarClientes()
    // lote cru chega com os dois registros de cada empresa (card duplicado)
    const mizael = lote.filter((c) => limparCnpj(c.cnpj_cpf) === MIZAEL_CNPJ)
    const bravo = lote.filter((c) => limparCnpj(c.cnpj_cpf) === BRAVO_CNPJ)
    expect(mizael.length).toBe(2)
    expect(bravo.length).toBe(2)

    const unicos = deduplicarClientes(lote)
    const mizaelUnicos = unicos.filter((c) => limparCnpj(c.cnpj_cpf) === MIZAEL_CNPJ)
    const bravoUnicos = unicos.filter((c) => limparCnpj(c.cnpj_cpf) === BRAVO_CNPJ)
    expect(mizaelUnicos).toHaveLength(1)
    expect(bravoUnicos).toHaveLength(1)
  })

  it('(1b) registros sem CNPJ nunca compartilham chave de dedupe', () => {
    const unicos = deduplicarClientes([
      { id: 'a', nome: 'Sem CNPJ 1', cnpj_cpf: '' } as never,
      { id: 'b', nome: 'Sem CNPJ 2', cnpj_cpf: '' } as never,
    ])
    expect(unicos).toHaveLength(2)
  })

  it('(1c) empresa_id e crm_cliente_id também deduplicam', () => {
    const unicos = deduplicarClientes([
      { id: 'cli1', nome: 'Cliente', cnpj_cpf: '', empresa_id: 'emp1' } as never,
      { id: 'emp1', nome: 'Cliente (empresa)', cnpj_cpf: '' } as never,
    ])
    expect(unicos).toHaveLength(1)
  })

  it('(2) abrir pelo id da EMPRESA (479qud2jzxynfcq) acha o cliente canônico', async () => {
    const cli = await resolverClientePorIdOuEmpresa('479qud2jzxynfcq')
    expect(cli).not.toBeNull()
    expect(cli?.nome).toBe('Mizael freitas Goncalves')
    // id canônico = cliente; empresa resolvida preenchida → evidências consultam pela chave certa
    expect(cli?.id).toBe('d4j6iks3370275x')
    expect(cli?.empresa_id).toBe('479qud2jzxynfcq')
  })

  it('(2b) abrir pelo id da EMPRESA Bravo (om61kfi9rghwlet) acha o cliente', async () => {
    const cli = await resolverClientePorIdOuEmpresa('om61kfi9rghwlet')
    expect(cli).not.toBeNull()
    expect(cli?.id).toBe('j1yvkipiwaeh19l')
    expect(cli?.empresa_id).toBe('om61kfi9rghwlet')
  })

  it('(2c) abrir pelo id do CLIENTE continua funcionando (padrão v0.0.406)', async () => {
    const cli = await resolverClientePorIdOuEmpresa('d4j6iks3370275x')
    expect(cli).not.toBeNull()
    expect(cli?.id).toBe('d4j6iks3370275x')
  })

  it('(3) id resolvido da empresa é a chave certa para checklist_itens', async () => {
    const cli = await resolverClientePorIdOuEmpresa('d4j6iks3370275x')
    // A aba Evidências consulta listarItensEmpresa(cli.empresa_id) —
    // o item com anexo (zyasrir64tx528x) está com empresa=479qud2jzxynfcq.
    expect(cli?.empresa_id).toBe('479qud2jzxynfcq')
  })
})
