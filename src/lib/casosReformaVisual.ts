import type { TipoImpacto } from '@/types/casoReforma'

/** Rótulos e cores compartilhados entre lista e detalhe dos casos. */

export function rotuloTipoImpacto(t: TipoImpacto): string {
  if (t === 'reducao') return 'Redução de Carga'
  if (t === 'aumento') return 'Aumento de Carga'
  return 'Impacto Misto'
}

export function corPrioridade(p: string): string {
  switch (p) {
    case 'P1':
      return 'bg-red-100 text-red-800 hover:bg-red-100'
    case 'P2':
      return 'bg-amber-100 text-amber-800 hover:bg-amber-100'
    default:
      return 'bg-slate-100 text-slate-700 hover:bg-slate-100'
  }
}
