import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  BookOpen,
  Building2,
  ExternalLink,
  Search,
  SlidersHorizontal,
} from 'lucide-react'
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
import { CardArtigo } from '@/components/matriz/CardArtigo'
import { SeletorEmpresaMatriz } from '@/components/matriz/SeletorEmpresaMatriz'
import { BannerChecklistAdequacao } from '@/components/matriz/BannerChecklistAdequacao'
import { useEmpresasParaMatriz } from '@/hooks/useEmpresasParaMatriz'
import {
  casaTermoBusca,
  listarMatrizArtigos,
  palavrasDeBusca,
  rotuloSelo,
  SELOS_PERFIL,
  SELOS_REGIME,
  SELOS_SETOR,
} from '@/services/matrizArtigos'
import {
  cruzarArtigosComPerfil,
  destaqueDoArtigo,
  perfilDeRegistroEmpresa,
} from '@/lib/artigosAplicaveis'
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
  const { empresas, carregando: carregandoEmpresas } = useEmpresasParaMatriz()
  const [busca, setBusca] = useState('')
  const [lei, setLei] = useState('todas')
  const [livro, setLivro] = useState('todos')
  const [ano, setAno] = useState<number[]>([ANO_MAX])
  const [selosAtivos, setSelosAtivos] = useState<ChipSelo[]>([])
  const [abertos, setAbertos] = useState<Record<string, boolean>>({})
  const [empresaId, setEmpresaId] = useState('')

  const leis = useMemo(() => Array.from(new Set(artigos.map((a) => a.lei))).sort(), [artigos])
  const livros = useMemo(
    () =>
      Array.from(
        new Set(artigos.filter((a) => lei === 'todas' || a.lei === lei).map((a) => a.livro)),
      ).sort(),
    [artigos, lei],
  )

  // Perfil da empresa selecionada (modo Empresa).
  const empresaSelecionada = useMemo(
    () => empresas.find((e) => e.id === empresaId) ?? null,
    [empresas, empresaId],
  )

  /** Cruzamento perfil × selos — MESMA lógica da aba 07 do relatório consolidado. */
  const cruzamento = useMemo(() => {
    if (!empresaSelecionada) return null
    return cruzarArtigosComPerfil(artigos, perfilDeRegistroEmpresa(empresaSelecionada))
  }, [artigos, empresaSelecionada])

  const modoEmpresa = !!cruzamento

  /**
   * Cadastro incompleto: sem regime E sem setor definidos, o cruzamento não
   * filtra nada — mostrar orientação em vez de lista vazia confusa.
   */
  const cadastroIncompleto =
    modoEmpresa &&
    cruzamento!.selosCliente.regime.length === 0 &&
    cruzamento!.selosCliente.setor.length === 0

  const baseFiltrados = cruzamento ? cruzamento.aplicaveis : artigos

  const filtrados = useMemo(() => {
    const termo = busca.trim()
    return baseFiltrados.filter((a) => {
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
  }, [baseFiltrados, lei, livro, ano, selosAtivos, busca])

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
      case 'empresa':
        setEmpresaId('')
        break
    }
  }

  const nomeEmpresaSelecionada =
    empresaSelecionada?.nome_empresa ||
    empresaSelecionada?.nome_contato ||
    empresaSelecionada?.cnpj ||
    ''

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

        {/* Seletor de empresa (modo Empresa) */}
        <section aria-label="Empresa selecionada" className="mb-4">
          <SeletorEmpresaMatriz
            empresas={empresas}
            valor={empresaId}
            onSelecionar={setEmpresaId}
            onLimpar={() => setEmpresaId('')}
            desabilitado={carregandoEmpresas}
          />
        </section>

        {/* Aviso do modo Empresa + destaque do checklist da empresa */}
        {modoEmpresa && empresaSelecionada && !cadastroIncompleto && (
          <div className="mb-4 space-y-3" role="status">
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm">
                  <span className="font-semibold">Modo Empresa:</span> você está vendo só os artigos
                  que atingem <span className="font-semibold">{nomeEmpresaSelecionada}</span> —
                  cruzamento por regime (
                  {cruzamento!.selosCliente.regime.map(rotuloSelo).join(', ') || 'não informado'}) ,
                  setor (
                  {cruzamento!.selosCliente.setor.map(rotuloSelo).join(', ') || 'não informado'}) e
                  perfil (
                  {cruzamento!.selosCliente.perfil.map(rotuloSelo).join(', ') || 'não informado'}) .
                  Os selos manuais continuam disponíveis para refinar.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => setEmpresaId('')}
                >
                  Limpar filtro de empresa
                </Button>
              </CardContent>
            </Card>
            <BannerChecklistAdequacao
              empresaId={empresaSelecionada.id as string}
              nomeEmpresa={nomeEmpresaSelecionada}
            />
          </div>
        )}

        {/* Cadastro incompleto: orientação em vez de lista vazia confusa */}
        {cadastroIncompleto && empresaSelecionada && (
          <div className="mb-4" role="alert">
            <Card className="border-amber-500/50 bg-amber-500/5">
              <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2">
                  <AlertTriangle
                    className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                    aria-hidden="true"
                  />
                  <p className="text-sm">
                    <span className="font-semibold">{nomeEmpresaSelecionada}</span> ainda não tem
                    regime e/ou setor preenchidos no cadastro — o cruzamento não consegue filtrar os
                    artigos. Complete o cadastro em{' '}
                    <Link
                      to="/dados-empresa"
                      className="underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      Dados da Empresa
                    </Link>{' '}
                    e volte aqui para ver os artigos aplicáveis.
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={() => setEmpresaId('')}
                >
                  Limpar filtro de empresa
                </Button>
              </CardContent>
            </Card>
          </div>
        )}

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
                destaque={
                  cruzamento && empresaSelecionada
                    ? destaqueDoArtigo(a, perfilDeRegistroEmpresa(empresaSelecionada))
                    : undefined
                }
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
