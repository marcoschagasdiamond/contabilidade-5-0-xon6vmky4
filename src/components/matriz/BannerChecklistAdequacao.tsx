import { Link } from 'react-router-dom'
import { ClipboardList } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { useProgressoChecklistEmpresa } from '@/hooks/useProgressoChecklistEmpresa'

/**
 * Banner do "checklist de adequação" da empresa selecionada no modo Empresa da
 * Consulta Artigo a Artigo. O progresso vem dos itens instanciais da coleção
 * checklist_itens (`empresa` = id de clientes_empresas) — o MESMO cadastro de
 * Dados da Empresa que alimenta o cruzamento de selos aqui. Sem duplicar a
 * lógica do checklist dentro da matriz: a gestão dos itens fica na tela própria.
 */
export function BannerChecklistAdequacao({
  empresaId,
  nomeEmpresa,
}: {
  empresaId: string
  nomeEmpresa: string
}) {
  const { total, concluidos } = useProgressoChecklistEmpresa(empresaId)
  const percentual = total > 0 ? Math.round((concluidos / total) * 100) : 0

  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2">
          <ClipboardList className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
          <p className="text-sm">
            <span className="font-semibold">Checklist de adequação de {nomeEmpresa}</span>{' '}
            {total > 0 ? (
              <span aria-live="polite">
                — {concluidos} de {total} itens concluídos ({percentual}%)
              </span>
            ) : (
              <span>
                — o plano de ação da empresa frente às obrigações da Reforma (créditos, split
                payment, obrigações acessórias e afins) está no Checklist de Adequação, alimentado
                pelo mesmo cadastro de Dados da Empresa usado neste cruzamento.
              </span>
            )}
          </p>
        </div>
        <Link
          to="/checklist-adequacao"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-[#07132B] px-4 py-2 text-xs font-bold text-[#D4AF37] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring hover:opacity-90"
        >
          Abrir checklist de adequação
        </Link>
      </CardContent>
    </Card>
  )
}
