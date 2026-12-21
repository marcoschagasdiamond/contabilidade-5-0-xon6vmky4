/**
 * Painel do módulo "Serviços na Reforma" — compartilhado entre a página
 * /servicos-reforma-consulta (standalone) e o módulo embutido na Calculadora
 * IBS/CBS (mesmo padrão do "Simples na Reforma": painel vivo ao lado da
 * calculadora, navegação interna e estado vivo sem sair da rota).
 *
 * Carrega as 4 coleções uma única vez (padrão da fatia 1/2) e renderiza as 3
 * seções existentes. Na página standalone a seção vai para a URL (query param
 * ?secao=..., como já era); no módulo embutido fica em estado interno — a URL
 * lá é da Calculadora, não pode ser sobrescrita. Reaproveita, sem duplicar,
 * os componentes existentes: ConsultaServicosConteudo,
 * ServicosReformaMeusServicos, ServicosReformaCalculadora, TabelasServicos.
 */
import { useEffect, useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import NavegacaoServicosReforma from '@/components/servicos/NavegacaoServicosReforma'
import type { SecaoServicos } from '@/components/servicos/NavegacaoServicosReforma'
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

const SECOES: SecaoServicos[] = ['consulta', 'meus-servicos', 'calculadora']

export function secaoValida(bruto: string | null): SecaoServicos {
  return SECOES.includes(bruto as SecaoServicos) ? (bruto as SecaoServicos) : 'consulta'
}

interface Props {
  /** Página standalone: seção inicial vem do query param (?secao=...). */
  secaoInicial?: SecaoServicos | null
  /** Página standalone: persiste a seção na URL. Ausente no módulo embutido. */
  onTrocarSecao?: (secao: SecaoServicos) => void
}

export default function ServicosReformaPainel({ secaoInicial = null, onTrocarSecao }: Props) {
  const [secao, setSecao] = useState<SecaoServicos>(secaoValida(secaoInicial))
  const [termoBusca, setTermoBusca] = useState('')
  const [itens, setItens] = useState<ItemLc116Nbs[]>([])
  const [cclass, setCclass] = useState<CClassTribNfse[]>([])
  const [reducoes, setReducoes] = useState<ReducaoServicosLc214[]>([])
  const [parametros, setParametros] = useState<ParametroAno[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (secaoInicial) setSecao(secaoValida(secaoInicial))
  }, [secaoInicial])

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

  const trocarSecao = (s: SecaoServicos) => {
    setSecao(s)
    onTrocarSecao?.(s)
  }

  return (
    <div className="space-y-6">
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

      <NavegacaoServicosReforma secao={secao} onTrocar={trocarSecao} />

      {secao === 'consulta' ? (
        <>
          <ConsultaServicosConteudo
            termoBusca={termoBusca}
            onTermoBuscaChange={setTermoBusca}
            itens={itens}
            cclass={cclass}
            parametros={parametros}
            carregando={carregando}
            reducoes={reducoes}
          />
          <TabelasServicos cclass={cclass} reducoes={reducoes} carregando={carregando} />
        </>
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
  )
}
