import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Input } from '@/components/ui/input'
import { SelectAcaoChecklist } from '@/components/checklist/SelectAcaoChecklist'
import { AnexoEvidencia } from '@/components/checklist/AnexoEvidencia'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/AuthContext'
import { useClienteAtivo } from '@/context/ClienteAtivoContext'
import {
  ChecklistItem,
  chaveItem,
  concluirItem,
  gerarChecklistEmpresa,
  listarItensEmpresa,
  reabrirItem,
  salvarItem,
} from '@/services/checklistAdequacao'
import { BadgeNormasRadar } from '@/components/checklist/BadgeNormasRadar'
import {
  listarOcorrenciasRadar,
  mapaOcorrenciasPorItem,
  type OcorrenciaRadar,
} from '@/lib/radarChecklist'
import {
  CheckCircle2,
  Circle,
  ClipboardList,
  ListFilter,
  Loader2,
  RotateCcw,
  Save,
  SearchCheck,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'

interface BlocoInfo {
  numero: number
  titulo: string
  objetivo: string
}

const BLOCOS: BlocoInfo[] = [
  {
    numero: 1,
    titulo: 'Sistemas e TI',
    objetivo:
      'Garantir que ERP, emissor NF-e/NFS-e e apuração suportem IBS/CBS/IS nos prazos legais.',
  },
  {
    numero: 2,
    titulo: 'Cadastros e Classificação',
    objetivo:
      '100% do portfólio classificado no novo regime, com critério documentado e defensável.',
  },
  {
    numero: 3,
    titulo: 'Processos Internos',
    objetivo:
      'Redesenhar o ciclo fiscal para operar dois sistemas simultâneos sem perda de controle.',
  },
  {
    numero: 4,
    titulo: 'Transição e Créditos',
    objetivo: 'Proteger caixa e crédito na convivência entre sistema antigo e novo.',
  },
  {
    numero: 5,
    titulo: 'Capacitação',
    objetivo: 'Equipe apta antes da entrada em produção.',
  },
  {
    numero: 6,
    titulo: 'Documentação e Compliance',
    objetivo: 'Política, obrigações e contratos alinhados, com trilha de auditoria.',
  },
  {
    numero: 7,
    titulo: 'Financeiro e Precificação',
    objetivo: 'Conhecer o impacto real na margem e reprecificar antes da virada.',
  },
  {
    numero: 8,
    titulo: 'Jurídico e Consultoria',
    objetivo: 'Antecipar risco jurídico e capturar oportunidade lícita de planejamento.',
  },
  {
    numero: 9,
    titulo: 'Governança e Risco',
    objetivo: 'Dar dono, rito e evidência ao processo de adequação.',
  },
]

const CORES_CRITICIDADE: Record<string, string> = {
  Crítica: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
  Alta: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
  Média: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
}

function prazoDezembro2026(item: ChecklistItem): boolean {
  const p = (item.prazo || '').toLowerCase()
  return p.includes('dez/2026') || p.includes('dezembro/2026')
}

function fmtData(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('pt-BR')
}

export default function ChecklistAdequacao() {
  const navigate = useNavigate()
  const { toast } = useToast()
  const { nivelAcesso } = useAuth()
  const {
    clientes,
    clienteAtivoId,
    carregando: carregandoClientes,
    selecionarClienteAtivo,
  } = useClienteAtivo()

  const [itens, setItens] = useState<ChecklistItem[]>([])
  const [carregando, setCarregando] = useState(true)
  const [verificando, setVerificando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [filtroCriticidade, setFiltroCriticidade] = useState<string>('todas')
  const [filtroStatus, setFiltroStatus] = useState<string>('todos')
  const [itemEdicao, setItemEdicao] = useState<ChecklistItem | null>(null)
  const [dataConclusao, setDataConclusao] = useState('')
  const [observacao, setObservacao] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Fase 3 (Frente 1) — ocorrências do Radar Legislativo relacionadas por tema.
  // Leitura degradável: sem ocorrências (ou em caso de erro), mapa vazio e
  // nenhum badge renderizado. Carrega uma única vez (uma chamada ao banco
  // alimenta todos os badges da tela) e não depende de cliente ativo.
  const [ocorrenciasRadar, setOcorrenciasRadar] = useState<OcorrenciaRadar[]>([])
  useEffect(() => {
    let ativo = true
    listarOcorrenciasRadar().then((lista) => {
      if (ativo) setOcorrenciasRadar(lista)
    })
    return () => {
      ativo = false
    }
  }, [])

  /**
   * Mapa chave do item (bloco::subsecao::descricao) → ocorrências do Radar
   * relacionadas por tema. A chave é a MESMA trilha textual do seed/template
   * (chaveItem do serviço do checklist), então o mapa casa com itens instanciais
   * e template por igual.
   */
  const normasPorItem = useMemo(
    () => mapaOcorrenciasPorItem(itens, ocorrenciasRadar, (i) => chaveItem(i)),
    [itens, ocorrenciasRadar],
  )

  const isEmpresario = nivelAcesso === 'empresario'

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro(null)
    try {
      if (clienteAtivoId) {
        // Leitura apenas: NADA é processado/instanciado no carregamento.
        const lista = await listarItensEmpresa(clienteAtivoId)
        setItens(lista)
      } else {
        setItens([])
      }
    } catch (e: any) {
      console.warn('[Checklist] erro ao carregar:', e)
      setErro(e?.message || 'Falha ao carregar o checklist.')
      setItens([])
    } finally {
      setCarregando(false)
    }
  }, [clienteAtivoId])

  useEffect(() => {
    carregar()
  }, [carregar])

  /**
   * Processa o checklist SOMENTE quando o usuário clica em "Verificar" —
   * nunca no carregamento da tela ou na troca de empresa. Uma única chamada à
   * rota em lote do pb_hooks cria os itens faltantes (idempotente).
   */
  const verificar = useCallback(async () => {
    if (!clienteAtivoId || verificando) return
    setVerificando(true)
    setErro(null)
    try {
      await gerarChecklistEmpresa(clienteAtivoId)
      const lista = await listarItensEmpresa(clienteAtivoId)
      setItens(lista)
      toast({ title: 'Checklist atualizado', description: 'Plano de ação gerado com sucesso.' })
    } catch (e: any) {
      console.warn('[Checklist] erro ao verificar:', e)
      setErro(e?.message || 'Falha ao processar o checklist.')
      toast({
        title: 'Erro ao processar o checklist',
        description: e?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setVerificando(false)
    }
  }, [clienteAtivoId, verificando, toast])

  const porChave = useMemo(() => {
    const m = new Map<string, ChecklistItem>()
    for (const i of itens) m.set(chaveItem(i), i)
    return m
  }, [itens])

  const itensFiltrados = useMemo(() => {
    return itens.filter((i) => {
      if (filtroCriticidade !== 'todas' && i.criticidade !== filtroCriticidade) return false
      if (filtroStatus !== 'todos' && i.status !== filtroStatus) return false
      return true
    })
  }, [itens, filtroCriticidade, filtroStatus])

  const visaoBlocos = useMemo(() => {
    return BLOCOS.map((b) => {
      const doBloco = itensFiltrados.filter((i) => i.bloco === b.numero)
      const todosDoBloco = itens.filter((i) => i.bloco === b.numero)
      const concluidos = todosDoBloco.filter((i) => i.status === 'concluido').length
      const pct = todosDoBloco.length > 0 ? Math.round((concluidos / todosDoBloco.length) * 100) : 0
      return { info: b, itens: doBloco, total: todosDoBloco.length, concluidos, pct }
    }).filter((b) => b.total > 0)
  }, [itens, itensFiltrados])

  const progressoGlobal = useMemo(() => {
    if (itens.length === 0) return 0
    const concluidos = itens.filter((i) => i.status === 'concluido').length
    return Math.round((concluidos / itens.length) * 100)
  }, [itens])

  const vencendoDez2026 = useMemo(
    () => itens.filter((i) => prazoDezembro2026(i) && i.status !== 'concluido').length,
    [itens],
  )

  const abrirEdicao = useCallback((item: ChecklistItem) => {
    setItemEdicao(item)
    setDataConclusao(
      item.data_conclusao
        ? item.data_conclusao.slice(0, 10)
        : new Date().toISOString().slice(0, 10),
    )
    setObservacao(item.observacao || '')
  }, [])

  const fecharEdicao = useCallback(() => {
    setItemEdicao(null)
  }, [])

  const confirmarConclusao = useCallback(async () => {
    if (!itemEdicao) return
    setSalvando(true)
    try {
      const atualizado = await concluirItem(itemEdicao.id, {
        data_conclusao: dataConclusao,
        observacao: observacao.trim(),
      })
      setItens((prev) => prev.map((i) => (i.id === atualizado.id ? atualizado : i)))
      setItemEdicao(null)
      toast({ title: 'Item concluído', description: 'Progresso atualizado com data e observação.' })
    } catch (e: any) {
      console.warn('[Checklist] erro ao concluir item:', e)
      toast({
        title: 'Erro ao concluir item',
        description: e?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }, [itemEdicao, dataConclusao, observacao, toast])

  const aoReabrir = useCallback(
    async (item: ChecklistItem) => {
      try {
        const atualizado = await reabrirItem(item.id)
        setItens((prev) => prev.map((i) => (i.id === atualizado.id ? atualizado : i)))
        toast({ title: 'Item reaberto' })
      } catch (e: any) {
        console.warn('[Checklist] erro ao reabrir item:', e)
        toast({
          title: 'Erro ao reabrir item',
          description: e?.message || 'Tente novamente.',
          variant: 'destructive',
        })
      }
    },
    [toast],
  )

  const aoSalvarEdicao = useCallback(async () => {
    if (!itemEdicao) return
    setSalvando(true)
    try {
      // Item pendente/em_andamento aberto por "Concluir": grava status +
      // data + observação numa ÚNICA operação (bug: o status antigo era
      // preservado e a conclusão nunca ficava registrada).
      if (itemEdicao.status !== 'concluido') {
        const atualizado = await concluirItem(itemEdicao.id, {
          data_conclusao: dataConclusao,
          observacao: observacao.trim(),
        })
        setItens((prev) => prev.map((i) => (i.id === atualizado.id ? atualizado : i)))
        setItemEdicao(null)
        toast({
          title: 'Item concluído',
          description: 'Progresso atualizado com data e observação.',
        })
      } else {
        // Item JÁ concluído: comportamento de edição (status preservado).
        const atualizado = await salvarItem(itemEdicao.id, {
          status: 'concluido',
          data_conclusao: dataConclusao,
          observacao: observacao.trim(),
        })
        setItens((prev) => prev.map((i) => (i.id === atualizado.id ? atualizado : i)))
        setItemEdicao(null)
        toast({ title: 'Item atualizado' })
      }
    } catch (e: any) {
      console.warn('[Checklist] erro ao salvar item:', e)
      toast({
        title: 'Erro ao salvar item',
        description: e?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }, [itemEdicao, dataConclusao, observacao, toast])

  const empresaAtiva = useMemo(
    () => clientes.find((c) => c.id === clienteAtivoId || c.empresa_id === clienteAtivoId),
    [clientes, clienteAtivoId],
  )

  const trocarEmpresa = useCallback(
    async (id: string) => {
      if (isEmpresario) return
      await selecionarClienteAtivo(id)
    },
    [isEmpresario, selecionarClienteAtivo],
  )

  return (
    <div className="min-h-dvh bg-gradient-to-b from-slate-50 to-white">
      {/* topo */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex items-center gap-3">
            <ClipboardList className="h-8 w-8 text-emerald-400" aria-hidden="true" />
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">Checklist de Adequação</h1>
              <p className="text-sm text-slate-300">Reforma Tributária — plano de ação completo</p>
            </div>
          </div>

          {empresaAtiva && (
            <p className="mt-3 text-sm text-slate-300">
              Empresa: <span className="font-semibold text-white">{empresaAtiva.nome}</span>
            </p>
          )}

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-lg bg-white/10 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-300">Progresso global</p>
              <p className="mt-1 text-2xl font-bold">{progressoGlobal}%</p>
              <Progress
                value={progressoGlobal}
                className="mt-2 h-2 bg-white/20"
                aria-label="Progresso global do checklist"
              />
            </div>
            <div className="rounded-lg bg-white/10 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-300">Itens concluídos</p>
              <p className="mt-1 text-2xl font-bold">
                {itens.filter((i) => i.status === 'concluido').length}
                <span className="text-base font-normal text-slate-300"> / {itens.length}</span>
              </p>
            </div>
            <div className="rounded-lg bg-white/10 p-4">
              <p className="text-xs uppercase tracking-wide text-slate-300">Vencendo em Dez/2026</p>
              <p className="mt-1 text-2xl font-bold text-amber-300">{vencendoDez2026}</p>
              <p className="text-xs text-slate-300">itens pendentes com prazo neste mês</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* seletor de empresa */}
        {!isEmpresario && (
          <div className="mb-6">
            <SelectAcaoChecklist
              id="seletor-empresa-checklist"
              label="Empresa"
              value={clienteAtivoId || ''}
              options={clientes.map((c) => ({ value: c.id, label: c.nome }))}
              onChange={trocarEmpresa}
              className="w-full sm:w-96"
              mensagemVazia={
                carregandoClientes
                  ? 'Carregando empresas da carteira…'
                  : 'Nenhuma empresa na carteira — cadastre um cliente para filtrar.'
              }
            />
          </div>
        )}

        {/* filtros */}
        <div className="mb-6 flex flex-wrap items-end gap-4">
          <div>
            <SelectAcaoChecklist
              id="filtro-criticidade"
              label="Criticidade"
              value={filtroCriticidade}
              options={[
                { value: 'todas', label: 'Todas' },
                { value: 'Crítica', label: 'Crítica' },
                { value: 'Alta', label: 'Alta' },
                { value: 'Média', label: 'Média' },
              ]}
              onChange={setFiltroCriticidade}
              className="w-44"
            />
          </div>
          <div>
            <SelectAcaoChecklist
              id="filtro-status"
              label="Status"
              value={filtroStatus}
              options={[
                { value: 'todos', label: 'Todos' },
                { value: 'pendente', label: 'Pendente' },
                { value: 'em_andamento', label: 'Em andamento' },
                { value: 'concluido', label: 'Concluído' },
              ]}
              onChange={setFiltroStatus}
              className="w-44"
            />
          </div>
          {(filtroCriticidade !== 'todas' || filtroStatus !== 'todos') && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setFiltroCriticidade('todas')
                setFiltroStatus('todos')
              }}
            >
              <RotateCcw className="mr-1 h-4 w-4" aria-hidden="true" /> Limpar filtros
            </Button>
          )}

          {/* Processamento manual: o checklist só é gerado aqui, sob clique —
              nunca no carregamento da tela ou na troca de empresa. */}
          {!isEmpresario && clienteAtivoId && (
            <Button onClick={verificar} disabled={verificando} className="sm:ml-auto">
              {verificando ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                  Verificando…
                </>
              ) : (
                <>
                  <SearchCheck className="mr-2 h-4 w-4" aria-hidden="true" /> Verificar
                </>
              )}
            </Button>
          )}
        </div>

        {carregando ? (
          <div className="space-y-4" aria-busy="true" aria-live="polite">
            <span className="sr-only">Carregando checklist…</span>
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-40 w-full" />
            ))}
          </div>
        ) : erro ? (
          <Card className="border-red-200">
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              <AlertTriangle className="h-10 w-10 text-red-500" aria-hidden="true" />
              <p className="font-medium text-red-700 dark:text-red-400">{erro}</p>
              <Button variant="outline" onClick={carregar}>
                <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" /> Tentar novamente
              </Button>
            </CardContent>
          </Card>
        ) : itens.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
              {verificando ? (
                <>
                  <Loader2 className="h-10 w-10 animate-spin text-emerald-600" aria-hidden="true" />
                  <p className="font-medium" aria-live="polite" aria-busy="true">
                    Verificando adequação… gerando o plano de ação da empresa.
                  </p>
                  <p className="text-sm text-slate-500">
                    O processamento acontece em uma única etapa e costuma levar poucos segundos.
                  </p>
                </>
              ) : (
                <>
                  <ListFilter className="h-10 w-10 text-slate-400" aria-hidden="true" />
                  <p className="font-medium">Nenhum item de checklist para esta empresa.</p>
                  <p className="max-w-md text-sm text-slate-500">
                    Clique em “Verificar”, acima, para processar o checklist desta empresa e gerar o
                    plano de ação completo da Reforma Tributária — nada é processado
                    automaticamente.
                  </p>
                </>
              )}
              <Button variant="ghost" size="sm" onClick={() => navigate('/reforma-tributaria')}>
                Voltar ao hub da Reforma Tributária
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-8">
            {visaoBlocos.map(({ info, itens: doBloco, total, concluidos, pct }) => (
              <Card key={info.numero}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <CardTitle className="text-lg">
                        Bloco {info.numero} — {info.titulo}
                      </CardTitle>
                      <p className="mt-1 text-sm text-slate-500">{info.objetivo}</p>
                    </div>
                    <div className="w-full max-w-xs">
                      <div className="mb-1 flex justify-between text-xs text-slate-500">
                        <span>
                          {concluidos}/{total} concluídos
                        </span>
                        <span className="font-semibold">{pct}%</span>
                      </div>
                      <Progress
                        value={pct}
                        aria-label={`Progresso do bloco ${info.numero}: ${pct}%`}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {doBloco.map((item) => {
                    const concluido = item.status === 'concluido'
                    const dez2026 = prazoDezembro2026(item)
                    return (
                      <div
                        key={item.id}
                        className={`rounded-lg border p-4 ${
                          dez2026 && !concluido
                            ? 'border-amber-300 bg-amber-50 dark:border-amber-700 dark:bg-amber-950/40'
                            : ''
                        }`}
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            <p
                              className={`font-medium ${concluido ? 'text-slate-400 line-through' : ''}`}
                            >
                              {item.descricao}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <Badge className={CORES_CRITICIDADE[item.criticidade] || ''}>
                                {item.criticidade}
                              </Badge>
                              <Badge variant="outline">{item.area}</Badge>
                              {item.responsavel && (
                                <span className="text-xs text-slate-500">{item.responsavel}</span>
                              )}
                              {item.prazo && (
                                <span
                                  className={`text-xs ${
                                    dez2026 && !concluido
                                      ? 'font-semibold text-amber-700 dark:text-amber-300'
                                      : 'text-slate-500'
                                  }`}
                                >
                                  Prazo: {item.prazo}
                                </span>
                              )}
                              {dez2026 && !concluido && (
                                <Badge className="bg-amber-500 text-white">
                                  Vencendo em Dez/2026
                                </Badge>
                              )}
                              {concluido && item.data_conclusao && (
                                <span className="text-xs text-emerald-600 dark:text-emerald-400">
                                  Concluído em {fmtData(item.data_conclusao)}
                                </span>
                              )}
                              {/* Fase 3: ocorrências do Radar relacionadas ao tema do item */}
                              <BadgeNormasRadar
                                ocorrencias={normasPorItem.get(chaveItem(item)) || []}
                              />
                            </div>
                            {item.observacao && (
                              <p className="mt-2 text-sm text-slate-500">{item.observacao}</p>
                            )}
                            {item.evidencia && (
                              <p className="mt-1 text-xs text-slate-400">
                                Evidência: {item.evidencia}
                              </p>
                            )}
                            {/* Fase 2: anexo PDF/JPG/PNG como evidência de conclusão */}
                            <AnexoEvidencia
                              item={item}
                              onAtualizado={(atualizado) =>
                                setItens((prev) =>
                                  prev.map((i) => (i.id === atualizado.id ? atualizado : i)),
                                )
                              }
                            />
                          </div>
                          <div className="flex shrink-0 items-center gap-2">
                            {concluido ? (
                              <>
                                <CheckCircle2
                                  className="h-5 w-5 text-emerald-600"
                                  aria-hidden="true"
                                />
                                <Button variant="outline" size="sm" onClick={() => aoReabrir(item)}>
                                  <RotateCcw className="mr-1 h-4 w-4" aria-hidden="true" /> Reabrir
                                </Button>
                              </>
                            ) : (
                              <>
                                <Circle className="h-5 w-5 text-slate-300" aria-hidden="true" />
                                <Button size="sm" onClick={() => abrirEdicao(item)}>
                                  Concluir
                                </Button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  {doBloco.length === 0 && (
                    <p className="text-sm text-slate-400">Nenhum item neste filtro.</p>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* modal concluir/editar */}
      <Dialog open={itemEdicao !== null} onOpenChange={(open) => (!open ? fecharEdicao() : null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Concluir item do checklist</DialogTitle>
            <DialogDescription>{itemEdicao?.descricao}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="data-conclusao">Data de conclusão</Label>
              <Input
                id="data-conclusao"
                type="date"
                value={dataConclusao}
                onChange={(e) => setDataConclusao(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="observacao-item">Observação</Label>
              <Textarea
                id="observacao-item"
                placeholder="Detalhes do que foi feito, responsável, evidência anexa…"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                rows={3}
              />
            </div>
            {itemEdicao && (
              <div>
                <Label>Evidência (PDF, JPG ou PNG até 10MB)</Label>
                <AnexoEvidencia
                  item={itemEdicao}
                  onAtualizado={(atualizado) => {
                    setItens((prev) => prev.map((i) => (i.id === atualizado.id ? atualizado : i)))
                    setItemEdicao(atualizado)
                  }}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={fecharEdicao} disabled={salvando}>
              Cancelar
            </Button>
            <Button onClick={aoSalvarEdicao} disabled={salvando}>
              <Save className="mr-2 h-4 w-4" aria-hidden="true" />
              {salvando ? 'Salvando…' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
