/**
 * Autocomplete da Consulta por código (módulo Serviços na Reforma).
 *
 * Dropdown de sugestões clicáveis sob o input: enquanto digita, casa com item
 * LC 116, subitem NBS, descrição e código cClassTrib (busca tolerante de
 * src/lib/servicosBusca.ts). Clicar numa sugestão preenche a busca com o termo
 * da ficha (o que abre a ficha direto na Consulta).
 *
 * Acessibilidade padrão combobox/listbox do WAI-ARIA: aria-expanded,
 * aria-activedescendant, setas ↑/↓ movem a opção ativa, Enter escolhe, Escape
 * fecha; opções são <button> dentro de role="option" (clicáveis por teclado).
 * Fecha ao clicar fora (blur com guarda) e ao escolher.
 */
import { useEffect, useId, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { SugestaoServico, TipoSugestao } from '@/lib/servicosBusca'

const ROTULO_TIPO: Record<TipoSugestao, string> = {
  item_lc116: 'Item LC 116',
  nbs: 'NBS',
  cclass_trib: 'cClassTrib',
}

interface Props {
  id: string
  valor: string
  onValorChange: (v: string) => void
  sugestoes: SugestaoServico[]
  carregando: boolean
  onEscolher: (sugestao: SugestaoServico) => void
}

export default function AutocompleteServicos({
  id,
  valor,
  onValorChange,
  sugestoes,
  carregando,
  onEscolher,
}: Props) {
  const [aberto, setAberto] = useState(false)
  const [indiceAtivo, setIndiceAtivo] = useState(-1)
  const ref = useRef<HTMLDivElement>(null)
  const listaId = `${id}-lista`
  const idAtivo = indiceAtivo >= 0 ? `${listaId}-op-${indiceAtivo}` : undefined

  // Fecha ao clicar fora.
  useEffect(() => {
    if (!aberto) return
    const aoClicar = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAberto(false)
    }
    document.addEventListener('mousedown', aoClicar)
    return () => document.removeEventListener('mousedown', aoClicar)
  }, [aberto])

  useEffect(() => {
    setIndiceAtivo(-1)
  }, [valor, sugestoes])

  const escolher = (s: SugestaoServico) => {
    onEscolher(s)
    setAberto(false)
    setIndiceAtivo(-1)
  }

  const aoDigitar = (novo: string) => {
    onValorChange(novo)
    setAberto(true)
  }

  const aoTeclar = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!aberto || sugestoes.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIndiceAtivo((i) => (i + 1) % sugestoes.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIndiceAtivo((i) => (i <= 0 ? sugestoes.length - 1 : i - 1))
    } else if (e.key === 'Enter') {
      if (indiceAtivo >= 0) {
        e.preventDefault()
        escolher(sugestoes[indiceAtivo])
      } else {
        setAberto(false)
      }
    } else if (e.key === 'Escape') {
      setAberto(false)
    }
  }

  const mostrarLista = aberto && !carregando

  return (
    <div ref={ref} className="relative">
      <Input
        id={id}
        role="combobox"
        aria-expanded={mostrarLista && sugestoes.length > 0}
        aria-controls={listaId}
        aria-autocomplete="list"
        aria-activedescendant={mostrarLista && idAtivo ? idAtivo : undefined}
        placeholder="Ex.: 1.03, 010303110000, 200056, hotelaria…"
        value={valor}
        onChange={(e) => aoDigitar(e.target.value)}
        onKeyDown={aoTeclar}
        onFocus={() => setAberto(true)}
        autoComplete="off"
      />
      {mostrarLista && sugestoes.length > 0 ? (
        <ul
          id={listaId}
          role="listbox"
          aria-label="Sugestões de código"
          className="absolute z-30 mt-1 w-full overflow-hidden rounded-md border border-gray-200 bg-white shadow-lg"
        >
          {sugestoes.map((s, i) => (
            <li
              key={s.id}
              id={`${listaId}-op-${i}`}
              role="option"
              aria-selected={i === indiceAtivo}
              className="border-b border-gray-100 last:border-b-0"
            >
              <button
                type="button"
                onClick={() => escolher(s)}
                onMouseEnter={() => setIndiceAtivo(i)}
                className={cn(
                  'w-full px-3 py-2 text-left text-sm',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500',
                  i === indiceAtivo ? 'bg-blue-50' : 'bg-white hover:bg-gray-50',
                )}
              >
                <span className="flex items-center gap-2">
                  <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-gray-600">
                    {ROTULO_TIPO[s.tipo]}
                  </span>
                  <span className="font-medium text-gray-800">{s.rotulo}</span>
                </span>
                {s.detalhe ? (
                  <span className="mt-0.5 block truncate text-xs text-gray-500">{s.detalhe}</span>
                ) : null}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
