import { useCallback, useEffect, useId, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Loader2, Plus, Trash2 } from 'lucide-react'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { useToast } from '@/hooks/use-toast'
import {
  adicionarAlvoPrioritarioRadar,
  alternarFonteRadar,
  AlvoPrioritarioRadar,
  FonteRadar,
  listarAlvosPrioritariosRadar,
  listarFontesRadar,
  removerAlvoPrioritarioRadar,
  RespostaVarreduraRadar,
} from '@/services/radarTributario'

const alvoSchema = z.object({
  sigla: z
    .string()
    .min(2, 'Informe a sigla da norma (ex.: LC, LEI, MPV, ADI)')
    .max(12, 'Sigla muito longa (máx. 12 caracteres)'),
  rotulo: z.string().max(40, 'Rótulo muito longo (máx. 40 caracteres)'),
  numero: z.string().min(1, 'Informe o número da norma (ex.: 239)'),
  ano: z.string().regex(/^\d{4}$/, 'Informe o ano com 4 dígitos (ex.: 2026)'),
  fonte: z.string().min(1, 'Selecione a fonte de consulta'),
})

type AlvoFormValues = z.infer<typeof alvoSchema>

type EstadoFonteVarredura = 'consultada' | 'sem_registros' | 'indisponivel' | 'desativada'

const ROTULOS_ESTADO_FONTE: Record<EstadoFonteVarredura, string> = {
  consultada: 'Consultada',
  sem_registros: 'Sem registros pertinentes',
  indisponivel: 'Indisponível',
  desativada: 'Desativada',
}

const CLASSES_ESTADO_FONTE: Record<EstadoFonteVarredura, string> = {
  consultada: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  sem_registros: 'bg-amber-50 text-amber-800 border-amber-300',
  indisponivel: 'bg-red-50 text-red-800 border-red-200',
  desativada: 'bg-slate-100 text-slate-600 border-slate-300',
}

interface PainelFontesRadarProps {
  /** Painel expandido ou recolhido (controlado pela página; abre após cada varredura) */
  aberto: boolean
  /** Alterna expandido/recolhido */
  onToggleAberto: () => void
  /** Resultado da última varredura do /radar/sincronizar (null até a 1ª varredura) */
  ultimaVarredura: RespostaVarreduraRadar | null
}

export function PainelFontesRadar({
  aberto,
  onToggleAberto,
  ultimaVarredura,
}: PainelFontesRadarProps) {
  const { toast } = useToast()
  const [fontes, setFontes] = useState<FonteRadar[]>([])
  const [alvos, setAlvos] = useState<AlvoPrioritarioRadar[]>([])
  const [carregando, setCarregando] = useState(true)
  const [alternandoId, setAlternandoId] = useState<string | null>(null)
  const [removendoId, setRemovendoId] = useState<string | null>(null)
  const [salvandoAlvo, setSalvandoAlvo] = useState(false)
  const uid = useId()

  const carregar = useCallback(async () => {
    try {
      setCarregando(true)
      const [fs, als] = await Promise.all([listarFontesRadar(), listarAlvosPrioritariosRadar()])
      setFontes(fs)
      setAlvos(als)
    } catch (err) {
      console.warn('[Painel Fontes Radar] Erro ao carregar fontes/alvos:', err)
    } finally {
      setCarregando(false)
    }
  }, [])

  // Recarrega ao montar e após cada varredura (para refletir alvos novos consultados)
  useEffect(() => {
    carregar()
  }, [carregar, ultimaVarredura])

  const form = useForm<AlvoFormValues>({
    resolver: zodResolver(alvoSchema),
    mode: 'onTouched',
    defaultValues: { sigla: '', rotulo: '', numero: '', ano: '', fonte: '' },
  })

  const estadoDaFonte = (nome: string): EstadoFonteVarredura | null => {
    if (!ultimaVarredura) return null
    if ((ultimaVarredura.fontes_falhadas || []).includes(nome)) return 'indisponivel'
    if ((ultimaVarredura.fontes_desativadas || []).includes(nome)) return 'desativada'
    if ((ultimaVarredura.fontes_sem_registros || []).includes(nome)) return 'sem_registros'
    if ((ultimaVarredura.fontes_consultadas || []).includes(nome)) return 'consultada'
    return null
  }

  const handleAlternarFonte = async (fonte: FonteRadar, novaAtiva: boolean) => {
    setAlternandoId(fonte.id)
    const ok = await alternarFonteRadar(fonte.id, novaAtiva)
    setAlternandoId(null)
    if (ok) {
      setFontes((prev) => prev.map((f) => (f.id === fonte.id ? { ...f, ativa: novaAtiva } : f)))
      toast({
        title: novaAtiva ? 'Fonte ativada' : 'Fonte desativada',
        description: novaAtiva
          ? `${fonte.nome} volta a ser consultada na próxima varredura.`
          : `${fonte.nome} será pulada na próxima varredura.`,
      })
    } else {
      toast({
        variant: 'destructive',
        title: 'Erro ao alterar fonte',
        description: `Não foi possível atualizar ${fonte.nome}. Tente novamente.`,
      })
    }
  }

  const onSubmitAlvo = async (values: AlvoFormValues) => {
    setSalvandoAlvo(true)
    const criado = await adicionarAlvoPrioritarioRadar({
      sigla: values.sigla,
      rotulo: values.rotulo,
      numero: values.numero,
      ano: values.ano,
      fonte: values.fonte,
    })
    setSalvandoAlvo(false)
    if (criado) {
      setAlvos((prev) => [criado, ...prev])
      form.reset()
      toast({
        title: 'Alvo prioritário adicionado',
        description: `${criado.sigla} nº ${criado.numero}/${criado.ano} será buscado na próxima varredura.`,
      })
    } else {
      toast({
        variant: 'destructive',
        title: 'Erro ao adicionar alvo',
        description: 'Verifique se já não existe alvo com a mesma sigla, número e ano.',
      })
    }
  }

  const handleRemoverAlvo = async (alvo: AlvoPrioritarioRadar) => {
    setRemovendoId(alvo.id)
    const ok = await removerAlvoPrioritarioRadar(alvo.id)
    setRemovendoId(null)
    if (ok) {
      setAlvos((prev) => prev.filter((a) => a.id !== alvo.id))
      toast({
        title: 'Alvo prioritário removido',
        description: `${alvo.sigla} nº ${alvo.numero}/${alvo.ano} não será mais monitorado.`,
      })
    } else {
      toast({
        variant: 'destructive',
        title: 'Erro ao remover alvo',
        description: 'Não foi possível remover o alvo prioritário. Tente novamente.',
      })
    }
  }

  return (
    <Card
      className="border-2 border-[#07132B]/20 shadow-md bg-white"
      data-testid="painel-fontes-radar"
    >
      <CardHeader className="pb-3 border-b border-slate-100">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="text-base font-bold text-[#07132B]">
            Painel de Fontes de consulta — Radar Tributário
          </CardTitle>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-[#07132B] text-[#D4AF37]">
              Acesso master
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-7 text-[11px] font-bold"
              onClick={onToggleAberto}
              aria-expanded={aberto}
              aria-controls={`conteudo-painel-fontes-${uid}`}
            >
              {aberto ? 'Recolher' : 'Expandir'}
            </Button>
          </div>
        </div>
        <p className="text-xs text-slate-500 mt-1">
          Configuração usada pela varredura automática do Radar. Fontes desativadas são puladas;
          alvos prioritários são buscados mesmo sem filtro de pertinência.
        </p>
      </CardHeader>
      {aberto && (
        <CardContent id={`conteudo-painel-fontes-${uid}`} className="pt-4 space-y-6">
          {/* (a) Fontes de consulta com toggle ativa/inativa */}
          <section aria-labelledby={`titulo-fontes-${uid}`}>
            <h3
              id={`titulo-fontes-${uid}`}
              className="text-sm font-bold text-[#07132B] uppercase tracking-wide mb-2"
            >
              Fontes de consulta
            </h3>
            {carregando ? (
              <p className="text-xs text-slate-500 font-mono">Carregando fontes...</p>
            ) : fontes.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono">
                Nenhuma fonte cadastrada no banco (usando defaults do hook).
              </p>
            ) : (
              <ul role="list" className="space-y-2">
                {fontes.map((fonte) => {
                  const estado = estadoDaFonte(fonte.nome)
                  return (
                    <li
                      key={fonte.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5"
                    >
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-[#07132B]">{fonte.nome}</span>
                        {estado && (
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase border ${CLASSES_ESTADO_FONTE[estado]}`}
                          >
                            {ROTULOS_ESTADO_FONTE[estado]}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-medium ${fonte.ativa ? 'text-emerald-700' : 'text-slate-500'}`}
                        >
                          {fonte.ativa ? 'Ativa' : 'Inativa'}
                        </span>
                        <Switch
                          checked={fonte.ativa}
                          disabled={alternandoId === fonte.id}
                          onCheckedChange={(novaAtiva) => handleAlternarFonte(fonte, novaAtiva)}
                          aria-label={`${fonte.ativa ? 'Desativar' : 'Ativar'} fonte ${fonte.nome}`}
                        />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          {/* (b) Alvos prioritários: lista + adicionar/remover */}
          <section aria-labelledby={`titulo-alvos-${uid}`}>
            <h3
              id={`titulo-alvos-${uid}`}
              className="text-sm font-bold text-[#07132B] uppercase tracking-wide mb-2"
            >
              Alvos prioritários
            </h3>
            {carregando ? (
              <p className="text-xs text-slate-500 font-mono">Carregando alvos...</p>
            ) : alvos.length === 0 ? (
              <p className="text-xs text-slate-500 font-mono">
                Nenhum alvo prioritário cadastrado.
              </p>
            ) : (
              <ul role="list" className="space-y-2 mb-4">
                {alvos.map((alvo) => (
                  <li
                    key={alvo.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-[#07132B] text-[#D4AF37]">
                        {alvo.rotulo || alvo.sigla}
                      </span>
                      <span className="text-sm font-semibold text-[#07132B]">
                        nº {alvo.numero}/{alvo.ano}
                      </span>
                      {alvo.fonte && (
                        <span className="text-[11px] text-slate-500 font-mono">{alvo.fonte}</span>
                      )}
                      {!alvo.ativo && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-slate-100 text-slate-600 border border-slate-300">
                          Inativo
                        </span>
                      )}
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      disabled={removendoId === alvo.id}
                      onClick={() => handleRemoverAlvo(alvo)}
                      aria-label={`Remover alvo ${alvo.sigla} nº ${alvo.numero}/${alvo.ano}`}
                    >
                      {removendoId === alvo.id ? (
                        <Loader2 className="animate-spin" aria-hidden="true" />
                      ) : (
                        <Trash2 aria-hidden="true" />
                      )}
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <Form {...form}>
              <form
                noValidate
                onSubmit={(e) =>
                  salvandoAlvo ? e.preventDefault() : form.handleSubmit(onSubmitAlvo)(e)
                }
                className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 space-y-3"
                autoComplete="off"
              >
                <p className="text-xs font-semibold text-slate-600">
                  Adicionar alvo prioritário <span aria-hidden="true">*</span>
                </p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <FormField
                    control={form.control}
                    name="sigla"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Sigla</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="text"
                            required
                            autoCapitalize="characters"
                            autoCorrect="off"
                            spellCheck={false}
                            placeholder="LEI"
                            className="h-9 text-xs uppercase"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="rotulo"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">
                          Rótulo <span className="font-normal">(opcional)</span>
                        </FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="text"
                            placeholder="Lei Ordinária"
                            className="h-9 text-xs"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="numero"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Número</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="text"
                            inputMode="numeric"
                            required
                            autoCorrect="off"
                            spellCheck={false}
                            placeholder="15000"
                            className="h-9 text-xs"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="ano"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Ano</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            type="text"
                            inputMode="numeric"
                            required
                            autoCorrect="off"
                            spellCheck={false}
                            placeholder="2026"
                            className="h-9 text-xs max-w-[9ch]"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 items-end">
                  <FormField
                    control={form.control}
                    name="fonte"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="text-xs">Fonte de consulta</FormLabel>
                        <Select
                          name={field.name}
                          value={field.value}
                          onValueChange={field.onChange}
                        >
                          <FormControl>
                            <SelectTrigger ref={field.ref} className="h-9 text-xs bg-white">
                              <SelectValue placeholder="Selecione a fonte" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {fontes.map((f) => (
                              <SelectItem key={f.id} value={f.nome}>
                                {f.nome}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="submit"
                    aria-disabled={salvandoAlvo}
                    className="bg-[#07132B] hover:bg-[#0A1A38] text-white font-bold text-xs h-9 rounded-xl"
                  >
                    {salvandoAlvo && <Loader2 className="animate-spin" aria-hidden="true" />}
                    <Plus aria-hidden="true" />
                    Adicionar alvo
                  </Button>
                </div>
              </form>
            </Form>
          </section>
        </CardContent>
      )}
    </Card>
  )
}

export default PainelFontesRadar
