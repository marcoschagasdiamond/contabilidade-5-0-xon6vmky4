import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { useDadosEmpresa } from '@/context/DadosEmpresaContext'
import { ItemComposicaoNcmNbs } from '@/types/dadosEmpresa'
import { notificarFonteMestraAtualizada } from '@/lib/fonteMestra'
import { buscarSugestoesNcm } from '@/data/tabelaNcmLc214'
import { CATALOGO_C_CLAS_TRIB } from '@/data/cClassTribCatalogo'
import {
  calcularResumoComposicaoNcm,
  classificarNcmParaCalculadora,
  gerarCsvModeloComposicaoNcm,
  processarCsvComposicaoNcm,
  type ResultadoImportacaoComposicaoNcm,
} from '@/lib/ncmCalculadora'
import { formatarMoeda } from '@/lib/calculadoraUtils'
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react'

type TratamentoNcm =
  | 'geral'
  | 'cesta_basica_zero'
  | 'reducao_60'
  | 'reducao_30'
  | 'monofasico_is'
  | 'insumo_agro'

const OPCOES_TRATAMENTO: Array<{ valor: TratamentoNcm; rotulo: string }> = [
  { valor: 'geral', rotulo: 'Regime geral (alíquota cheia)' },
  { valor: 'cesta_basica_zero', rotulo: 'Cesta básica nacional — alíquota zero' },
  { valor: 'reducao_60', rotulo: 'Redução de 60% da alíquota' },
  { valor: 'reducao_30', rotulo: 'Redução de 30% da alíquota' },
  { valor: 'monofasico_is', rotulo: 'Monofásico / Imposto Seletivo' },
  { valor: 'insumo_agro', rotulo: 'Insumo agropecuário (crédito mantido)' },
]

function rotuloTratamento(t?: TratamentoNcm): string {
  return OPCOES_TRATAMENTO.find((o) => o.valor === t)?.rotulo || 'Automático (derivado do NCM)'
}

function gerarId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `ncm-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function inferirTipoCodigo(codigo: string): 'ncm' | 'nbs' {
  const digitos = codigo.replace(/\D/g, '')
  return digitos.length >= 9 ? 'nbs' : 'ncm'
}

interface FormularioItem {
  id?: string
  codigo: string
  descricao: string
  valorMensal: string
  cClassTrib: string // '' = não informado
  tratamentoManual: string // '' = automático (derivado do NCM)
}

const ITEM_VAZIO: FormularioItem = {
  codigo: '',
  descricao: '',
  valorMensal: '',
  cClassTrib: '',
  tratamentoManual: '',
}

interface SecaoComposicaoNcmNbsProps {
  value: ItemComposicaoNcmNbs[]
  aoAlterar: (lista: ItemComposicaoNcmNbs[]) => void
}

export function SecaoComposicaoNcmNbs({ value, aoAlterar }: SecaoComposicaoNcmNbsProps) {
  const { dadosEmpresa, salvar } = useDadosEmpresa()
  const [dialogAberto, setDialogAberto] = useState(false)
  const [form, setForm] = useState<FormularioItem>(ITEM_VAZIO)
  const [importAberto, setImportAberto] = useState(false)
  const [previewImportacao, setPreviewImportacao] =
    useState<ResultadoImportacaoComposicaoNcm | null>(null)
  const [salvandoAgora, setSalvandoAgora] = useState(false)
  const [flashSalvo, setFlashSalvo] = useState(false)

  const itens = value

  const itensCalculadora = useMemo(
    () =>
      itens.map((it) => {
        const classif = it.tratamentoManual ? null : classificarNcmParaCalculadora(it.codigo || '')
        return {
          descricao: it.descricao,
          ncm: it.codigo,
          valor: it.valorMensal,
          tratamentoTributario: it.tratamentoManual || classif?.tratamento || ('geral' as const),
          origem: 'manual' as const,
        }
      }),
    [itens],
  )

  const resumo = useMemo(
    () =>
      calcularResumoComposicaoNcm(
        itensCalculadora as any,
        (dadosEmpresa.anoBaseTransicao as any) || 2026,
      ),
    [itensCalculadora, dadosEmpresa.anoBaseTransicao],
  )

  const totalFaturamento = resumo.totalFaturamento

  const aplicarLista = (lista: ItemComposicaoNcmNbs[]) => {
    const total = lista.reduce((acc, it) => acc + Math.max(0, it.valorMensal || 0), 0)
    aoAlterar(
      lista.map((it) => ({
        ...it,
        percentualFaturamento:
          total > 0 ? Number(((Math.max(0, it.valorMensal || 0) / total) * 100).toFixed(2)) : 0,
      })),
    )
  }

  const abrirNovo = () => {
    setForm(ITEM_VAZIO)
    setDialogAberto(true)
  }

  const abrirEditar = (item: ItemComposicaoNcmNbs) => {
    setForm({
      id: item.id,
      codigo: item.codigo || '',
      descricao: item.descricao || '',
      valorMensal: item.valorMensal ? String(item.valorMensal) : '',
      cClassTrib: item.cClassTrib || '',
      tratamentoManual: item.tratamentoManual || '',
    })
    setDialogAberto(true)
  }

  const confirmarItem = () => {
    const valor = Math.max(0, Number(form.valorMensal.replace(',', '.')) || 0)
    const codigoLimpo = form.codigo.trim()
    if (!codigoLimpo && !form.descricao.trim()) return

    const tratamentoManual = (form.tratamentoManual || undefined) as
      | ItemComposicaoNcmNbs['tratamentoManual']
      | undefined

    if (form.id) {
      aplicarLista(
        itens.map((it) =>
          it.id === form.id
            ? {
                ...it,
                codigo: codigoLimpo,
                tipoCodigo: codigoLimpo ? inferirTipoCodigo(codigoLimpo) : it.tipoCodigo,
                descricao: form.descricao.trim(),
                cClassTrib: form.cClassTrib || undefined,
                valorMensal: valor,
                tratamentoManual,
                atualizadoEm: new Date().toISOString(),
              }
            : it,
        ),
      )
    } else {
      const classif = codigoLimpo ? classificarNcmParaCalculadora(codigoLimpo) : null
      aplicarLista([
        ...itens,
        {
          id: gerarId(),
          codigo: codigoLimpo,
          tipoCodigo: codigoLimpo ? inferirTipoCodigo(codigoLimpo) : undefined,
          descricao: form.descricao.trim() || `Item NCM ${codigoLimpo}`,
          cClassTrib: form.cClassTrib || undefined,
          valorMensal: valor,
          percentualFaturamento: 0,
          tratamentoManual: tratamentoManual || (codigoLimpo ? undefined : ('geral' as const)),
          origem: 'manual',
          atualizadoEm: new Date().toISOString(),
        },
      ])
      void classif
    }
    setDialogAberto(false)
  }

  const remover = (id: string) => {
    aplicarLista(itens.filter((it) => it.id !== id))
  }

  const salvarComposicao = async () => {
    setSalvandoAgora(true)
    try {
      await salvar({ composicaoNcmNbs: itens })
      // FONTE MESTRA: notifica Calculadora, Recuperador e Diagnóstico na mesma aba
      notificarFonteMestraAtualizada()
      setFlashSalvo(true)
      setTimeout(() => setFlashSalvo(false), 2500)
    } catch (e) {
      console.warn('Erro ao salvar composição NCM/NBS no perfil:', e)
    } finally {
      setSalvandoAgora(false)
    }
  }

  const baixarModelo = () => {
    const blob = new Blob([gerarCsvModeloComposicaoNcm()], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'modelo-composicao-ncm-nbs.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleArquivoSelecionado = async (file: File | undefined) => {
    if (!file) return
    try {
      const texto = await file.text()
      setPreviewImportacao(processarCsvComposicaoNcm(texto, file.name))
    } catch (e) {
      console.warn('Erro ao ler arquivo CSV de composição:', e)
    }
  }

  const confirmarImportacao = () => {
    if (!previewImportacao?.sucesso) return
    const novos: ItemComposicaoNcmNbs[] = previewImportacao.itens
      .filter((i) => i.valido)
      .map((i) => ({
        id: gerarId(),
        codigo: i.ncmFormatado || i.ncm || '',
        tipoCodigo: i.ncm ? inferirTipoCodigo(i.ncm) : undefined,
        descricao: i.descricao,
        valorMensal: Math.max(0, i.valor || 0),
        percentualFaturamento: 0,
        // Importado sem tratamento manual: deriva do NCM na tabela da LC 214;
        // sem NCM, cai no regime geral.
        tratamentoManual: i.ncm ? undefined : ('geral' as const),
        origem: 'importacao' as const,
        atualizadoEm: new Date().toISOString(),
      }))
    aplicarLista([...itens, ...novos])
    setImportAberto(false)
    setPreviewImportacao(null)
  }

  const sugestoes = useMemo(() => {
    const termo = form.codigo.trim()
    if (termo.length < 2) return []
    try {
      return (buscarSugestoesNcm(termo, 8) as any[]) || []
    } catch {
      return []
    }
  }, [form.codigo])

  const temItens = itens.length > 0

  return (
    <Card>
      <CardHeader>
        <CardTitle>Composição de faturamento por NCM/NBS</CardTitle>
        <CardDescription>
          Informe os itens de receita da empresa com código NCM (mercadorias) ou NBS (serviços), a
          classificação cClassTrib e o valor mensal. Esta composição alimenta a Calculadora IBS/CBS,
          o Recuperador de Créditos e o Relatório 360° (fonte mestra).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {temItens ? (
          <>
            <div className="rounded-md border bg-muted/40 p-3 text-sm grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div>
                <p className="text-xs text-muted-foreground">Faturamento na composição</p>
                <p className="font-medium">{formatarMoeda(totalFaturamento)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">
                  Alíquota efetiva ponderada ({dadosEmpresa.anoBaseTransicao || 2026})
                </p>
                <p className="font-medium">{resumo.aliquotaMediaPonderada.toFixed(2)}%</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Itens</p>
                <p className="font-medium">{itens.length}</p>
              </div>
            </div>

            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>NCM/NBS</TableHead>
                    <TableHead>Descrição</TableHead>
                    <TableHead>cClassTrib</TableHead>
                    <TableHead>Tratamento LC 214</TableHead>
                    <TableHead className="text-right">Valor mensal</TableHead>
                    <TableHead className="text-right">% Faturamento</TableHead>
                    <TableHead className="text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {itens.map((it) => {
                    const classif = it.tratamentoManual
                      ? null
                      : classificarNcmParaCalculadora(it.codigo || '')
                    const tratamento = it.tratamentoManual || classif?.tratamento || 'geral'
                    const pct =
                      totalFaturamento > 0
                        ? ((Math.max(0, it.valorMensal || 0) / totalFaturamento) * 100).toFixed(1)
                        : '0,0'
                    return (
                      <TableRow key={it.id}>
                        <TableCell className="font-mono text-xs">{it.codigo || '—'}</TableCell>
                        <TableCell className="max-w-[220px] truncate" title={it.descricao}>
                          {it.descricao || '—'}
                        </TableCell>
                        <TableCell className="font-mono text-xs">{it.cClassTrib || '—'}</TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {rotuloTratamento(tratamento as TratamentoNcm)}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {formatarMoeda(it.valorMensal || 0)}
                        </TableCell>
                        <TableCell className="text-right">{pct}%</TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => abrirEditar(it)}
                              aria-label={`Editar item ${it.descricao || it.codigo}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => remover(it.id)}
                              aria-label={`Remover item ${it.descricao || it.codigo}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" size="sm" onClick={abrirNovo}>
                <Plus className="mr-1 h-4 w-4" /> Adicionar item
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPreviewImportacao(null)
                  setImportAberto(true)
                }}
              >
                <Upload className="mr-1 h-4 w-4" /> Importar CSV
              </Button>
              <Button type="button" size="sm" onClick={salvarComposicao} disabled={salvandoAgora}>
                {salvandoAgora
                  ? 'Salvando…'
                  : flashSalvo
                    ? 'Composição salva ✓'
                    : 'Salvar composição'}
              </Button>
            </div>
          </>
        ) : (
          <div className="rounded-md border border-dashed p-6 text-center space-y-3">
            <p className="text-sm text-muted-foreground">
              Nenhum item na composição ainda. Adicione os principais itens de receita da empresa
              (com NCM/NBS) ou importe uma planilha CSV — a composição alimenta a Calculadora, o
              Recuperador e o Relatório 360° sem redigitar.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button type="button" size="sm" onClick={abrirNovo}>
                <Plus className="mr-1 h-4 w-4" /> Adicionar item
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setPreviewImportacao(null)
                  setImportAberto(true)
                }}
              >
                <Upload className="mr-1 h-4 w-4" /> Importar CSV
              </Button>
            </div>
          </div>
        )}

        {/* Dialog: adicionar/editar item */}
        <Dialog open={dialogAberto} onOpenChange={setDialogAberto}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{form.id ? 'Editar item' : 'Adicionar item'} da composição</DialogTitle>
              <DialogDescription>
                Informe o código NCM/NBS (com sugestões automáticas), a descrição e o valor mensal.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="c50-ncm-codigo">NCM / NBS</Label>
                <Input
                  id="c50-ncm-codigo"
                  value={form.codigo}
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="Ex.: 1006.30.21"
                  onChange={(e) => setForm((f) => ({ ...f, codigo: e.target.value }))}
                />
                {sugestoes.length > 0 && (
                  <div className="rounded-md border bg-background shadow-sm max-h-48 overflow-y-auto">
                    {sugestoes.map((s, idx) => (
                      <button
                        key={`${s.codigo}-${idx}`}
                        type="button"
                        className="w-full text-left px-3 py-2 text-sm hover:bg-muted focus-visible:bg-muted outline-none"
                        onClick={() => {
                          setForm((f) => ({
                            ...f,
                            codigo: String(s.codigo ?? ''),
                            descricao: f.descricao || String(s.descricao ?? ''),
                            tratamentoManual: '',
                          }))
                        }}
                      >
                        <span className="font-mono text-xs">{s.codigo}</span> — {s.descricao}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c50-ncm-descricao">Descrição</Label>
                <Input
                  id="c50-ncm-descricao"
                  value={form.descricao}
                  autoComplete="off"
                  placeholder="Ex.: Arroz parboilizado 5 kg"
                  onChange={(e) => setForm((f) => ({ ...f, descricao: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="c50-ncm-valor">Valor mensal (R$)</Label>
                <Input
                  id="c50-ncm-valor"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.valorMensal}
                  onChange={(e) => setForm((f) => ({ ...f, valorMensal: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>cClassTrib (classificação tributária)</Label>
                <Select
                  value={form.cClassTrib || 'none'}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, cClassTrib: v === 'none' ? '' : v }))
                  }
                >
                  <SelectTrigger aria-label="Selecionar cClassTrib">
                    <SelectValue placeholder="Selecione a cClassTrib" />
                  </SelectTrigger>
                  <SelectContent className="max-h-64">
                    <SelectItem value="none">— Não informado —</SelectItem>
                    {CATALOGO_C_CLAS_TRIB.map((e) => (
                      <SelectItem key={e.codigo} value={e.codigo}>
                        {e.codigo} — {e.descricao}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Tratamento na LC 214</Label>
                <Select
                  value={form.tratamentoManual || 'auto'}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, tratamentoManual: v === 'auto' ? '' : v }))
                  }
                >
                  <SelectTrigger aria-label="Selecionar tratamento da LC 214">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Automático (derivado do NCM)</SelectItem>
                    {OPCOES_TRATAMENTO.map((o) => (
                      <SelectItem key={o.valor} value={o.valor}>
                        {o.rotulo}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogAberto(false)}>
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarItem}
                disabled={!form.codigo.trim() && !form.descricao.trim()}
              >
                {form.id ? 'Salvar alterações' : 'Adicionar item'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog: importação CSV */}
        <Dialog open={importAberto} onOpenChange={setImportAberto}>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Importar composição por CSV</DialogTitle>
              <DialogDescription>
                Baixe o modelo, preencha os itens e importe. A classificação de tratamento (cesta
                básica, reduções, monofásico, agro) é sugerida automaticamente pelo NCM.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={baixarModelo}>
                  <Download className="mr-1 h-4 w-4" /> Baixar modelo CSV
                </Button>
                <Label
                  htmlFor="c50-import-csv-ncm"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
                >
                  <Upload className="h-4 w-4" /> Selecionar arquivo CSV
                  <input
                    id="c50-import-csv-ncm"
                    type="file"
                    accept=".csv,text/csv"
                    className="sr-only"
                    onChange={(e) => handleArquivoSelecionado(e.target.files?.[0])}
                  />
                </Label>
              </div>
              {previewImportacao && (
                <div className="rounded-md border p-3 text-sm space-y-2">
                  <p>
                    {previewImportacao.totalLidas} linha(s) lida(s) ·{' '}
                    {previewImportacao.totalValidas} válida(s) · {previewImportacao.totalComNcm} com
                    NCM · {previewImportacao.totalSugeridasNcm} classificadas automaticamente
                  </p>
                  <p className="text-muted-foreground">
                    Valor total detectado: {formatarMoeda(previewImportacao.valorTotalDetectado)}
                  </p>
                  <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-0.5 max-h-40 overflow-y-auto">
                    {previewImportacao.itens.slice(0, 12).map((i, idx) => (
                      <li key={idx}>
                        {i.descricao} — {i.descricaoTratamento} — {formatarMoeda(i.valor)}
                        {i.avisos.length > 0 ? ` (${i.avisos[0]})` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setImportAberto(false)
                  setPreviewImportacao(null)
                }}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={confirmarImportacao}
                disabled={
                  !previewImportacao?.sucesso || !previewImportacao?.itens.some((i) => i.valido)
                }
              >
                Importar itens válidos
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}

export default SecaoComposicaoNcmNbs
