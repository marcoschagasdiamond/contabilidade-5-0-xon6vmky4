/**
 * Simulador "Simples × Regular" — decisão isolada do art. 22-A (Caminho A ×
 * Caminho B), modelo da planilha "Simples Nacional na Reforma Tributária 2027",
 * aba "Simples × Regime Regular". FATIA 3: consome o motor NOVO
 * (calcularCaminhosArt22a, em simplesReformaSimulador.ts).
 *
 *  - Caminho A: DAS cheio com CBS/IBS por dentro (partilha da faixa); cliente
 *    B2B credita apenas a fatia de CBS+IBS efetivamente cobrada no DAS
 *    (LC 214/2025, art. 47, § 9º, I; Res. CGSN 140/2018, art. 58, §§ 4º e 7º).
 *  - Caminho B: option pelo regime regular de CBS/IBS (art. 22-A) — DAS
 *    reduzido + CBS/IBS por fora à alíquota de referência (padrão 10,5%) MENOS
 *    os créditos das compras; cliente B2B recebe o crédito integral da nota.
 *
 * Entradas novas pedidas pelo usuário: % de vendas B2B editável (padrão 40),
 * compras do mês com direito a crédito (R$) e alíquota CBS+IBS das compras
 * (padrão 10,5%). Resultados em R$ e % do faturamento, crédito extra ao
 * cliente no Caminho B e diferença B−A destacada. Cada caminho tem memória de
 * cálculo própria expansível com fonte legal e badge CONFIRMADO/SECUNDÁRIO/
 * VALIDAR.
 *
 * Recebe as tabelas DO BANCO por props (o pai já as carrega via migração 0116)
 * — este componente não refaz o fetch. MEI: o motor bloqueia o comparativo.
 */

import { useMemo, useState } from 'react'
import {
  Calculator,
  ChevronDown,
  GitCompareArrows,
  AlertTriangle,
  Percent,
  Scale,
  TrendingDown,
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
  ALIQUOTA_REFERENCIA_B,
  AVISO_APOIO_DECISAO,
  PCT_B2B_PADRAO,
  calcularCaminhosArt22a,
  type CaminhoResultado,
  type EntradaCaminhos,
  type LinhaMemoriaSimulador,
  type MarcaSimulador,
  type ResultadoCaminhos,
} from '@/lib/simplesReformaSimulador'
import type { TabelaAnexo, TabelaFaixa } from '@/lib/simplesReforma'

const BRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
const PCT = (v: number) =>
  `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`

const SEGMENTOS_SIMULADOR: Array<{ valor: string; rotulo: string; anexo: string }> = [
  { valor: 'comercio', rotulo: 'Comércio (Anexo I)', anexo: 'I' },
  { valor: 'industria', rotulo: 'Indústria (Anexo II)', anexo: 'II' },
  { valor: 'servicos-fator-r', rotulo: 'Serviços em geral (Fator R)', anexo: 'FATOR_R' },
  { valor: 'construcao', rotulo: 'Construção civil, limpeza e vigilância (Anexo IV)', anexo: 'IV' },
]

/** Badge de confiança no padrão Radar/Legislação (3 marcas). */
function BadgeMarcaSimulador({ marca }: { marca: MarcaSimulador }) {
  if (marca === 'CONFIRMADO') {
    return (
      <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-100">
        CONFIRMADO
      </Badge>
    )
  }
  if (marca === 'SECUNDÁRIO') {
    return (
      <Badge className="bg-sky-100 text-sky-800 border border-sky-300 hover:bg-sky-100">
        SECUNDÁRIO
      </Badge>
    )
  }
  return (
    <Badge className="bg-amber-100 text-amber-800 border border-amber-300 hover:bg-amber-100">
      VALIDAR
    </Badge>
  )
}

/** Linha expansível da memória do simulador (mesmo padrão visual da parte 1). */
function LinhaMemoriaSimuladorExpansivel({ linha }: { linha: LinhaMemoriaSimulador }) {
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
            <BadgeMarcaSimulador marca={linha.marca} />
          </div>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{linha.descricao}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {linha.valor && (
            <span className="text-sm font-mono font-bold text-[#1A365D] whitespace-nowrap">
              {linha.valor}
            </span>
          )}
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

/** Painel de um caminho do comparativo, com botão de memória expansível. */
function PainelCaminho({
  titulo,
  subtitulo,
  caminho,
  corDestaque,
  rotuloCreditoExtra,
}: {
  titulo: string
  subtitulo: string
  caminho: CaminhoResultado
  corDestaque: 'ouro' | 'azul'
  rotuloCreditoExtra: string
}) {
  const [memoriaAberta, setMemoriaAberta] = useState(false)
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
      <div>
        <p className="text-sm font-bold text-[#07132B]">{titulo}</p>
        <p className="text-[11px] text-slate-500">{subtitulo}</p>
      </div>
      <div
        className={`p-3 rounded-xl border ${
          corDestaque === 'ouro'
            ? 'bg-[#07132B] border-[#D4AF37]/40'
            : 'bg-slate-50 border-slate-300'
        }`}
      >
        <p
          className={`text-[11px] font-semibold uppercase ${
            corDestaque === 'ouro' ? 'text-slate-300' : 'text-slate-500'
          }`}
        >
          Custo mensal (estimativa)
        </p>
        <p
          className={`text-xl font-black ${corDestaque === 'ouro' ? 'text-[#D4AF37]' : 'text-[#07132B]'}`}
        >
          {BRL(caminho.custoMensal)}
        </p>
        <p
          className={`text-[11px] font-mono ${corDestaque === 'ouro' ? 'text-slate-300' : 'text-slate-500'}`}
        >
          {PCT(caminho.custoPctReceita)} do faturamento do mês
        </p>
      </div>
      <div className="p-3 rounded-xl bg-sky-50 border border-sky-200">
        <p className="text-[11px] font-semibold text-slate-500 uppercase">{rotuloCreditoExtra}</p>
        <p className="text-lg font-black text-sky-900">{BRL(caminho.creditoExtraClienteB2b)}</p>
      </div>
      <p className="text-[11px] text-slate-500 font-mono break-words">{caminho.formula}</p>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => setMemoriaAberta((a) => !a)}
        aria-expanded={memoriaAberta}
      >
        <Calculator className="w-3.5 h-3.5" aria-hidden="true" />
        {memoriaAberta ? 'Ocultar memória de cálculo' : 'Ver memória de cálculo'}
        <ChevronDown
          className={`w-3.5 h-3.5 motion-safe:transition-transform ${memoriaAberta ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </Button>
      {memoriaAberta && (
        <ol className="space-y-2" aria-label={`Memória de cálculo — ${titulo}`}>
          {caminho.memoria.map((linha) => (
            <LinhaMemoriaSimuladorExpansivel key={linha.ordem} linha={linha} />
          ))}
        </ol>
      )}
    </div>
  )
}

export interface SimuladorSimplesRegularProps {
  anexos: TabelaAnexo[]
  faixas: TabelaFaixa[]
  /** Pré-preenchimento (Calculadora IBS/CBS ou /simples-reforma): receita do MÊS. */
  receitaMesInicial?: string
  /** Pré-preenchimento: folha de pagamento dos últimos 12 meses. */
  folha12Inicial?: string
}

export default function SimuladorSimplesRegular({
  anexos,
  faixas,
  receitaMesInicial,
  folha12Inicial,
}: SimuladorSimplesRegularProps) {
  const [receitaMes, setReceitaMes] = useState(receitaMesInicial ?? '50000')
  const [segmento, setSegmento] = useState('comercio')
  const [anexoManual, setAnexoManual] = useState<string | null>(null)
  const [folha12, setFolha12] = useState(folha12Inicial ?? '120000')
  const [pctB2b, setPctB2b] = useState(String(PCT_B2B_PADRAO))
  const [comprasComCredito, setComprasComCredito] = useState('20000')
  const [aliquotaComprasPct, setAliquotaComprasPct] = useState(String(ALIQUOTA_REFERENCIA_B))

  const numero = (s: string) => Number(String(s).replace(/\./g, '').replace(',', '.')) || 0

  const anexoSeguro: TabelaAnexo | undefined = useMemo(() => {
    const seg = SEGMENTOS_SIMULADOR.find((s) => s.valor === segmento)
    const chave = anexoManual ?? seg?.anexo ?? ''
    if (chave === 'FATOR_R') {
      // Fator R = folha 12m ÷ RBT12; a base aqui é a receita do mês × 12.
      const rbt12 = numero(receitaMes) * 12
      const sugerido = rbt12 > 0 && numero(folha12) / rbt12 >= 0.28 ? 'III' : 'V'
      return anexos.find((a) => a.anexo === sugerido) ?? anexos.find((a) => a.anexo === 'III')
    }
    return anexos.find((a) => a.anexo === chave) ?? anexos[0]
  }, [anexos, segmento, anexoManual, receitaMes, folha12])

  const usaFatorR = Boolean(anexoSeguro?.fator_r)

  const resultado: ResultadoCaminhos | null = useMemo(() => {
    if (anexos.length === 0) return null
    return calcularCaminhosArt22a({
      anexo: anexoSeguro,
      faixas: faixas.filter((f) => f.anexo === anexoSeguro?.anexo),
      receitaMes: numero(receitaMes),
      pctB2b: numero(pctB2b),
      comprasComCredito: numero(comprasComCredito),
      aliquotaComprasPct: numero(aliquotaComprasPct),
    } satisfies EntradaCaminhos)
  }, [anexos, faixas, anexoSeguro, receitaMes, pctB2b, comprasComCredito, aliquotaComprasPct])

  return (
    <section aria-labelledby="titulo-simulador-simples-regular" className="space-y-6">
      <Card className="border-2 border-[#D4AF37]/40">
        <CardHeader className="pb-2">
          <CardTitle
            id="titulo-simulador-simples-regular"
            className="text-base font-bold text-[#07132B] flex items-center gap-2"
          >
            <GitCompareArrows className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
            Simulador Simples × Regular — a decisão do art. 22-A em 2027
          </CardTitle>
          <p className="text-xs text-slate-500 leading-relaxed">
            Compara o custo MENSAL dos dois caminhos para o mesmo faturamento, modelando a{' '}
            <strong>decisão isolada do art. 22-A</strong> da Res. CGSN 140/2018 (redação Res. CGSN
            196/2026): <strong>Caminho A</strong> — DAS cheio com CBS/IBS por dentro, cliente B2B
            credita só a fatia do DAS (LC 214/2025, art. 47, § 9º, I; Res. CGSN 140, art. 58, §§ 4º
            e 7º); <strong>Caminho B</strong> — DAS reduzido + CBS/IBS por fora à alíquota de
            referência, com crédito integral ao cliente B2B. MEI: use a calculadora DAS acima (DAS
            fixo, comparativo não se aplica).
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* AVISO DE APOIO À DECISÃO (pedido do usuário, padrão âmbar do sistema) */}
          <div
            role="note"
            className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-300"
          >
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-xs text-amber-800 font-semibold">{AVISO_APOIO_DECISAO}</p>
          </div>

          {/* ENTRADAS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sim-receita-mes">Faturamento do mês (R$)</Label>
              <Input
                id="sim-receita-mes"
                inputMode="decimal"
                value={receitaMes}
                onChange={(e) => setReceitaMes(e.target.value)}
                placeholder="Ex.: 50000"
              />
              <p className="text-[11px] text-slate-500">
                Base do DAS e dos dois caminhos (a faixa usa o valor × 12).
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sim-segmento">Segmento</Label>
              <Select
                value={segmento}
                onValueChange={(v) => {
                  setSegmento(v)
                  setAnexoManual(null)
                }}
              >
                <SelectTrigger id="sim-segmento">
                  <SelectValue placeholder="Escolha o segmento" />
                </SelectTrigger>
                <SelectContent>
                  {SEGMENTOS_SIMULADOR.map((s) => (
                    <SelectItem key={s.valor} value={s.valor}>
                      {s.rotulo}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sim-pct-b2b">% de vendas B2B (empresas)</Label>
              <Input
                id="sim-pct-b2b"
                inputMode="numeric"
                value={pctB2b}
                onChange={(e) => setPctB2b(e.target.value)}
                placeholder="Ex.: 40"
              />
              <p className="text-[11px] text-slate-500">
                Peso do crédito do cliente na decisão (padrão {PCT_B2B_PADRAO}%).
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sim-compras">Compras do mês com crédito (R$)</Label>
              <Input
                id="sim-compras"
                inputMode="decimal"
                value={comprasComCredito}
                onChange={(e) => setComprasComCredito(e.target.value)}
                placeholder="Ex.: 20000"
              />
              <p className="text-[11px] text-slate-500">
                Insumos/mercadorias com destaque de CBS/IBS na nota.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sim-aliquota-compras">Alíquota CBS+IBS das compras (%)</Label>
              <Input
                id="sim-aliquota-compras"
                inputMode="decimal"
                value={aliquotaComprasPct}
                onChange={(e) => setAliquotaComprasPct(e.target.value)}
                placeholder="Ex.: 10,5"
              />
              <p className="text-[11px] text-slate-500">
                Padrão {PCT(ALIQUOTA_REFERENCIA_B)} — alíquota de referência 2027 (Res. SF 61/2026 +
                ADCT art. 127).
              </p>
            </div>
            {usaFatorR && (
              <div className="space-y-1.5">
                <Label htmlFor="sim-folha12">Folha de pagamento (últimos 12 meses, R$)</Label>
                <Input
                  id="sim-folha12"
                  inputMode="decimal"
                  value={folha12}
                  onChange={(e) => setFolha12(e.target.value)}
                  placeholder="Ex.: 120000"
                />
                <p className="text-[11px] text-slate-500">
                  Fator R define o anexo de serviços: ≥ 28% → Anexo III; menor → Anexo V (art. 18, §
                  5º-B, LC 123/2006).
                </p>
              </div>
            )}
          </div>

          {anexoSeguro && (
            <p className="text-[11px] text-slate-500">
              Anexo usado: <strong>{anexoSeguro.rotulo}</strong>
              {resultado?.ok &&
                typeof resultado.aliquotaEfetivaPct === 'number' &&
                ` (alíq. efetiva ${PCT(resultado.aliquotaEfetivaPct)}, ${resultado.faixa}ª faixa)`}
            </p>
          )}

          {resultado && !resultado.ok ? (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-300">
              <AlertTriangle
                className="w-4 h-4 text-amber-600 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <p className="text-xs text-amber-800">{resultado.erro}</p>
            </div>
          ) : null}

          {resultado?.ok && (
            <>
              {/* LINHA DE DECISÃO — diferença B − A destacada */}
              <div className="p-4 rounded-xl bg-[#07132B] border border-[#D4AF37]/40">
                <p className="text-[11px] font-semibold uppercase text-slate-300 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                  Linha de decisão (custo mensal do Caminho B − Caminho A)
                </p>
                <p className="text-lg font-black text-[#D4AF37] mt-1">
                  {resultado.diferencaBA > 0
                    ? 'Caminho A sai mais barato'
                    : resultado.diferencaBA < 0
                      ? 'Caminho B sai mais barato'
                      : 'Os dois caminhos empatam'}{' '}
                  — {BRL(Math.abs(resultado.diferencaBA))} de diferença no mês
                </p>
                <p className="text-[11px] text-slate-300 mt-1">
                  Caminho A: {BRL(resultado.caminhoA.custoMensal)} (
                  {PCT(resultado.caminhoA.custoPctReceita)}) · Caminho B:{' '}
                  {BRL(resultado.caminhoB.custoMensal)} ({PCT(resultado.caminhoB.custoPctReceita)})
                </p>
                <p className="text-[11px] text-slate-300 mt-1">
                  Antes de decidir, veja o crédito extra que o cliente B2B recebe no Caminho B — o
                  custo extra pode ser repassado no preço.
                </p>
              </div>

              {/* COMPARATIVO LADO A LADO (Caminho A × Caminho B) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <PainelCaminho
                  titulo="Caminho A — permanecer no Simples integral"
                  subtitulo="DAS cheio com CBS/IBS por dentro (partilha da faixa) — sem opção pelo art. 22-A"
                  caminho={resultado.caminhoA}
                  corDestaque="ouro"
                  rotuloCreditoExtra="Crédito do cliente B2B (limitado à fatia do DAS)"
                />
                <PainelCaminho
                  titulo="Caminho B — opção pelo regime regular (art. 22-A)"
                  subtitulo="DAS reduzido + CBS/IBS por fora à alíquota de referência − créditos das compras"
                  caminho={resultado.caminhoB}
                  corDestaque="azul"
                  rotuloCreditoExtra="Crédito do cliente B2B (integral sobre a nota)"
                />
              </div>

              {/* CRÉDITO EXTRA AO CLIENTE NO CAMINHO B + DIFERENÇA B − A */}
              <div className="p-4 rounded-xl border border-sky-300 bg-sky-50">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="p-3 rounded-xl bg-white border border-sky-200">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1">
                      <Percent className="w-3 h-3" aria-hidden="true" />
                      Crédito extra do cliente B2B no Caminho B
                    </p>
                    <p className="text-lg font-black text-sky-900">
                      {BRL(
                        Math.max(
                          0,
                          resultado.caminhoB.creditoExtraClienteB2b -
                            resultado.caminhoA.creditoExtraClienteB2b,
                        ),
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      por mês — quanto mais crédito o cliente PJ tem, mais fácil competir (LC
                      214/2025, art. 47, § 9º, I)
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-amber-300">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1">
                      <TrendingDown className="w-3 h-3" aria-hidden="true" />
                      Diferença B − A (linha de decisão)
                    </p>
                    <p
                      className={`text-lg font-black ${
                        resultado.diferencaBA > 0 ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {resultado.diferencaBA > 0 ? '+' : ''}
                      {BRL(resultado.diferencaBA).replace('R$', 'R$ ')}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      custo MENSAL do Caminho B menos o do Caminho A
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-sky-800 mt-2">
                  Cliente PJ que compra de optante do Simples SEM a opção (Caminho A) credita apenas
                  a fatia de CBS+IBS efetivamente cobrada no DAS; com a opção (Caminho B), recebe o
                  crédito integral da nota, como o regime regular — por isso o % B2B pesa na
                  decisão.
                </p>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
