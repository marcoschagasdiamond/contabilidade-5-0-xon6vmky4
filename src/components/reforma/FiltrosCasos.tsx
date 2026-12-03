import { useRef, useEffect } from 'react'
import { Search, Filter } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { SelectAcaoChecklist } from '@/components/checklist/SelectAcaoChecklist'

export interface OpcoesFiltros {
  regimes: string[]
  setores: string[]
  blocos: string[]
}

/** Valor que representa "sem filtro" (Todos) em qualquer um dos 5 filtros. */
export const VALOR_TODOS = '__todos__'

interface Props {
  busca: string
  onBusca: (v: string) => void
  regime: string
  onRegime: (v: string) => void
  setor: string
  onSetor: (v: string) => void
  bloco: string
  onBloco: (v: string) => void
  prioridade: string
  onPrioridade: (v: string) => void
  impacto: string
  onImpacto: (v: string) => void
  opcoes: OpcoesFiltros
  onLimpar: () => void
  temFiltro: boolean
}

/**
 * Barra de filtros combináveis da consulta de Casos Práticos.
 * Dropdowns usam o componente click-based SelectAcaoChecklist (padrão do
 * projeto: Radix Select morre por pointerdown bloqueado em telas da reforma).
 */
export default function FiltrosCasos({
  busca,
  onBusca,
  regime,
  onRegime,
  setor,
  onSetor,
  bloco,
  onBloco,
  prioridade,
  onPrioridade,
  impacto,
  onImpacto,
  opcoes,
  onLimpar,
  temFiltro,
}: Props) {
  const refBusca = useRef<HTMLInputElement>(null)
  useEffect(() => {
    refBusca.current?.focus()
  }, [])

  return (
    <Card className="border-slate-200">
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label htmlFor="busca-casos" className="sr-only">
              Buscar casos
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                id="busca-casos"
                ref={refBusca}
                type="search"
                value={busca}
                onChange={(e) => onBusca(e.target.value)}
                placeholder="Buscar por título ou enunciado…"
                className="pl-9"
                aria-label="Buscar casos"
              />
            </div>
          </div>

          <div>
            <label htmlFor="filtro-regime" className="sr-only">
              Filtrar por regime do contribuinte
            </label>
            <SelectAcaoChecklist
              id="filtro-regime"
              value={regime}
              onChange={onRegime}
              placeholder="Regime do contribuinte"
              options={[
                { value: VALOR_TODOS, label: 'Todos' },
                ...opcoes.regimes.map((r) => ({ value: r, label: r })),
              ]}
            />
          </div>

          <div>
            <label htmlFor="filtro-setor" className="sr-only">
              Filtrar por setor
            </label>
            <SelectAcaoChecklist
              id="filtro-setor"
              value={setor}
              onChange={onSetor}
              placeholder="Setor"
              options={[
                { value: VALOR_TODOS, label: 'Todos' },
                ...opcoes.setores.map((s) => ({ value: s, label: s })),
              ]}
            />
          </div>

          <div>
            <label htmlFor="filtro-bloco" className="sr-only">
              Filtrar por bloco temático
            </label>
            <SelectAcaoChecklist
              id="filtro-bloco"
              value={bloco}
              onChange={onBloco}
              placeholder="Bloco temático"
              options={[
                { value: VALOR_TODOS, label: 'Todos' },
                ...opcoes.blocos.map((b) => ({ value: b, label: b })),
              ]}
            />
          </div>

          <div>
            <label htmlFor="filtro-prioridade" className="sr-only">
              Filtrar por prioridade
            </label>
            <SelectAcaoChecklist
              id="filtro-prioridade"
              value={prioridade}
              onChange={onPrioridade}
              placeholder="Prioridade"
              options={[
                { value: VALOR_TODOS, label: 'Todos' },
                ...['P1', 'P2', 'P3'].map((p) => ({ value: p, label: p })),
              ]}
            />
          </div>

          <div>
            <label htmlFor="filtro-impacto" className="sr-only">
              Filtrar por tipo de impacto
            </label>
            <SelectAcaoChecklist
              id="filtro-impacto"
              value={impacto}
              onChange={onImpacto}
              placeholder="Tipo de impacto"
              options={[
                { value: VALOR_TODOS, label: 'Todos' },
                { value: 'reducao', label: 'Redução de Carga' },
                { value: 'aumento', label: 'Aumento de Carga' },
                { value: 'misto', label: 'Impacto Misto' },
              ]}
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button
            variant="ghost"
            size="sm"
            onClick={onLimpar}
            disabled={!temFiltro}
            className="text-slate-600 disabled:text-slate-400 disabled:opacity-60"
          >
            <Filter className="w-3.5 h-3.5 mr-1.5" />
            Limpar filtros
          </Button>
        </div>
      </div>
    </Card>
  )
}
