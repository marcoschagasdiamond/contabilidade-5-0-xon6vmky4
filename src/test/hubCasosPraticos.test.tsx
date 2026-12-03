import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ReformaTributariaHub from '@/pages/reforma/ReformaTributariaHub'

describe('Card Casos Práticos no hub /reforma-tributaria', () => {
  it('exibe card com link para /reforma-tributaria/casos e descrição curta', () => {
    render(
      <MemoryRouter>
        <ReformaTributariaHub />
      </MemoryRouter>,
    )
    const link = screen.getByRole('link', { name: /casos pr(á|a)ticos/i })
    expect(link.getAttribute('href')).toBe('/reforma-tributaria/casos')
    expect(screen.getByText(/67 casos pr(á|a)ticos por setor e regime/i)).toBeDefined()
  })

  it('não altera os módulos existentes (9 módulos + checklist + casos práticos)', () => {
    render(
      <MemoryRouter>
        <ReformaTributariaHub />
      </MemoryRouter>,
    )
    expect(screen.getByText(/Checklist de Adequa(ç|c)(ã|a)o/i)).toBeDefined()
    expect(screen.getByText(/Calculadora IBS \/ CBS com 6 M(ó|o)dulos Interligados/i)).toBeDefined()
  })
})
