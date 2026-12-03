import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Label } from '@/components/ui/label'

interface Opcao {
  value: string
  label: string
}

interface SelectAcaoChecklistProps {
  id: string
  label?: string
  value: string
  options: Opcao[]
  onChange: (value: string) => void
  className?: string
  placeholder?: string
  /** Mensagem exibida quando a lista de opções chega vazia (ex.: sem empresas na carteira). */
  mensagemVazia?: string
}

/**
 * Select acessível da página /checklist-adequacao.
 *
 * Por que não usar o Radix Select aqui: a tela tem um cenário em que eventos
 * `pointerdown` não chegam aos controles (o restante da página funciona porque
 * reage a `click`). O Radix Select abre no `pointerdown` e morre nesse cenário;
 * este componente abre no `click` — o evento que comprovadamente chega —
 * mantendo labels, teclado (Enter/Espaço/Escape/setas) e aria.
 */
export function SelectAcaoChecklist({
  id,
  label,
  value,
  options,
  onChange,
  className,
  placeholder = 'Selecione',
  mensagemVazia = 'Nenhuma opção disponível',
}: SelectAcaoChecklistProps) {
  const [aberto, setAberto] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return
    const aoClicarFora = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setAberto(false)
      }
    }
    const aoPressionarTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        setAberto(false)
      }
      if (e.key === 'Tab') setAberto(false)
    }
    document.addEventListener('mousedown', aoClicarFora)
    document.addEventListener('keydown', aoPressionarTecla)
    return () => {
      document.removeEventListener('mousedown', aoClicarFora)
      document.removeEventListener('keydown', aoPressionarTecla)
    }
  }, [aberto])

  const atual = options.find((o) => o.value === value)
  const rotulo = atual ? atual.label : placeholder

  const escolher = (v: string) => {
    onChange(v)
    setAberto(false)
  }

  return (
    <div ref={containerRef} className={cn('relative', className)}>
      {label && (
        <Label htmlFor={id} className="mb-1 block text-sm font-medium">
          {label}
        </Label>
      )}
      <button
        type="button"
        id={id}
        aria-haspopup="listbox"
        aria-expanded={aberto}
        aria-label={label ? undefined : rotulo}
        onClick={() => setAberto((p) => !p)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            setAberto(true)
          }
        }}
        className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
      >
        <span className={cn('line-clamp-1', !atual && 'text-muted-foreground')}>{rotulo}</span>
        <ChevronDown className="h-4 w-4 opacity-50" aria-hidden="true" />
      </button>

      {aberto && (
        <ul
          role="listbox"
          aria-label={label || rotulo}
          className="absolute z-50 mt-1 max-h-64 w-full min-w-[8rem] overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
        >
          {options.length === 0 && (
            <li className="px-2 py-3 text-sm text-muted-foreground" aria-live="polite">
              {mensagemVazia}
            </li>
          )}
          {options.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                role="option"
                aria-selected={o.value === value}
                onClick={() => escolher(o.value)}
                className={cn(
                  'relative flex w-full cursor-default select-none items-center rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground',
                  o.value === value && 'font-medium',
                )}
              >
                <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
                  {o.value === value && <Check className="h-4 w-4" aria-hidden="true" />}
                </span>
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
