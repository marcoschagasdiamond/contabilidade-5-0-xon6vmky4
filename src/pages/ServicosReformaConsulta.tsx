/**
 * Módulo "Serviços na Reforma Tributária" — entrada do módulo com 3 seções via
 * query param (?secao=consulta | meus-servicos | calculadora), fatia 2.
 *
 * Carrega as 4 coleções uma única vez (padrão da fatia 1) e compartilha com
 * todas as telas. O aviso de "uso responsável" fica no topo, herdado da
 * Consulta. Página standalone (Layout.tsx é wrapper sem children) — usa
 * min-h-dvh pt-24 sm:pt-28 no próprio root, como SimplesReforma.tsx.
 */
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import NavegacaoServicosReforma from '@/components/servicos/NavegacaoServicosReforma'
import ConsultaServicosConteudo from '@/components/servicos/ConsultaServicosConteudo'
import MeusServicos from '@/components/servicos/ServicosReformaMeusServicos'
import ServicosReformaCalculadora from '@/components/servicos/ServicosReformaCalculadora'
import TabelasServicos from '@/components/servicos/TabelasServicos'
import {
  listarCClassTribNfse,
  listarItensLc116Nbs,
  listarParametrosServicosReforma,
  listarReducoesServicosLc214,
  type CClassTribNfse,
  type ReducaoServicosLc214,
} from '@/services/servicosReforma'
import type { ItemLc116Nbs, ParametroAno } from '@/lib/servicosReforma'

export type SecaoServicos = 'consulta' | 'meus-servicos' | 'calculadora'

const SECOES: SecaoServicos[] = ['consulta', 'meus-servicos', 'calculadora']

function secaoDoParametro(bruto: string | null): SecaoServicos {
  return SECOES.includes(bruto as SecaoServicos) ? (bruto as SecaoServicos) : 'consulta'
}

export default function ServicosReformaConsulta() {
  const [searchParams, setSearchParams] = useSearchParams()
  const secao = secaoDoParametro(searchParams.get('secao'))

  const [termoBusca, setTermoBusca] = useState('')
  const [itens, setItens] = useState<ItemLc116Nbs[]>([])
  const [cclass, setCclass] = useState<CClassTribNfse[]>([])
  const [reducoes, setReducoes] = useState<ReducaoServicosLc214[]>([])
  const [parametros, setParametros] = useState<ParametroAno[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let vivo = true
    ;(async () => {
      const [c, i, r, p] = await Promise.all([
        listarCClassTribNfse(),
        listarItensLc116Nbs(),
        listarReducoesServicosLc214(),
        listarParametrosServicosReforma(),
      ])
      if (!vivo) return
      setCclass(c)
      setItens(i)
      setReducoes(r)
      setParametros(p)
      setCarregando(false)
    })()
    return () => {
      vivo = false
    }
  }, [])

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

        <NavegacaoServicosReforma
          secao={secao}
          onTrocar={(s) => setSearchParams({ secao: s }, { replace: true })}
        />

        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="flex items-start gap-3 text-sm text-amber-900">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
            <p>
              <strong>Uso responsável:</strong> antes de parametrizar o sistema ou emitir NFS-e,
              valide os enquadramentos com o contador responsável. Não prometemos economia nem
              resultado.
            </p>
          </CardContent>
        </Card>

        {secao === 'consulta' ? (
          <ConsultaServicosConteudo
            termoBusca={termoBusca}
            onTermoBuscaChange={setTermoBusca}
            itens={itens}
            cclass={cclass}
            parametros={parametros}
            carregando={carregando}
            reducoes={reducoes}
          />
        ) : null}

        {secao === 'consulta' ? (
          <TabelasServicos cclass={cclass} reducoes={reducoes} carregando={carregando} />
        ) : null}

        {secao === 'meus-servicos' ? (
          <MeusServicos
            itens={itens}
            cclass={cclass}
            parametros={parametros}
            carregando={carregando}
          />
        ) : null}

        {secao === 'calculadora' ? (
          <ServicosReformaCalculadora parametros={parametros} carregando={carregando} />
        ) : null}
      </div>
    </div>
  )
}
