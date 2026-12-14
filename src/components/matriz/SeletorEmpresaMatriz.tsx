import { useId, useMemo } from 'react'
import { Building2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ClienteEmpresaRecord } from '@/services/clientesEmpresas'

/**
 * Seletor de empresa do "modo Empresa" da Consulta Artigo a Artigo — lista as
 * empresas cadastradas em Dados da Empresa (coleção clientes_empresas). O
 * <select> nativo mantém o comportamento de teclado (setas abre a lista,
 * digitar salta para a opção) e a associação rótulo↔controle via htmlFor/id.
 */
export function SeletorEmpresaMatriz({
  empresas,
  valor,
  onSelecionar,
  onLimpar,
  desabilitado,
}: {
  empresas: ClienteEmpresaRecord[]
  valor: string
  onSelecionar: (id: string) => void
  onLimpar: () => void
  desabilitado?: boolean
}) {
  const id = useId()
  const opcoes = useMemo(
    () =>
      [...empresas]
        .map((e) => ({
          id: e.id as string,
          rotulo: (e.nome_empresa || e.nome_contato || e.cnpj || 'Sem nome').trim(),
          cnpj: e.cnpj || '',
        }))
        .filter((e) => e.id)
        .sort((a, b) => a.rotulo.localeCompare(b.rotulo, 'pt-BR')),
    [empresas],
  )

  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-2">
      <label htmlFor={id} className="flex items-center gap-2 text-sm sm:shrink-0">
        <Building2 className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
        <span className="text-muted-foreground">Empresa</span>
      </label>
      <select
        id={id}
        value={valor}
        disabled={desabilitado}
        onChange={(e) => onSelecionar(e.target.value)}
        className="w-full rounded-md border bg-background px-2 py-1.5 text-sm sm:max-w-xs"
      >
        <option value="">
          {empresas.length === 0 ? 'Nenhuma empresa cadastrada' : 'Modo livre (sem empresa)'}
        </option>
        {opcoes.map((op) => (
          <option key={op.id} value={op.id}>
            {op.rotulo}
            {op.cnpj ? ` — ${op.cnpj}` : ''}
          </option>
        ))}
      </select>
      {valor && (
        <button
          type="button"
          onClick={onLimpar}
          className={cn(
            'self-start rounded-full px-2.5 py-1 text-xs underline transition-colors sm:self-auto',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
            'hover:text-foreground',
          )}
        >
          Limpar filtro
        </button>
      )}
    </div>
  )
}
