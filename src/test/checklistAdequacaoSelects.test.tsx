import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { SelectAcaoChecklist } from '@/components/checklist/SelectAcaoChecklist'
import ChecklistAdequacao from '@/pages/ChecklistAdequacao'
import { useClienteAtivo } from '@/context/ClienteAtivoContext'
import { useAuth } from '@/context/AuthContext'

// Mocks dos contextos usados pela página
vi.mock('@/context/AuthContext', () => ({
  useAuth: vi.fn(),
}))

vi.mock('@/context/ClienteAtivoContext', () => ({
  useClienteAtivo: vi.fn(),
}))

vi.mock('@/services/checklistAdequacao', () => ({
  chaveItem: (i: { bloco: number; descricao: string }) => `${i.bloco}:${i.descricao}`,
  inicializarChecklist: vi.fn().mockResolvedValue([
    {
      id: 'i1',
      empresa: 'e1',
      user_id: 'u1',
      template_id: 't1',
      bloco: 1,
      area: 'TI',
      subsecao: '',
      descricao: 'Item um',
      prazo: 'dez/2026',
      responsavel: '',
      criticidade: 'Crítica',
      status: 'pendente',
      data_conclusao: '',
      observacao: '',
    },
    {
      id: 'i2',
      empresa: 'e2',
      user_id: 'u1',
      template_id: 't2',
      bloco: 2,
      area: 'Cadastros',
      subsecao: '',
      descricao: 'Item dois',
      prazo: 'mar/2027',
      responsavel: '',
      criticidade: 'Alta',
      status: 'em_andamento',
      data_conclusao: '',
      observacao: '',
    },
  ]),
  concluirItem: vi.fn(),
  reabrirItem: vi.fn(),
  salvarItem: vi.fn(),
}))

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: vi.fn() }),
}))

const mockUseAuth = vi.mocked(useAuth)
const mockUseClienteAtivo = vi.mocked(useClienteAtivo)

const clientes = [
  { id: 'c1', nome: 'Alpha Ltda', empresa_id: 'c1' },
  { id: 'c2', nome: 'Beta S/A', empresa_id: 'c2' },
] as any[]

beforeEach(() => {
  vi.clearAllMocks()
  mockUseAuth.mockReturnValue({ nivelAcesso: 'analista' } as any)
})

describe('SelectAcaoChecklist — estado vazio visível', () => {
  it('abre no clique e mostra a mensagem de lista vazia em vez de uma listbox sem altura', () => {
    render(
      <SelectAcaoChecklist
        id="seletor-empresa-checklist"
        label="Empresa"
        value=""
        options={[]}
        onChange={() => {}}
      />,
    )
    const botao = screen.getByRole('button', { name: /empresa/i })
    expect(botao.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(botao)
    expect(botao.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getByRole('listbox')).toBeDefined()
    expect(screen.getByText(/Nenhuma opção disponível/i)).toBeDefined()
  })
})

describe('ChecklistAdequacao — seletor de Empresa', () => {
  it('clicar no seletor de Empresa abre a lista e escolher uma empresa filtra os itens', async () => {
    const selecionarClienteAtivo = vi.fn()
    mockUseClienteAtivo.mockReturnValue({
      clientes,
      clienteAtivoId: 'c1',
      carregando: false,
      selecionarClienteAtivo,
    } as any)

    render(
      <MemoryRouter>
        <ChecklistAdequacao />
      </MemoryRouter>,
    )

    // O carregamento do checklist resolve
    await waitFor(() => {
      expect(screen.getByText(/Item um/i)).toBeDefined()
    })

    // Abre o seletor de Empresa no clique (mesmo padrão de Criticidade/Status)
    const seletorEmpresa = screen
      .getAllByRole('button')
      .find((b) => b.id === 'seletor-empresa-checklist')!
    fireEvent.click(seletorEmpresa)
    expect(seletorEmpresa.getAttribute('aria-expanded')).toBe('true')
    expect(screen.getAllByRole('listbox').length).toBeGreaterThan(0)

    // Escolher "Beta S/A" troca o cliente ativo (o filtro passa a refletir o novo id)
    fireEvent.click(screen.getByRole('option', { name: /Beta S\/A/i }))
    await waitFor(() => {
      expect(selecionarClienteAtivo).toHaveBeenCalledWith('c2')
    })
    // A lista fecha após a escolha
    expect(screen.queryByRole('option', { name: /Beta S\/A/i })).toBeNull()
  })

  it('com a carteira ainda carregando, o seletor de Empresa abre e mostra "Carregando empresas…"', async () => {
    mockUseClienteAtivo.mockReturnValue({
      clientes: [],
      clienteAtivoId: null,
      carregando: true,
      selecionarClienteAtivo: vi.fn(),
    } as any)

    render(
      <MemoryRouter>
        <ChecklistAdequacao />
      </MemoryRouter>,
    )

    await waitFor(() => {
      expect(screen.getByText(/Nenhum item de checklist/i)).toBeDefined()
    })

    const seletorEmpresa = screen
      .getAllByRole('button')
      .find((b) => b.id === 'seletor-empresa-checklist')!
    fireEvent.click(seletorEmpresa)
    expect(screen.getByText(/Carregando empresas da carteira/i)).toBeDefined()
  })
})
