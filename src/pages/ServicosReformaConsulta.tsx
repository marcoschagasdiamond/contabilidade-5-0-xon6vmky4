/**
 * Módulo "Serviços na Reforma Tributária" — página standalone com 3 seções via
 * query param (?secao=consulta | meus-servicos | calculadora).
 *
 * A partir da fatia 4 o conteúdo inteiro (navegação + aviso de uso responsável
 * + 3 seções + carregamento único das 4 coleções) vive em
 * ServicosReformaPainel, compartilhado com o módulo embutido na Calculadora
 * IBS/CBS (mesmo padrão do "Simples na Reforma"). Esta página fica fina:
 * título + wrapper do painel.
 * Página standalone (Layout.tsx é wrapper sem children) — usa min-h-dvh
 * pt-24 sm:pt-28 no próprio root, como SimplesReforma.tsx.
 */
import { useNavigate, useSearchParams } from 'react-router-dom'
import ServicosReformaPainel, { secaoValida } from '@/components/servicos/ServicosReformaPainel'
import type { SecaoServicos } from '@/components/servicos/NavegacaoServicosReforma'

export type { SecaoServicos }

export default function ServicosReformaConsulta() {
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const secao = secaoValida(searchParams.get('secao'))

  return (
    <div className="min-h-dvh bg-[#F8FAFC] pt-24 sm:pt-28 pb-16">
      <div className="mx-auto max-w-6xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-2xl font-bold">Serviços na Reforma Tributária</h1>
          <p className="mt-1 text-sm text-gray-600">
            Consulta por código, triagem em lote da carteira de serviços e calculadora por faixa de
            redução — IBS e CBS com reduções separadas, 2026–2033.
          </p>
        </div>

        <ServicosReformaPainel
          secaoInicial={secao}
          onTrocarSecao={(s) => setSearchParams({ secao: s }, { replace: true })}
          onPedirLogin={() => navigate('/login')}
        />
      </div>
    </div>
  )
}
