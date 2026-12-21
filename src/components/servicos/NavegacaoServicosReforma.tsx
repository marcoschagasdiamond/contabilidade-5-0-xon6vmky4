/**
 * Navegação interna do módulo "Serviços na Reforma" — 3 seções via query param
 * (?secao=consulta | meus-servicos | calculadora), padrão de rotas irmãs dentro
 * da mesma página RotaAutenticada.
 */
import { cn } from '@/lib/utils'

export type SecaoServicos = 'consulta' | 'meus-servicos' | 'calculadora'

const SECOES: { id: SecaoServicos; rotulo: string }[] = [
  { id: 'consulta', rotulo: 'Consulta por código' },
  { id: 'meus-servicos', rotulo: 'Meus Serviços (triagem em lote)' },
  { id: 'calculadora', rotulo: 'Calculadora de serviço' },
]

interface Props {
  secao: SecaoServicos
  onTrocar: (secao: SecaoServicos) => void
}

export default function NavegacaoServicosReforma({ secao, onTrocar }: Props) {
  return (
    <div
      role="tablist"
      aria-label="Seções do módulo Serviços na Reforma"
      className="flex flex-wrap gap-2"
    >
      {SECOES.map((s) => (
        <button
          key={s.id}
          type="button"
          role="tab"
          aria-selected={secao === s.id}
          onClick={() => onTrocar(s.id)}
          className={cn(
            'rounded-full border px-4 py-2 text-sm font-medium transition-colors',
            'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500',
            secao === s.id
              ? 'border-blue-700 bg-blue-700 text-white'
              : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50',
          )}
        >
          {s.rotulo}
        </button>
      ))}
    </div>
  )
}
