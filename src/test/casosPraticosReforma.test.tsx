import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import CasosPraticosReforma from '@/pages/reforma/CasosPraticosReforma'
import type { CasoReforma } from '@/types/casoReforma'

// Testes do projeto não usam jest-dom: assert com getAttribute/toBeDefined
// (matchers toBeInTheDocument falham no tsc).

function caso(overrides: Partial<CasoReforma>): CasoReforma {
  return {
    id: 'x',
    id_caso: 'RT-000',
    bloco_tematico: 'Transição',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Caso de teste',
    situacao: 'Situação do caso',
    questao_central: 'Qual é a questão?',
    tratamento_entendimento: 'Tratamento',
    fundamentacao_normativa: 'LC 214/2025',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Baixo',
    prioridade: 'P1',
    acao_necessaria: 'Ação',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: '',
    ...overrides,
  }
}

const CASOS: CasoReforma[] = [
  caso({
    id: 'a',
    id_caso: 'RT-006',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    bloco_tematico: 'DIFAL',
    prioridade: 'P2',
    titulo: 'DIFAL do Simples Nacional',
  }),
  caso({
    id: 'b',
    id_caso: 'RT-018',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Saúde',
    bloco_tematico: 'PERSE',
    prioridade: 'P1',
    titulo: 'Benefício PERSE encerrado',
  }),
  caso({
    id: 'c',
    id_caso: 'RT-020',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    bloco_tematico: 'Transição',
    prioridade: 'P3',
    titulo: 'Crédito de insumos',
  }),
]

vi.mock('@/services/casosReforma', () => ({
  listarCasosReforma: vi.fn(() => Promise.resolve(CASOS)),
}))

function renderizar() {
  return render(
    <MemoryRouter>
      <CasosPraticosReforma />
    </MemoryRouter>,
  )
}

describe('CasosPraticosReforma', () => {
  it('mostra estado vazio quando nenhum caso existe', async () => {
    const mod = await import('@/services/casosReforma')
    ;(mod.listarCasosReforma as any).mockResolvedValueOnce([])
    renderizar()
    await waitFor(() => {
      expect(screen.getByText(/nenhum caso importado/i)).toBeDefined()
    })
    const link = screen.getByRole('link', { name: /abrir importador/i })
    expect(link.getAttribute('href')).toBe('/reforma-tributaria/casos/importar')
  })

  it('lista casos e exibe contador', async () => {
    renderizar()
    await waitFor(() => {
      expect(screen.getByText(/DIFAL do Simples Nacional/i)).toBeDefined()
    })
    expect(screen.getByText(/3 de 3 casos/i)).toBeDefined()
  })

  it('filtra por prioridade P1 e mostra contador atualizado', async () => {
    renderizar()
    await waitFor(() => screen.getByText(/DIFAL do Simples Nacional/i))
    const select = screen.getByLabelText('Filtrar por prioridade')
    fireEvent.click(select)
    const opt = await screen.findByRole('option', { name: 'P1' })
    fireEvent.click(opt)
    expect(screen.getByText(/Benefício PERSE encerrado/i)).toBeDefined()
    expect(screen.queryByText(/DIFAL do Simples Nacional/i)).toBeNull()
    expect(screen.getByText(/1 de 3 casos/i)).toBeDefined()
  })

  it('filtra por busca textual', async () => {
    renderizar()
    await waitFor(() => screen.getByText(/DIFAL do Simples Nacional/i))
    const busca = screen.getByLabelText('Buscar casos')
    fireEvent.change(busca, { target: { value: 'PERSE' } })
    expect(screen.getByText(/Benefício PERSE encerrado/i)).toBeDefined()
    expect(screen.queryByText(/DIFAL do Simples Nacional/i)).toBeNull()
  })

  it('exibe selo de Atualização nos casos RT-006, RT-013 e RT-018', async () => {
    renderizar()
    await waitFor(() => screen.getByText(/DIFAL do Simples Nacional/i))
    const selos = await screen.findAllByText('Atualização')
    expect(selos.length).toBeGreaterThanOrEqual(2)
    expect(screen.getAllByText(/ADI 5469/i).length).toBeGreaterThanOrEqual(1)
    expect(screen.getAllByText(/Tema 1.483/i).length).toBeGreaterThanOrEqual(1)
  })

  it('abre o detalhe do caso ao clicar no card', async () => {
    renderizar()
    await waitFor(() => screen.getByText(/DIFAL do Simples Nacional/i))
    fireEvent.click(screen.getByText(/DIFAL do Simples Nacional/i))
    await waitFor(() => {
      expect(screen.getByText('Questão central')).toBeDefined()
    })
    expect(screen.getByText('Qual é a questão?')).toBeDefined()
  })

  it('estado inicial mostra opção Todos em cada um dos 5 filtros', async () => {
    renderizar()
    await waitFor(() => screen.getByText(/3 de 3 casos/i))
    for (const rotulo of [
      'Filtrar por regime do contribuinte',
      'Filtrar por setor',
      'Filtrar por bloco temático',
      'Filtrar por prioridade',
      'Filtrar por tipo de impacto',
    ]) {
      const select = screen.getByLabelText(rotulo)
      fireEvent.click(select)
      const opt = await screen.findByRole('option', { name: 'Todos' })
      expect(opt).toBeDefined()
      fireEvent.keyDown(document, { key: 'Escape' })
    }
  })

  it('voltar a "Todos" no filtro de prioridade restaura os casos', async () => {
    renderizar()
    await waitFor(() => screen.getByText(/3 de 3 casos/i))
    const select = screen.getByLabelText('Filtrar por prioridade')
    fireEvent.click(select)
    fireEvent.click(await screen.findByRole('option', { name: 'P1' }))
    expect(screen.getByText(/1 de 3 casos/i)).toBeDefined()
    fireEvent.click(select)
    fireEvent.click(await screen.findByRole('option', { name: 'Todos' }))
    expect(screen.getByText(/3 de 3 casos/i)).toBeDefined()
    expect(screen.getByText(/DIFAL do Simples Nacional/i)).toBeDefined()
  })

  it('botão Limpar filtros zera os 5 filtros e a busca de uma vez', async () => {
    renderizar()
    await waitFor(() => screen.getByText(/3 de 3 casos/i))
    // Filtra por P1 e busca por texto ao mesmo tempo
    const select = screen.getByLabelText('Filtrar por prioridade')
    fireEvent.click(select)
    fireEvent.click(await screen.findByRole('option', { name: 'P1' }))
    const busca = screen.getByLabelText('Buscar casos')
    fireEvent.change(busca, { target: { value: 'PERSE' } })
    expect(screen.getByText(/1 de 3 casos/i)).toBeDefined()
    expect(screen.getByText(/Benefício PERSE encerrado/i)).toBeDefined()

    const botao = screen.getByRole('button', { name: /limpar filtros/i })
    expect(botao.getAttribute('disabled')).toBeNull() // visível e habilitado
    fireEvent.click(botao)

    // Contador volta ao total e busca textual limpa
    expect(screen.getByText(/3 de 3 casos/i)).toBeDefined()
    expect(screen.getAllByText(/DIFAL do Simples Nacional/i).length).toBeGreaterThan(0)
    expect((busca as HTMLInputElement).value).toBe('')
    // Todos os 5 selects voltam a mostrar "Todos"
    for (const rotulo of [
      'Filtrar por regime do contribuinte',
      'Filtrar por setor',
      'Filtrar por bloco temático',
      'Filtrar por prioridade',
      'Filtrar por tipo de impacto',
    ]) {
      expect(screen.getByLabelText(rotulo).textContent).toContain('Todos')
    }
    expect(botao.getAttribute('disabled')).not.toBeNull() // desabilitado de novo
  })
})
