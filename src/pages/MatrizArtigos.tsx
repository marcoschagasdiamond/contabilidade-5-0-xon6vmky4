import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, ExternalLink, Search, SlidersHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Slider } from '@/components/ui/slider'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import {
  EstadoVazioInteligente,
  type FiltroAtivoVazio,
} from '@/components/matriz/EstadoVazioInteligente'
import {
  casaTermoBusca,
  listarMatrizArtigos,
  palavrasDeBusca,
  rotuloSelo,
  SELOS_PERFIL,
  SELOS_REGIME,
  SELOS_SETOR,
} from '@/services/matrizArtigos'
import type { ArtigoMatriz, SelosArtigo } from '@/types/matrizArtigos'

const ANO_MIN = 2026
const ANO_MAX = 2033
const ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

interface ChipSelo {
  chave: string
  grupo: 'perfil' | 'regime' | 'setor'
}

/** Um filtro ativo que pode zerar os resultados — removível com 1 clique. */
type FiltroAtivo = FiltroAtivoVazio

const CHIPS_SELOS: ChipSelo[] = [
  ...SELOS_PERFIL.map((c) => ({ chave: c, grupo: 'perfil' as const })),
  ...SELOS_REGIME.map((c) => ({ chave: c, grupo: 'regime' as const })),
  ...SELOS_SETOR.map((c) => ({ chave: c, grupo: 'setor' as const })),
]

function artigoCobreSelo(a: ArtigoMatriz, chip: ChipSelo): boolean {
  const selos: SelosArtigo = a.selos ?? { perfil: [], regimes: [], setores: [] }
  if (chip.grupo === 'perfil') return (selos.perfil ?? []).includes(chip.chave)
  if (chip.grupo === 'regime') return (selos.regimes ?? []).includes(chip.chave)
  return (selos.setores ?? []).includes(chip.chave)
}

function rotuloGrupo(chip: ChipSelo): string {
  if (chip.grupo === 'perfil') return 'Perfil'
  if (chip.grupo === 'regime') return 'Regime'
  return 'Setor'
}

export default function MatrizArtigos() {
  const { artigos, carregando } = useArtigos()
  const [busca, setBusca] = useState('')
  const [lei, setLei] = useState('todas')
  const [livro, setLivro] = useState('todos')
  const [ano, setAno] = useState<number[]>([ANO_MAX])
  const [selosAtivos, setSelosAtivos] = useState<ChipSelo[]>([])
  const [abertos, setAbertos] = useState<Record<string, boolean>>({})

  const leis = useMemo(() => Array.from(new Set(artigos.map((a) => a.lei))).sort(), [artigos])
  const livros = useMemo(
    () =>
      Array.from(
        new Set(artigos.filter((a) => lei === 'todas' || a.lei === lei).map((a) => a.livro)),
      ).sort(),
    [artigos, lei],
  )

  const filtrados = useMemo(() => {
    const termo = busca.trim()
    return artigos.filter((a) => {
      if (lei !== 'todas' && a.lei !== lei) return false
      if (livro !== 'todos' && a.livro !== livro) return false
      if (!(a.vigencia_anos ?? []).includes(ano[0])) return false
      if (selosAtivos.length > 0 && !selosAtivos.every((chip) => artigoCobreSelo(a, chip)))
        return false
      // Conjunção no serviço (casaTermoBusca): cada palavra digitada tem que
      // casar em algum campo (numero_artigo, tema, titulo, explicacao_simples,
      // bloco) — "art 10 antecipacao" acha a ficha do art. 10 §§ 5º–7º mesmo
      // sem a sequência exata no texto.
      if (palavrasDeBusca(termo).length === 0) return true
      return casaTermoBusca(
        [a.numero_artigo, a.tema, a.titulo, a.explicacao_simples, a.bloco].join(' '),
        termo,
      )
    })
  }, [artigos, lei, livro, ano, selosAtivos, busca])

  /**
   * Selos do MESMO grupo são excludentes (Perfil: PF/PJ/Simples/MEI;
   * Regime: real/presumido; Setor): escolher um desmarca o anterior do
   * grupo. Grupos DIFERENTES acumulam (interseção E) e clicar num selo
   * já ativo o desmarca.
   */
  function toggleSelo(chip: ChipSelo) {
    setSelosAtivos((atual) => {
      const mesmoChip = (c: ChipSelo) => c.chave === chip.chave && c.grupo === chip.grupo
      if (atual.some(mesmoChip)) return atual.filter((c) => !mesmoChip(c))
      return [...atual.filter((c) => c.grupo !== chip.grupo), chip]
    })
  }

  /** Remove UM filtro sem tocar nos outros (estado vazio inteligente, 1 clique). */
  function removerFiltro(filtro: FiltroAtivo) {
    switch (filtro.tipo) {
      case 'lei':
        setLei('todas')
        break
      case 'livro':
        setLivro('todos')
        break
      case 'ano':
        setAno([ANO_MAX])
        break
      case 'selo':
        setSelosAtivos((atual) =>
          atual.filter((c) => !(c.chave === filtro.chip?.chave && c.grupo === filtro.chip?.grupo)),
        )
        break
      case 'busca':
        setBusca('')
        break
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      {/* pt-24 reserva a altura do cabeçalho fixo do Layout (soma ~80px:
          logo + nav em uma linha, py-4 quando não rolado) — sem isso os
          títulos da página nascem DEBAIXO do header escuro. */}
      <div className="mx-auto max-w-5xl px-4 pt-24 pb-8 sm:pt-28">
        <header className="mb-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Link to="/reforma-tributaria" className="hover:underline">
              Reforma Tributária
            </Link>
            <span aria-hidden="true">/</span>
            <span>Consulta Artigo a Artigo</span>
          </div>
          <h1 className="mt-2 flex items-center gap-2 text-2xl font-bold">
            <BookOpen className="h-6 w-6" aria-hidden="true" />
            Consulta Artigo a Artigo
          </h1>
          <p className="mt-1 text-muted-foreground">
            Material próprio da casa, artigo a artigo: LC 214/2025, LC 227/2026 e regulamentações
            (Decreto 12.955/2026, Decreto 13.194/2026, Resolução CGIBS 23/2026 e CGSN 196). Fase 1 —
            artigos-chave; novos blocos entram por atualizações seguintes.
          </p>
        </header>

        {/* Filtros */}
        <section aria-label="Filtros da consulta" className="mb-6 space-y-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar por artigo, tema ou palavra da explicação…"
              aria-label="Busca textual nos artigos"
              className="pl-9"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Lei</span>
              <select
                value={lei}
                onChange={(e) => {
                  setLei(e.target.value)
                  setLivro('todos')
                }}
                aria-label="Filtrar por lei"
                className="rounded-md border bg-background px-2 py-1.5 text-sm"
              >
                <option value="todas">Todas</option>
                {leis.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <span className="text-muted-foreground">Livro/Bloco</span>
              <select
                value={livro}
                onChange={(e) => setLivro(e.target.value)}
                aria-label="Filtrar por livro ou bloco"
                className="rounded-md border bg-background px-2 py-1.5 text-sm"
              >
                <option value="todos">Todos</option>
                {livros.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="flex items-center gap-1 text-muted-foreground">
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" /> Ano de vigência
              </span>
              <span className="font-medium" aria-live="polite">
                {ano[0]}
              </span>
            </div>
            <Slider
              min={ANO_MIN}
              max={ANO_MAX}
              step={1}
              value={ano}
              onValueChange={setAno}
              aria-label={`Ano de vigência: ${ano[0]}`}
            />
            <p className="mt-1 text-xs text-muted-foreground">
              Mostra artigos que valem no ano selecionado.
            </p>
          </div>

          <div>
            <p className="mb-1 text-sm text-muted-foreground">Selos</p>
            <div className="flex flex-wrap gap-1.5">
              {CHIPS_SELOS.map((chip) => {
                const ativo = selosAtivos.some(
                  (c) => c.chave === chip.chave && c.grupo === chip.grupo,
                )
                return (
                  <button
                    key={`${chip.grupo}:${chip.chave}`}
                    type="button"
                    onClick={() => toggleSelo(chip)}
                    aria-pressed={ativo}
                    className={cn(
                      'rounded-full border px-2.5 py-1 text-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                      ativo
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-background text-foreground hover:bg-muted',
                    )}
                  >
                    {rotuloSelo(chip.chave)}
                  </button>
                )
              })}
              {selosAtivos.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelosAtivos([])}
                  className="rounded-full px-2.5 py-1 text-xs underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Limpar selos
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Resultado */}
        {carregando ? (
          <div className="space-y-3" aria-live="polite" aria-busy="true">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : filtrados.length === 0 ? (
          <EstadoVazioInteligente
            artigos={artigos}
            lei={lei}
            livro={livro}
            ano={ano[0]}
            selosAtivos={selosAtivos}
            busca={busca}
            onRemoverFiltro={removerFiltro}
          />
        ) : (
          <ul className="space-y-3">
            {filtrados.map((a) => (
              <CardArtigo
                key={a.id}
                artigo={a}
                aberto={!!abertos[a.chave]}
                onToggle={() => setAbertos((atual) => ({ ...atual, [a.chave]: !atual[a.chave] }))}
              />
            ))}
          </ul>
        )}

        <p className="mt-6 text-center text-xs text-muted-foreground">
          {filtrados.length} de {artigos.length} artigos — Fase 1 (artigos-chave). O conteúdo é
          material próprio da Contabilidade 5.0.
        </p>
      </div>
    </div>
  )
}

function useArtigos() {
  const [artigos, setArtigos] = useState<ArtigoMatriz[]>([])
  const [carregando, setLoading] = useState(true)
  // A coleção matriz_artigos exige sessão (regras list/view com
  // @request.auth.id != ''): sem token, a resposta vem 200 com ZERO itens —
  // não é erro, o catch não pega e a tela ficava "Nenhum artigo encontrado"
  // logo após o login (padrão ClienteAtivoContext, v0.0.471/472). A leitura
  // só dispara com usuário definido e REFAZ sempre que a identidade muda
  // (login direto na rota, recarga de página com sessão ativa, troca de conta).
  const { user } = useAuth()
  const usuarioId = user?.id || null
  useEffect(() => {
    if (!usuarioId) {
      setArtigos([])
      setLoading(true)
      return
    }
    let vivo = true
    setLoading(true)
    void listarMatrizArtigos().then((lista) => {
      if (!vivo) return
      setArtigos(lista)
      setLoading(false)
      // Rede de segurança da corrida de token (montagem antes do authStore
      // hidratar): busca terminou vazia com sessão ativa → refaz UMA vez.
      if (lista.length === 0) {
        void listarMatrizArtigos().then((refeito) => {
          if (vivo && refeito.length > 0) setArtigos(refeito)
        })
      }
    })
    return () => {
      vivo = false
    }
  }, [usuarioId])
  return { artigos, carregando }
}

function CardArtigo({
  artigo,
  aberto,
  onToggle,
}: {
  artigo: ArtigoMatriz
  aberto: boolean
  onToggle: () => void
}) {
  const selos: SelosArtigo = artigo.selos ?? { perfil: [], regimes: [], setores: [] }
  const selosVisiveis = [
    ...(selos.perfil ?? []).map((s) => ({ s, g: 'Perfil' })),
    ...(selos.regimes ?? []).map((s) => ({ s, g: 'Regime' })),
    ...(selos.setores ?? []).map((s) => ({ s, g: 'Setor' })),
  ]
  const anosVigencia = [...(artigo.vigencia_anos ?? [])].sort()
  const vigencia =
    anosVigencia.length > 0
      ? anosVigencia[0] === anosVigencia[anosVigencia.length - 1]
        ? `${anosVigencia[0]}`
        : `${anosVigencia[0]}–${anosVigencia[anosVigencia.length - 1]}`
      : '—'

  return (
    <li>
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{artigo.lei}</Badge>
                <Badge variant="outline">{artigo.numero_artigo}</Badge>
                <span className="text-sm font-medium">{artigo.bloco}</span>
              </div>
              <h2 className="mt-1.5 text-base font-semibold">{artigo.tema}</h2>
              <p className="text-sm text-muted-foreground">{artigo.titulo}</p>
            </div>
            <div className="text-right">
              <Badge variant="outline">Vigência: {vigencia}</Badge>
            </div>
          </div>

          <p className="mt-3 text-sm">{artigo.explicacao_simples}</p>

          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={onToggle}
            aria-expanded={aberto}
          >
            {aberto ? 'Ver menos' : 'Ver na prática, exemplo e pontos de atenção'}
          </Button>

          {aberto && (
            <div className="mt-2 space-y-3 text-sm">
              <div>
                <h3 className="font-semibold">Na prática</h3>
                <p className="text-muted-foreground">{artigo.na_pratica}</p>
              </div>
              <div>
                <h3 className="font-semibold">Exemplo numérico</h3>
                <p className="rounded-md bg-muted p-2 font-mono text-xs">
                  {artigo.exemplo_numerico}
                </p>
              </div>
              <div>
                <h3 className="font-semibold">Pontos de atenção</h3>
                <p className="text-muted-foreground">{artigo.pontos_atencao}</p>
              </div>
              <div>
                <h3 className="font-semibold">Selos</h3>
                <div className="flex flex-wrap gap-1.5">
                  {selosVisiveis.map(({ s, g }) => (
                    <Badge key={`${g}:${s}`} variant="secondary" className="text-xs">
                      {g}: {rotuloSelo(s)}
                    </Badge>
                  ))}
                </div>
              </div>
              {artigo.norma_relacionada && (
                <Link
                  to={`/legislacao?ficha=${artigo.norma_relacionada}`}
                  className="inline-flex items-center gap-1 text-sm underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Ver ficha na Legislação
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </li>
  )
}
