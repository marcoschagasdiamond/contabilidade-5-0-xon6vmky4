import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { ExternalLink, ScrollText } from 'lucide-react'
import {
  dataOcorrencia,
  linkRadar,
  rotuloTipoOcorrencia,
  type OcorrenciaRadar,
} from '@/lib/radarChecklist'

/**
 * Fase 3 (Frente 1) — Indicador de normas do Radar Legislativo na linha do
 * item do Checklist de Adequação.
 *
 * Badge discreto "Nova norma no Radar": só aparece quando existem ocorrências
 * do Radar (coleção notificacoes_tributarias) relacionadas ao tema do item —
 * sem ocorrências, o componente simplesmente não é renderizado. Ao clicar,
 * abre um popover com a lista (título, data, tipo/origem) e link para abrir
 * a ocorrência no Radar (/legislacao, rota do Radar Legislativo).
 */
export function BadgeNormasRadar({ ocorrencias }: { ocorrencias: OcorrenciaRadar[] }) {
  const [aberto, setAberto] = useState(false)

  if (!ocorrencias || ocorrencias.length === 0) return null

  return (
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="h-6 gap-1 rounded-full border-emerald-300 bg-emerald-50 px-2 py-0 text-xs font-medium text-emerald-800 hover:bg-emerald-100 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-900"
          aria-expanded={aberto}
          aria-label={`Nova norma no Radar: ${ocorrencias.length} ocorrência(s) relacionada(s) a este item — abrir lista`}
        >
          <ScrollText className="h-3 w-3" aria-hidden="true" />
          Nova norma no Radar
          {ocorrencias.length > 1 && <span className="font-semibold">({ocorrencias.length})</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-80 space-y-3 p-4">
        <div>
          <p className="text-sm font-semibold">Ocorrências do Radar Legislativo</p>
          <p className="text-xs text-muted-foreground">
            {ocorrencias.length === 1
              ? '1 ocorrência relacionada ao tema deste item.'
              : `${ocorrencias.length} ocorrências relacionadas ao tema deste item.`}
          </p>
        </div>
        <ul className="max-h-64 space-y-3 overflow-y-auto pr-1" role="list">
          {ocorrencias.map((o) => (
            <li key={o.id} className="space-y-1 rounded-md border p-3">
              <p className="text-xs font-medium leading-snug">{o.titulo}</p>
              <p className="text-xs text-muted-foreground">
                {[dataOcorrencia(o.created), rotuloTipoOcorrencia(o.tipo), o.fonte]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
              <Link
                to={linkRadar(o)}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 underline underline-offset-4 hover:text-emerald-800 dark:text-emerald-400 dark:hover:text-emerald-300"
                onClick={() => setAberto(false)}
              >
                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                Ver no Radar
                <span className="sr-only">: {o.titulo}</span>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

/** Badge compacto usados em contextos onde o Badge visual casa melhor. */
export function BadgeNormasRadarCompacto({ total }: { total: number }) {
  if (total <= 0) return null
  return <Badge className="bg-emerald-600 text-white">Nova norma no Radar ({total})</Badge>
}
