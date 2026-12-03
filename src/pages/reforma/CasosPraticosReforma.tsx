import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  BookOpenCheck,
  UploadCloud,
  Search,
  X,
  FileText,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { listarCasosReforma } from '@/services/casosReforma'
import { notaAtualizacaoCaso } from '@/types/casoReforma'
import type { CasoReforma, TipoImpacto } from '@/types/casoReforma'
import FiltrosCasos, { VALOR_TODOS } from '@/components/reforma/FiltrosCasos'
import DetalheCasoModal from '@/components/reforma/DetalheCasoModal'
import { rotuloTipoImpacto, corPrioridade } from '@/lib/casosReformaVisual'

/**
 * Tela de consulta da Base de Casos Práticos da Reforma Tributária.
 * Rota: /reforma-tributaria/casos
 * Filtros combináveis (regime, setor, bloco, prioridade, tipo de impacto) +
 * busca textual + contador + detalhe ao clicar + selos "Atualização".
 */
export default function CasosPraticosReforma() {
  const [casos, setCasos] = useState<CasoReforma[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [selecionado, setSelecionado] = useState<CasoReforma | null>(null)
  const [busca, setBusca] = useState('')
  const [filtroRegime, setFiltroRegime] = useState(VALOR_TODOS)
  const [filtroSetor, setFiltroSetor] = useState(VALOR_TODOS)
  const [filtroBloco, setFiltroBloco] = useState(VALOR_TODOS)
  const [filtroPrioridade, setFiltroPrioridade] = useState(VALOR_TODOS)
  const [filtroImpacto, setFiltroImpacto] = useState(VALOR_TODOS)

  useEffect(() => {
    document.title = 'Casos Práticos — Reforma Tributária'
    let ativo = true
    ;(async () => {
      try {
        const lista = await listarCasosReforma()
        if (ativo) setCasos(lista)
      } catch (e) {
        if (ativo)
          setErro(
            e instanceof Error
              ? e.message
              : 'Não foi possível carregar os casos. Verifique se você está logado.',
          )
      } finally {
        if (ativo) setCarregando(false)
      }
    })()
    return () => {
      ativo = false
    }
  }, [])

  const opcoes = useMemo(() => {
    const unicos = (valores: string[]) =>
      Array.from(new Set(valores.filter(Boolean).map((v) => v.trim()))).sort((a, b) =>
        a.localeCompare(b, 'pt-BR'),
      )
    return {
      regimes: unicos(casos.map((c) => c.regime_contribuinte)),
      setores: unicos(casos.map((c) => c.setor)),
      blocos: unicos(casos.map((c) => c.bloco_tematico)),
    }
  }, [casos])

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return casos.filter((c) => {
      if (filtroRegime !== VALOR_TODOS && c.regime_contribuinte !== filtroRegime) return false
      if (filtroSetor !== VALOR_TODOS && c.setor !== filtroSetor) return false
      if (filtroBloco !== VALOR_TODOS && c.bloco_tematico !== filtroBloco) return false
      if (filtroPrioridade !== VALOR_TODOS && c.prioridade !== filtroPrioridade) return false
      if (filtroImpacto !== VALOR_TODOS && (c.tipo_impacto || 'misto') !== filtroImpacto)
        return false
      if (termo) {
        const texto = `${c.titulo} ${c.situacao} ${c.questao_central} ${c.id_caso}`.toLowerCase()
        if (!texto.includes(termo)) return false
      }
      return true
    })
  }, [casos, busca, filtroRegime, filtroSetor, filtroBloco, filtroPrioridade, filtroImpacto])

  function limparFiltros() {
    setBusca('')
    setFiltroRegime(VALOR_TODOS)
    setFiltroSetor(VALOR_TODOS)
    setFiltroBloco(VALOR_TODOS)
    setFiltroPrioridade(VALOR_TODOS)
    setFiltroImpacto(VALOR_TODOS)
  }

  const temFiltro =
    !!busca ||
    filtroRegime !== VALOR_TODOS ||
    filtroSetor !== VALOR_TODOS ||
    filtroBloco !== VALOR_TODOS ||
    filtroPrioridade !== VALOR_TODOS ||
    filtroImpacto !== VALOR_TODOS

  if (carregando) {
    return (
      <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center" role="status">
        <div className="flex items-center gap-3 text-slate-500 text-sm">
          <RefreshCw className="w-5 h-5 animate-spin" />
          Carregando casos…
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <Link
              to="/reforma-tributaria"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#07132B] hover:text-[#D4AF37] mb-3"
            >
              <X className="w-4 h-4" /> Voltar ao hub
            </Link>
            <h1 className="text-2xl sm:text-3xl font-heading font-black text-[#07132B] flex items-center gap-2">
              <BookOpenCheck className="w-7 h-7 text-[#D4AF37]" />
              Casos Práticos da Reforma Tributária
            </h1>
            <p className="text-slate-600 text-sm mt-2">
              Base de consulta por setor e regime — enquadramento rápido no atendimento.
            </p>
          </div>
          <Button asChild className="bg-[#07132B] text-white hover:bg-[#1a2b52]">
            <Link to="/reforma-tributaria/casos/importar">
              <UploadCloud className="w-4 h-4 mr-2" />
              Importar casos
            </Link>
          </Button>
        </div>

        {erro && (
          <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4" />
            {erro}
          </div>
        )}

        {casos.length === 0 ? (
          <Card>
            <CardContent className="p-10 text-center space-y-4">
              <FileText className="w-12 h-12 text-slate-300 mx-auto" />
              <h2 className="text-lg font-bold text-[#07132B]">Nenhum caso importado ainda</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                A base de casos está vazia. Use o importador para carregar a planilha de casos
                práticos (CSV ou XLSX) — os dados entram exclusivamente pela importação.
              </p>
              <Button asChild className="bg-[#07132B] text-white hover:bg-[#1a2b52]">
                <Link to="/reforma-tributaria/casos/importar">
                  <UploadCloud className="w-4 h-4 mr-2" />
                  Abrir importador
                </Link>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <FiltrosCasos
              busca={busca}
              onBusca={setBusca}
              regime={filtroRegime}
              onRegime={setFiltroRegime}
              setor={filtroSetor}
              onSetor={setFiltroSetor}
              bloco={filtroBloco}
              onBloco={setFiltroBloco}
              prioridade={filtroPrioridade}
              onPrioridade={setFiltroPrioridade}
              impacto={filtroImpacto}
              onImpacto={setFiltroImpacto}
              opcoes={opcoes}
              onLimpar={limparFiltros}
              temFiltro={temFiltro}
            />

            <p className="text-sm font-semibold text-slate-700" aria-live="polite">
              {filtrados.length} de {casos.length} casos
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtrados.map((c) => {
                const nota = notaAtualizacaoCaso(c.id_caso)
                return (
                  <Card
                    key={c.id}
                    className="cursor-pointer hover:shadow-md transition-shadow focus-visible:ring-2 focus-visible:ring-[#D4AF37]"
                    role="button"
                    tabIndex={0}
                    aria-label={`Abrir caso ${c.id_caso}: ${c.titulo}`}
                    onClick={() => setSelecionado(c)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelecionado(c)
                      }
                    }}
                  >
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {c.id_caso}
                        </Badge>
                        <Badge className={`text-[10px] ${corPrioridade(c.prioridade)}`}>
                          {c.prioridade || 'P3'}
                        </Badge>
                      </div>
                      <CardTitle className="text-sm font-bold text-[#07132B] leading-snug">
                        {c.titulo}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-0 space-y-2">
                      <p className="text-xs text-slate-600 line-clamp-3">
                        {c.questao_central || c.situacao}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {c.regime_contribuinte && (
                          <Badge variant="secondary" className="text-[10px]">
                            {c.regime_contribuinte}
                          </Badge>
                        )}
                        {c.setor && (
                          <Badge variant="secondary" className="text-[10px]">
                            {c.setor}
                          </Badge>
                        )}
                        <Badge variant="outline" className="text-[10px]">
                          {rotuloTipoImpacto((c.tipo_impacto || 'misto') as TipoImpacto)}
                        </Badge>
                      </div>
                      {nota && (
                        <div className="rounded-md border border-amber-300 bg-amber-50 p-2 mt-2">
                          <span className="inline-block text-[10px] font-black uppercase tracking-wide text-amber-700 mb-0.5">
                            <ShieldAlert className="w-3 h-3 inline mr-1" />
                            {nota.titulo}
                          </span>
                          <p className="text-[11px] text-amber-900 leading-snug">{nota.texto}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )
              })}
            </div>

            {filtrados.length === 0 && (
              <Card>
                <CardContent className="p-8 text-center text-sm text-slate-600">
                  Nenhum caso corresponde aos filtros aplicados.
                </CardContent>
              </Card>
            )}
          </>
        )}
      </div>

      <DetalheCasoModal caso={selecionado} onClose={() => setSelecionado(null)} />
    </div>
  )
}
