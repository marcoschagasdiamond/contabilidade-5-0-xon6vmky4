import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ImportadorCasosReforma from '@/pages/reforma/ImportadorCasosReforma'
import * as servico from '@/services/casosReforma'

vi.mock('@/services/casosReforma', () => ({
  listarCasosReforma: vi.fn(() => Promise.resolve([])),
  upsertCasos: vi.fn(() =>
    Promise.resolve({ novos: 3, atualizados: 0, rejeitados: 0, falhas: [] }),
  ),
}))

function arquivoCom(conteudo: string, nome = 'casos.csv'): File {
  return new File([conteudo], nome, { type: 'text/csv' })
}

const CSV = [
  'id_caso;titulo;impacto;risco;setor;regime_contribuinte',
  'RT-001;Caso A;Alto;Alto;Indústria;Lucro Real',
  'RT-002;Caso B;Baixo;Médio;Comércio;Simples Nacional',
  ';Sem id;Alto;Alto;Saúde;Lucro Presumido',
  'RT-003;;Alto;Baixo;Serviços;Lucro Real',
].join('\n')

describe('ImportadorCasosReforma', () => {
  it('importa CSV, valida por linha e mostra resumo novos/atualizados/rejeitados', async () => {
    render(
      <MemoryRouter>
        <ImportadorCasosReforma />
      </MemoryRouter>,
    )
    const input = screen.getByLabelText('Arquivo de casos (CSV ou XLSX)')
    await waitFor(() => expect(input).toBeDefined())
    fireEvent.change(input, { target: { files: [arquivoCom(CSV)] } })

    await waitFor(() => {
      expect(screen.getByText(/3 novos/i)).toBeDefined()
    })
    expect(screen.getByText(/0 atualizados/i)).toBeDefined()
    expect(screen.getByText(/2 rejeitados/i)).toBeDefined()
    expect(screen.getByText(/linha 3/i)).toBeDefined()
    expect(screen.getByText(/id_caso vazio/i)).toBeDefined()
    expect(screen.getByText(/linha 4/i)).toBeDefined()
    expect(screen.getByText(/titulo vazio/i)).toBeDefined()
    // upsert por id_caso chamado com os 3 casos válidos
    const spy = vi.mocked(servico.upsertCasos)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy.mock.calls[0][0].map((c) => c.id_caso)).toEqual(['RT-001', 'RT-002', 'RT-003'])
    expect(spy.mock.calls[0][0][2].prioridade).toBe('P3')
  })

  it('reimportar o mesmo arquivo mostra atualizados em vez de novos', async () => {
    vi.mocked(servico.upsertCasos).mockResolvedValueOnce({
      novos: 0,
      atualizados: 3,
      rejeitados: 0,
      falhas: [],
    })
    render(
      <MemoryRouter>
        <ImportadorCasosReforma />
      </MemoryRouter>,
    )
    const input = screen.getByLabelText('Arquivo de casos (CSV ou XLSX)')
    fireEvent.change(input, { target: { files: [arquivoCom(CSV)] } })
    await waitFor(() => {
      expect(screen.getByText(/0 novos/i)).toBeDefined()
    })
    expect(screen.getByText(/3 atualizados/i)).toBeDefined()
  })
})
