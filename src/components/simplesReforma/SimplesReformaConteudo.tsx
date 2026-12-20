/**
 * Conteúdo compartilhado do módulo "Simples na Reforma 2027" — calculadora DAS
 * + Simulador Simples × Regular + prazos (LC 214/2025, art. 36; Res. CGSN
 * 196/2026). Tabelas dos anexos vêm do BANCO (migração 0116) — nada embutido.
 *
 * DOIS USOS, zero duplicação de motor ou UI:
 *  - Página /simples-reforma (usarPrefill=true): lê o rascunho do localStorage
 *    na montagem (chegadas externas via atalho do Módulo 1).
 *  - Módulo embutido na Calculadora IBS/CBS (valoresVivos, usarPrefill=false):
 *    recebe faturamento/folha/segmento/regime DIRETO do estado da Calculadora,
 *    com propagação em tempo real (sem rascunho). Edições manuais do usuário
 *    em um campo desativam a sincronização daquele campo.
 */

import { useEffect, useMemo, useState } from 'react'
import {
  Calculator,
  ChevronDown,
  Loader2,
  AlertTriangle,
  ShieldCheck,
  Landmark,
  BadgePercent,
  PiggyBank,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  calcularSimplesReforma,
  type LinhaMemoria,
  type MarcaVerificacao,
  type ResultadoSimplesReforma,
  type TabelaAnexo,
  type TabelaFaixa,
} from '@/lib/simplesReforma'
import { carregarTabelasSimplesReforma } from '@/services/simplesReforma'
import SimuladorSimplesRegular from '@/components/simplesReforma/SimuladorSimplesRegular'
import PrazosOpcaoSimples from '@/components/simplesReforma/PrazosOpcaoSimples'
import { lerPrefillSimplesReforma, segmentoDoTipoAtividade } from '@/lib/simplesReformaPrefill'
import type { CustoAdicionalRegular } from '@/lib/simplesReformaSimulador'

const BRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const PCT = (v: number) =>
  `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

const SEGMENTOS: Array<{ valor: string; rotulo: string; anexo: string }> = [
  { valor: 'comercio', rotulo: 'Comércio (loja, e-commerce, revenda)', anexo: 'I' },
  { valor: 'industria', rotulo: 'Indústria (fabricação, transformação)', anexo: 'II' },
  {
    valor: 'servicos-fator-r',
    rotulo: 'Serviços em geral (definido pelo Fator R)',
    anexo: 'FATOR_R',
  },
  {
    valor: 'construcao-limpeza-vigilancia',
    rotulo: 'Construção civil, limpeza e vigilância',
    anexo: 'IV',
  },
  { valor: 'mei', rotulo: 'MEI — Microempreendedor Individual', anexo: 'MEI' },
]

/** Valores vivos da sessão da Calculadora IBS/CBS (módulo embutido). */
export interface ValoresVivosSimplesReforma {
  /** Receita bruta dos últimos 12 meses (RBT12), em R$. */
  faturamento12m?: number
  /** Folha de pagamento dos últimos 12 meses, em R$. */
  folha12m?: number
  /** Regime atual da empresa na sessão da Calculadora. */
  regime?: string
  /** Tipo de atividade da sessão (para sugerir o segmento/anexo). */
  tipoAtividade?: string
}

export interface SimplesReformaConteudoProps {
  /** Módulo embutido: valores vivos da Calculadora (propagação em tempo real). */
  valoresVivos?: ValoresVivosSimplesReforma
  /** Página standalone: aplica o prefill de localStorage (padrão true). */
  usarPrefill?: boolean
}

function BadgeMarca({ marca }: { marca: MarcaVerificacao }) {
  if (marca === 'CONFIRMADO') {
    return (
      <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-100">
        CONFIRMADO
      </Badge>
    )
  }
  return (
    <Badge className="bg-amber-100 text-amber-800 border border-amber-300 hover:bg-amber-100">
      VALIDAR
    </Badge>
  )
}

/** Linha expansível da memória: cada passo com fonte legal e marca. */
function LinhaMemoriaExpansivel({ linha }: { linha: LinhaMemoria }) {
  const [aberto, setAberto] = useState(false)
  return (
    <li className="border border-slate-200 rounded-xl bg-white">
      <button
        type="button"
        onClick={() => setAberto((a) => !a)}
        aria-expanded={aberto}
        className="w-full flex items-start justify-between gap-3 p-3.5 text-left rounded-xl hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1A365D] transition-colors"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-[#07132B]">{linha.etapa}</span>
            <BadgeMarca marca={linha.marca} />
          </div>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{linha.descricao}</p>
        </div>
        <div
          className={`flex items-center gap-2 ${
            linha.valor?.includes(' · ') ? 'min-w-0' : 'shrink-0'
          }`}
        >
          {linha.valor && <ValorLinhaMemoria valor={linha.valor} />}
          <ChevronDown
            className={`w-4 h-4 text-slate-400 motion-safe:transition-transform ${aberto ? 'rotate-180' : ''}`}
            aria-hidden="true"
          />
        </div>
      </button>
      {aberto && (
        <div className="px-3.5 pb-3.5 space-y-2 border-t border-slate-100 pt-2.5">
          {linha.formula && (
            <p className="text-xs font-mono text-[#1A365D] bg-slate-50 border border-slate-200 rounded-lg p-2 break-words">
              {linha.formula}
            </p>
          )}
          {linha.observacao && (
            <p className="text-xs text-amber-700 leading-relaxed">{linha.observacao}</p>
          )}
          <p className="text-[11px] text-slate-500 font-semibold">
            Fonte legal: {linha.fonteLegal}
          </p>
        </div>
      )}
    </li>
  )
}

/**
 * Valor de uma linha da memória. Lista de partilha (etapa 7, trechos unidos
 * por " · ") renderiza como chips que quebram linha dentro da célula — um
 * span com nowrap nessa string longa estourava o card. Valores simples
 * continuam numa linha só, como antes.
 */
function ValorLinhaMemoria({ valor }: { valor: string }) {
  if (!valor.includes(' · ')) {
    return (
      <span className="text-sm font-mono font-bold text-[#1A365D] whitespace-nowrap">{valor}</span>
    )
  }
  const pedacos = valor.split(' · ')
  return (
    <span className="flex flex-wrap justify-end gap-1 min-w-0">
      {pedacos.map((pedaco, i) => (
        <span
          key={i}
          className="text-[11px] font-mono font-bold text-[#1A365D] bg-slate-100 border border-slate-200 rounded-md px-1.5 py-0.5 whitespace-nowrap"
        >
          {pedaco}
        </span>
      ))}
    </span>
  )
}

function ParteTributoLinha({
  sigla,
  tributo,
  percentual,
  valor,
}: {
  sigla: string
  tributo: string
  percentual: number
  valor: number
}) {
  const eReforma = sigla === 'CBS' || sigla === 'IBS'
  return (
    <div
      className={`flex items-center justify-between gap-3 p-3 rounded-xl border ${
        eReforma ? 'border-[#D4AF37]/60 bg-[#D4AF37]/5' : 'border-slate-200 bg-white'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-[#07132B]">{sigla}</span>
          {eReforma && (
            <Badge className="bg-[#07132B] text-[#D4AF37] hover:bg-[#07132B]">Reforma</Badge>
          )}
        </div>
        <p className="text-[11px] text-slate-500 mt-0.5">{tributo}</p>
      </div>
      <div className="text-right shrink-0">
        <p className="text-sm font-bold text-[#07132B]">{BRL(valor)}</p>
        <p className="text-[11px] text-slate-500 font-mono">{PCT(percentual)} do DAS</p>
      </div>
    </div>
  )
}

export default function SimplesReformaConteudo({
  valoresVivos,
  usarPrefill = true,
}: SimplesReformaConteudoProps) {
  const [anexos, setAnexos] = useState<TabelaAnexo[]>([])
  const [faixas, setFaixas] = useState<TabelaFaixa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarregamento, setErroCarregamento] = useState<string | null>(null)

  // Pré-preenchimento da página standalone (atalho da Calculadora via
  // localStorage). No módulo embutido, os valores vivos substituem o rascunho.
  const prefill = useMemo(() => (usarPrefill ? lerPrefillSimplesReforma() : null), [usarPrefill])
  const vivoFat12 = valoresVivos ? Math.max(0, valoresVivos.faturamento12m ?? 0) : 0
  const fatInicial = valoresVivos ? vivoFat12 : Math.max(0, prefill?.faturamento12m ?? 0)

  const [segmento, setSegmento] = useState(() => {
    const seg = segmentoDoTipoAtividade(
      valoresVivos ? valoresVivos.tipoAtividade : prefill?.tipoAtividade,
    )
    return seg ?? 'comercio'
  })
  const [anexoManual, setAnexoManual] = useState<string | null>(null)
  const [rbt12, setRbt12] = useState(() =>
    fatInicial > 0 ? String(Math.round(fatInicial)) : '300000',
  )
  const [receitaMes, setReceitaMes] = useState(() =>
    fatInicial > 0 ? String(Math.round(fatInicial / 12)) : '25000',
  )
  const [folha12, setFolha12] = useState(() => {
    const folha = valoresVivos
      ? Math.max(0, valoresVivos.folha12m ?? 0)
      : Math.max(0, prefill?.folha12m ?? 0)
    return fatInicial > 0 ? String(Math.round(folha)) : '90000'
  })

  // PROPAGAÇÃO EM TEMPO REAL (só no módulo embutido): quando o Módulo 1 da
  // Calculadora muda faturamento/folha/ramo, os campos acompanham — exceto os
  // que o usuário editou manualmente aqui dentro. Sem localStorage/rascunho.
  const [editados, setEditados] = useState({
    rbt12: false,
    receitaMes: false,
    folha12: false,
    segmento: false,
  })
  useEffect(() => {
    if (!valoresVivos) return
    const fat12 = Math.max(0, valoresVivos.faturamento12m ?? 0)
    if (fat12 > 0) {
      if (!editados.rbt12) setRbt12(String(Math.round(fat12)))
      if (!editados.receitaMes) setReceitaMes(String(Math.round(fat12 / 12)))
    }
    if (!editados.folha12) {
      setFolha12(String(Math.round(Math.max(0, valoresVivos.folha12m ?? 0))))
    }
    if (!editados.segmento) {
      const seg = segmentoDoTipoAtividade(valoresVivos.tipoAtividade)
      if (seg) setSegmento(seg)
    }
  }, [valoresVivos?.faturamento12m, valoresVivos?.folha12m, valoresVivos?.tipoAtividade, editados])

  const marcarEditado = (campo: keyof typeof editados) =>
    setEditados((prev) => (prev[campo] ? prev : { ...prev, [campo]: true }))

  // Regime da sessão (simulador Simples × Regular): 'Lucro Presumido' → compara
  // com Lucro Presumido; qualquer outro → Lucro Real.
  const regimeRegular: CustoAdicionalRegular = useMemo(() => {
    const regimeRaw = valoresVivos ? (valoresVivos.regime ?? '') : (prefill?.regime ?? '')
    return regimeRaw === 'Lucro Real' ? 'lucro_real' : 'lucro_presumido'
  }, [valoresVivos?.regime, prefill])

  useEffect(() => {
    let cancelado = false
    carregarTabelasSimplesReforma()
      .then((t) => {
        if (cancelado) return
        setAnexos(t.anexos)
        setFaixas(t.faixas)
        setErroCarregamento(t.anexos.length === 0 ? 'tabelas' : null)
      })
      .catch(() => {
        if (!cancelado) setErroCarregamento('tabelas')
      })
      .finally(() => {
        if (!cancelado) setCarregando(false)
      })
    return () => {
      cancelado = true
    }
  }, [])

  const anexoSeguro: TabelaAnexo | undefined = useMemo(() => {
    const seg = SEGMENTOS.find((s) => s.valor === segmento)
    if (!seg) return anexos[0]
    const chave = anexoManual ?? seg.anexo
    if (chave === 'FATOR_R') {
      const rbt = Number(String(rbt12).replace(/\./g, '').replace(',', '.')) || 0
      const folha = Number(String(folha12).replace(/\./g, '').replace(',', '.')) || 0
      const sugerido = rbt > 0 && folha / rbt >= 0.28 ? 'III' : 'V'
      return anexos.find((a) => a.anexo === sugerido) ?? anexos.find((a) => a.anexo === 'III')
    }
    return anexos.find((a) => a.anexo === chave) ?? anexos[0]
  }, [anexos, segmento, anexoManual, rbt12, folha12])

  const usaFatorR = Boolean(anexoSeguro?.fator_r)

  const resultado: ResultadoSimplesReforma | null = useMemo(() => {
    if (!anexoSeguro) return null
    const rbt = Number(String(rbt12).replace(/\./g, '').replace(',', '.')) || 0
    const mes = Number(String(receitaMes).replace(/\./g, '').replace(',', '.')) || 0
    const folha = Number(String(folha12).replace(/\./g, '').replace(',', '.')) || 0
    return calcularSimplesReforma(
      { anexo: anexoSeguro.anexo, rbt12: rbt, receitaMes: mes, folha12: folha },
      anexoSeguro,
      faixas.filter((f) => f.anexo === anexoSeguro.anexo),
    )
  }, [anexoSeguro, faixas, rbt12, receitaMes, folha12])

  const linhasFaixa = useMemo(() => {
    if (!resultado?.faixa) return []
    return faixas
      .filter((f) => f.anexo === resultado.anexo)
      .sort((a, b) => (a.rbt12_inicial ?? 0) - (b.rbt12_inicial ?? 0))
  }, [faixas, resultado])

  // Entradas iniciais do simulador: valores vivos no módulo embutido, rascunho
  // na página standalone. A key força o remount quando os valores vivos mudam
  // (mesma propagação em tempo real da calculadora DAS acima).
  const receitaAnualInicial =
    valoresVivos && vivoFat12 > 0
      ? String(Math.round(vivoFat12))
      : !valoresVivos && fatInicial > 0
        ? String(Math.round(fatInicial))
        : undefined
  const folha12Inicial =
    valoresVivos || fatInicial > 0
      ? String(
          Math.round(
            valoresVivos
              ? Math.max(0, valoresVivos.folha12m ?? 0)
              : Math.max(0, prefill?.folha12m ?? 0),
          ),
        )
      : undefined
  const chaveSimulador = valoresVivos
    ? `${receitaAnualInicial ?? ''}-${folha12Inicial ?? ''}-${regimeRegular}`
    : undefined

  return (
    <>
      {erroCarregamento && (
        <Card className="mb-6 border-amber-300 bg-amber-50">
          <CardContent className="p-4 flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-amber-800">
              Não foi possível carregar as tabelas dos anexos (sessão expirada?). Faça login
              novamente — as tabelas são lidas do banco para poderem ser atualizadas sem nova versão
              do app.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* FORMULÁRIO */}
        <Card className="lg:col-span-2 h-fit lg:sticky lg:top-24">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-bold text-[#07132B] flex items-center gap-2">
              <Calculator className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
              Dados para o cálculo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="segmento">Segmento da empresa</Label>
              <Select
                value={segmento}
                onValueChange={(v) => {
                  setSegmento(v)
                  setAnexoManual(null)
                  marcarEditado('segmento')
                }}
              >
                <SelectTrigger id="segmento">
                  <SelectValue placeholder="Escolha o segmento" />
                </SelectTrigger>
                <SelectContent>
                  {SEGMENTOS.map((s) => (
                    <SelectItem key={s.valor} value={s.valor}>
                      {s.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="anexo">Anexo (ajuste se souber o exato)</Label>
              <Select
                value={anexoSeguro?.anexo ?? ''}
                onValueChange={(v) => setAnexoManual(v)}
                disabled={carregando || anexos.length === 0}
              >
                <SelectTrigger id="anexo">
                  <SelectValue placeholder={carregando ? 'Carregando…' : 'Anexo'} />
                </SelectTrigger>
                <SelectContent>
                  {anexos.map((a) => (
                    <SelectItem key={a.id} value={a.anexo}>
                      {a.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {anexoSeguro?.descricao && (
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  {anexoSeguro.descricao}
                </p>
              )}
            </div>

            {usaFatorR && (
              <div className="space-y-1.5">
                <Label htmlFor="folha12">Folha de pagamento (últimos 12 meses)</Label>
                <Input
                  id="folha12"
                  inputMode="decimal"
                  value={folha12}
                  onChange={(e) => {
                    setFolha12(e.target.value)
                    marcarEditado('folha12')
                  }}
                  placeholder="Ex.: 90000"
                />
                <p className="text-[11px] text-slate-500">
                  Define o anexo: folha ÷ RBT12 ≥ 28% → Anexo III; menor → Anexo V (art. 18, § 5º-B,
                  LC 123/2006).
                </p>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="rbt12">RBT12 — receita bruta últimos 12 meses (R$)</Label>
              <Input
                id="rbt12"
                inputMode="decimal"
                value={rbt12}
                onChange={(e) => {
                  setRbt12(e.target.value)
                  marcarEditado('rbt12')
                }}
                placeholder="Ex.: 300000"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="receitaMes">Receita bruta do mês (R$)</Label>
              <Input
                id="receitaMes"
                inputMode="decimal"
                value={receitaMes}
                onChange={(e) => {
                  setReceitaMes(e.target.value)
                  marcarEditado('receitaMes')
                }}
                placeholder="Ex.: 25000"
              />
            </div>

            <p className="text-[11px] text-slate-500 leading-relaxed border-t border-slate-100 pt-3">
              Vigência das tabelas: 2027–2028 (Res. CGSN 196/2026). A partir de 2029 o ISS sai
              inteiro do Simples e a janela de opção é setembro–março (com cancelamento até março do
              ano seguinte).
            </p>
          </CardContent>
        </Card>

        {/* RESULTADO + MEMÓRIA */}
        <div className="lg:col-span-3 space-y-6">
          {carregando ? (
            <Card>
              <CardContent className="p-8 flex items-center justify-center gap-2 text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />
                Carregando tabelas dos anexos…
              </CardContent>
            </Card>
          ) : !resultado ? (
            <Card>
              <CardContent className="p-8 text-center text-sm text-slate-500">
                Escolha um anexo para calcular.
              </CardContent>
            </Card>
          ) : !resultado.ok ? (
            <Card className="border-rose-300 bg-rose-50">
              <CardContent className="p-4 flex items-start gap-3">
                <AlertTriangle
                  className="w-5 h-5 text-rose-600 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <p className="text-sm text-rose-800">{resultado.erro}</p>
              </CardContent>
            </Card>
          ) : (
            <>
              {/* RESULTADO */}
              <Card className="border-2 border-[#D4AF37]/50">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-bold text-[#07132B] flex items-center gap-2">
                    <PiggyBank className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                    Resultado — {resultado.rotuloAnexo}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase">Faixa</p>
                      <p className="text-lg font-black text-[#07132B]">
                        {resultado.dasFixo !== undefined ? '—' : `${resultado.numeroFaixa}ª`}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase">
                        Alíq. efetiva
                      </p>
                      <p className="text-lg font-black text-[#07132B]">
                        {resultado.dasFixo !== undefined
                          ? '—'
                          : PCT(resultado.aliquotaEfetiva ?? 0)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#07132B] border border-[#D4AF37]/40">
                      <p className="text-[11px] font-semibold text-slate-300 uppercase">
                        DAS do mês
                      </p>
                      <p className="text-lg font-black text-[#D4AF37]">
                        {BRL(resultado.valorDas ?? 0)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                      <p className="text-[11px] font-semibold text-slate-500 uppercase">Fator R</p>
                      <p className="text-lg font-black text-[#07132B]">
                        {resultado.fatorR !== undefined ? PCT(resultado.fatorR) : '—'}
                      </p>
                    </div>
                  </div>

                  {resultado.anexoSugerido && resultado.anexoSugerido !== resultado.anexo && (
                    <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-300">
                      <AlertTriangle
                        className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <p className="text-xs text-amber-800">
                        Pelo Fator R informado (folha ÷ RBT12), o anexo do grupo serviços seria o{' '}
                        <strong>{resultado.anexoSugerido}</strong> — você está calculando pelo
                        {resultado.anexo === 'III' ? ' III' : ' V'}. Ajuste no seletor acima se for
                        o caso.
                      </p>
                    </div>
                  )}

                  {/* Partilha por tributo */}
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2 flex items-center gap-1.5">
                      <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                      Partilha do DAS por tributo (2027–2028)
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {resultado.partes.map((p) => (
                        <ParteTributoLinha
                          key={p.sigla}
                          sigla={p.sigla}
                          tributo={p.tributo}
                          percentual={p.percentual}
                          valor={p.valor}
                        />
                      ))}
                    </div>
                    {resultado.tetoIssAplicado && (
                      <div className="mt-2 flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-300">
                        <ShieldCheck
                          className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <p className="text-xs text-emerald-800">
                          5ª faixa do {resultado.rotuloAnexo}: ISS limitado a 5% (teto aplicado —
                          art. 18, § 6º-I, LC 123/2006).
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Tabela de faixas do anexo */}
                  {linhasFaixa.length > 0 && (
                    <details className="rounded-xl border border-slate-200 bg-white p-3">
                      <summary className="text-xs font-bold text-[#07132B] cursor-pointer flex items-center gap-1.5">
                        <BadgePercent className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                        Ver tabela completa do anexo ({linhasFaixa.length} faixas)
                      </summary>
                      <div className="overflow-x-auto mt-3">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="text-left text-slate-500 border-b">
                              <th scope="col" className="py-1.5 pr-2 font-semibold">
                                Faixa
                              </th>
                              <th scope="col" className="py-1.5 pr-2 font-semibold">
                                RBT12 até
                              </th>
                              <th scope="col" className="py-1.5 pr-2 font-semibold">
                                Alíq. nominal
                              </th>
                              <th scope="col" className="py-1.5 pr-2 font-semibold">
                                Deduzir
                              </th>
                              <th scope="col" className="py-1.5 pr-2 font-semibold">
                                CBS
                              </th>
                              <th scope="col" className="py-1.5 font-semibold">
                                IBS
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {linhasFaixa.map((f, i) => (
                              <tr
                                key={f.id}
                                className={`border-b border-slate-100 last:border-none ${
                                  resultado.faixa?.id === f.id
                                    ? 'bg-[#D4AF37]/10 font-semibold'
                                    : ''
                                }`}
                              >
                                <td className="py-1.5 pr-2">{f.faixa ?? i + 1}ª</td>
                                <td className="py-1.5 pr-2">{BRL(f.rbt12_final ?? 0)}</td>
                                <td className="py-1.5 pr-2">{PCT(f.aliquota_nominal)}</td>
                                <td className="py-1.5 pr-2">{BRL(f.parcela_a_deduzir ?? 0)}</td>
                                <td className="py-1.5 pr-2">{PCT(f.pct_cbs ?? 0)}</td>
                                <td className="py-1.5">{PCT(f.pct_ibs ?? 0)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  )}
                </CardContent>
              </Card>

              {/* MEMÓRIA DE CÁLCULO */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-bold text-[#07132B] flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
                    Memória de cálculo — passo a passo
                  </CardTitle>
                  <p className="text-xs text-slate-500">
                    Cada passo foi gravado durante o cálculo (não recalculado para exibição). Toque
                    na linha para ver fórmula e fonte legal.
                  </p>
                </CardHeader>
                <CardContent>
                  <ol className="space-y-2" aria-label="Memória de cálculo">
                    {resultado.memoria.map((linha) => (
                      <LinhaMemoriaExpansivel key={linha.ordem} linha={linha} />
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </>
          )}
        </div>
      </div>

      {/* Simulador Simples × Regime Regular + prazos (não altera a calculadora acima) */}
      <div className="mt-10 space-y-6">
        <div className="flex items-center gap-3">
          <span className="h-px flex-1 bg-[#D4AF37]/40" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#07132B] bg-[#D4AF37]/20 px-3 py-1 rounded-md border border-[#D4AF37]/30">
            Simulador e prazos
          </span>
          <span className="h-px flex-1 bg-[#D4AF37]/40" aria-hidden="true" />
        </div>
        <SimuladorSimplesRegular
          key={chaveSimulador}
          anexos={anexos}
          faixas={faixas}
          receitaAnualInicial={receitaAnualInicial}
          folha12Inicial={folha12Inicial}
          regimeRegularInicial={regimeRegular}
        />
        <PrazosOpcaoSimples />
      </div>
    </>
  )
}
