/**
 * Simulador "Simples × Regime Regular" — Simples na Reforma 2027 (Parte 2).
 *
 * Comparativo lado a lado do custo anual do Simples Nacional contra o regime
 * regular (Lucro Presumido / Lucro Real) para o mesmo faturamento/segmento,
 * modelando as regras centrais da decisão de 2027:
 *  - DAS reduzido das parcelas de CBS/IBS (art. 22-A da Res. CGSN 140/2018,
 *    redação Res. CGSN 196/2026);
 *  - Crédito limitado do cliente B2B (art. 58, §§ 4º e 7º, redação Res. CGSN
 *    196/2026; LC 123/2006, art. 23, § 1º-A).
 *
 * Recebe as tabelas DO BANCO por props (o pai, /simples-reforma, já as carrega
 * via migração 0116) — este componente não refaz o fetch. Cada lado tem botão
 * "Ver memória de cálculo" que expande a trilha passo a passo com fonte legal
 * e badge CONFIRMADO/SECUNDÁRIO/VALIDAR (padrão Radar/Legislação).
 *
 * MEI: o motor bloqueia o comparativo (DAS fixo R$ 7,00 — CBS R$ 0,994 + IBS
 * R$ 0,006 — já calculado na calculadora da parte 1 acima nesta página).
 */

import { useMemo, useState } from 'react'
import {
  Calculator,
  ChevronDown,
  GitCompareArrows,
  AlertTriangle,
  Building2,
  Users,
  Scale,
  Percent,
  Info,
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
  calcularSimuladorSimplesRegular,
  type CustoAdicionalRegular,
  type LinhaMemoriaSimulador,
  type MarcaSimulador,
  type PerfilClientes,
  type ResultadoLado,
  type ResultadoSimulador,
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

/** Painel de um lado do comparativo, com botão de memória expansível. */
function LadoComparativo({
  titulo,
  subtitulo,
  destaque,
  linhas,
  resultado,
  corDestaque,
}: {
  titulo: string
  subtitulo: string
  destaque: string
  linhas: Array<{ rotulo: string; valor: string; destaque?: boolean }>
  resultado: ResultadoLado
  corDestaque: 'ouro' | 'azul'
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
          Carga total anual (estimativa)
        </p>
        <p
          className={`text-xl font-black ${corDestaque === 'ouro' ? 'text-[#D4AF37]' : 'text-[#07132B]'}`}
        >
          {destaque}
        </p>
      </div>
      <ul className="space-y-1.5">
        {linhas.map((l) => (
          <li
            key={l.rotulo}
            className="flex items-center justify-between gap-2 text-xs border-b border-slate-100 pb-1.5 last:border-none"
          >
            <span className="text-slate-600">{l.rotulo}</span>
            <span
              className={`font-mono font-bold whitespace-nowrap ${
                l.destaque ? 'text-[#D4AF37]' : 'text-[#07132B]'
              }`}
            >
              {l.valor}
            </span>
          </li>
        ))}
      </ul>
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
          {resultado.memoria.map((linha) => (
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
  /** Pré-preenchimento (atalho da Calculadora IBS/CBS): receita bruta anual. */
  receitaAnualInicial?: string
  /** Pré-preenchimento: folha de pagamento dos últimos 12 meses. */
  folha12Inicial?: string
  /** Pré-preenchimento: regime regular de comparação ('lucro_presumido' | 'lucro_real'). */
  regimeRegularInicial?: CustoAdicionalRegular
}

export default function SimuladorSimplesRegular({
  anexos,
  faixas,
  receitaAnualInicial,
  folha12Inicial,
  regimeRegularInicial,
}: SimuladorSimplesRegularProps) {
  const [receitaAnual, setReceitaAnual] = useState(receitaAnualInicial ?? '1200000')
  const [segmento, setSegmento] = useState('comercio')
  const [anexoManual, setAnexoManual] = useState<string | null>(null)
  const [folha12, setFolha12] = useState(folha12Inicial ?? '120000')
  const [perfilClientes, setPerfilClientes] = useState<PerfilClientes>('misto')
  const [custoAdicional, setCustoAdicional] = useState<CustoAdicionalRegular>(
    regimeRegularInicial ?? 'lucro_presumido',
  )

  const numero = (s: string) => Number(String(s).replace(/\./g, '').replace(',', '.')) || 0

  const anexoSeguro: TabelaAnexo | undefined = useMemo(() => {
    const seg = SEGMENTOS_SIMULADOR.find((s) => s.valor === segmento)
    const chave = anexoManual ?? seg?.anexo ?? ''
    if (chave === 'FATOR_R') {
      const rbt12 = numero(receitaAnual) / 12
      const sugerido = rbt12 > 0 && numero(folha12) / rbt12 >= 0.28 ? 'III' : 'V'
      return anexos.find((a) => a.anexo === sugerido) ?? anexos.find((a) => a.anexo === 'III')
    }
    return anexos.find((a) => a.anexo === chave) ?? anexos[0]
  }, [anexos, segmento, anexoManual, receitaAnual, folha12])

  const usaFatorR = Boolean(anexoSeguro?.fator_r)

  const resultado: ResultadoSimulador | null = useMemo(() => {
    if (anexos.length === 0) return null
    return calcularSimuladorSimplesRegular({
      anexo: anexoSeguro,
      faixas: faixas.filter((f) => f.anexo === anexoSeguro?.anexo),
      receitaAnual: numero(receitaAnual),
      custoAdicionalRegular: custoAdicional,
      perfilClientes,
      folha12: numero(folha12),
    })
  }, [anexos, faixas, anexoSeguro, receitaAnual, custoAdicional, perfilClientes, folha12])

  const venceSimples = (resultado?.ok ?? false) && (resultado?.economiaSimples ?? 0) > 0

  return (
    <section aria-labelledby="titulo-simulador-simples-regular" className="space-y-6">
      <Card className="border-2 border-[#D4AF37]/40">
        <CardHeader className="pb-2">
          <CardTitle
            id="titulo-simulador-simples-regular"
            className="text-base font-bold text-[#07132B] flex items-center gap-2"
          >
            <GitCompareArrows className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
            Simulador Simples × Regime Regular — a decisão de 2027
          </CardTitle>
          <p className="text-xs text-slate-500 leading-relaxed">
            Compara o custo anual dos dois caminhos para o mesmo faturamento, modelando o{' '}
            <strong>DAS reduzido das parcelas de CBS/IBS</strong> (art. 22-A da Res. CGSN 140/2018,
            redação Res. CGSN 196/2026) e o <strong>crédito limitado do cliente B2B</strong> (art.
            58, §§ 4º e 7º) — a regra que faz cliente PJ preferir fornecedor do regime regular. MEI:
            use a calculadora DAS acima (DAS fixo, comparativo não se aplica).
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* ENTRADAS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="sim-receita-anual">Receita bruta anual 2027 (R$)</Label>
              <Input
                id="sim-receita-anual"
                inputMode="decimal"
                value={receitaAnual}
                onChange={(e) => setReceitaAnual(e.target.value)}
                placeholder="Ex.: 1200000"
              />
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
              <Label htmlFor="sim-perfil">Perfil dos clientes</Label>
              <Select
                value={perfilClientes}
                onValueChange={(v) => setPerfilClientes(v as PerfilClientes)}
              >
                <SelectTrigger id="sim-perfil">
                  <SelectValue placeholder="Perfil" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="b2b">B2B — empresas (100%)</SelectItem>
                  <SelectItem value="misto">Misto — empresas e consumidor final</SelectItem>
                  <SelectItem value="b2c">B2C — consumidor final (100%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sim-regime">Regime regular de comparação</Label>
              <Select
                value={custoAdicional}
                onValueChange={(v) => setCustoAdicional(v as CustoAdicionalRegular)}
              >
                <SelectTrigger id="sim-regime">
                  <SelectValue placeholder="Regime" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="lucro_presumido">Lucro Presumido</SelectItem>
                  <SelectItem value="lucro_real">Lucro Real</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {usaFatorR && (
            <div className="space-y-1.5 max-w-sm">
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

          {anexoSeguro && (
            <p className="text-[11px] text-slate-500">
              Anexo usado no lado Simples: <strong>{anexoSeguro.rotulo}</strong>
              {resultado?.ok &&
                resultado.dasSimples.memoria.length >= 2 &&
                ` (alíq. efetiva ${resultado.dasSimples.memoria[1].valor})`}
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
              {/* VEREDITO */}
              <div className="p-4 rounded-xl bg-[#07132B] border border-[#D4AF37]/40">
                <p className="text-[11px] font-semibold uppercase text-slate-300 flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                  Veredito do comparativo (carga anual estimada)
                </p>
                <p className="text-lg font-black text-[#D4AF37] mt-1">
                  {venceSimples ? 'Simples sai mais barato' : 'Regime regular sai mais barato'} —{' '}
                  {BRL(Math.abs(resultado.economiaSimples))} de diferença por ano
                </p>
                <p className="text-[11px] text-slate-300 mt-1">
                  Simples (DAS reduzido + CBS/IBS por fora): {BRL(resultado.dasSimples.cargaTotal)}{' '}
                  · {custoAdicional === 'lucro_presumido' ? 'Lucro Presumido' : 'Lucro Real'}:{' '}
                  {BRL(resultado.regular.cargaTotal)}
                </p>
              </div>

              {/* COMPARATIVO LADO A LADO */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <LadoComparativo
                  titulo="Simples Nacional"
                  subtitulo="DAS por dentro e opção do art. 22-A (CBS/IBS por fora)"
                  destaque={BRL(resultado.dasSimples.cargaTotal)}
                  resultado={resultado.dasSimples}
                  corDestaque="ouro"
                  linhas={[
                    { rotulo: 'DAS anual (por dentro)', valor: BRL(resultado.dasSimples.dasAnual) },
                    {
                      rotulo: 'Fatia CBS+IBS no DAS',
                      valor: BRL(resultado.dasSimples.dasParteCbsIbs),
                    },
                    {
                      rotulo: 'DAS reduzido (art. 22-A)',
                      valor: BRL(resultado.dasSimples.dasReduzidoAnual),
                      destaque: true,
                    },
                    {
                      rotulo: 'CBS+IBS por fora (estimativa)',
                      valor: BRL(resultado.dasSimples.cbsIbsPorFora),
                    },
                  ]}
                />
                <LadoComparativo
                  titulo={custoAdicional === 'lucro_presumido' ? 'Lucro Presumido' : 'Lucro Real'}
                  subtitulo="Carga federal aproximada para o mesmo faturamento (IRPJ, CSLL, PIS/COFINS)"
                  destaque={BRL(resultado.regular.cargaTotal)}
                  resultado={resultado.regular}
                  corDestaque="azul"
                  linhas={[
                    {
                      rotulo: 'IRPJ + CSLL + PIS/COFINS (estimativa)',
                      valor: BRL(resultado.regular.cargaTotal),
                      destaque: true,
                    },
                    { rotulo: 'ISS/ICMS', valor: 'Não incluído' },
                  ]}
                />
              </div>

              {/* CRÉDITO B2B */}
              <div className="p-4 rounded-xl border border-sky-300 bg-sky-50 space-y-2">
                <p className="text-sm font-bold text-sky-900 flex items-center gap-1.5">
                  <Building2 className="w-4 h-4" aria-hidden="true" />
                  O que o cliente B2B credita comprando de você (art. 58, §§ 4º e 7º)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div className="p-3 rounded-xl bg-white border border-sky-200">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">De Simples</p>
                    <p className="text-lg font-black text-[#07132B]">
                      {BRL(resultado.creditoClienteSimples)}
                    </p>
                    <p className="text-[11px] text-slate-500">crédito limitado (por ano)</p>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-sky-200">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase">
                      De regime regular
                    </p>
                    <p className="text-lg font-black text-[#07132B]">
                      {BRL(resultado.creditoClienteRegular)}
                    </p>
                    <p className="text-[11px] text-slate-500">crédito integral (por ano)</p>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-sky-200">
                    <p className="text-[11px] font-semibold text-slate-500 uppercase flex items-center gap-1">
                      <Percent className="w-3 h-3" aria-hidden="true" />
                      Atrito competitivo
                    </p>
                    <p className="text-lg font-black text-[#07132B]">
                      {PCT(resultado.descontoParaEmpatar)}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      desconto de preço para empatar o crédito do cliente
                    </p>
                  </div>
                </div>
                <p className="text-[11px] text-sky-800 flex items-start gap-1.5">
                  <Users className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  Cliente PJ do regime regular só credita o que sua nota mostra em CBS+IBS (a fatia
                  do DAS). O fornecedor do regime regular credita o valor cheio — por isso o perfil
                  B2B pesa na decisão. Fornecedor do Simples que optou pelo art. 22-A gera crédito
                  integral, como o regime regular.
                </p>
              </div>

              {/* MEMÓRIA B2B (passos 8–10 do lado Simples) */}
              <details className="rounded-xl border border-slate-200 bg-white p-3">
                <summary className="text-xs font-bold text-[#07132B] cursor-pointer flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 text-[#D4AF37]" aria-hidden="true" />
                  Ver memória de cálculo do crédito B2B ({resultado.memoriaB2b.length} passos)
                </summary>
                <ol className="space-y-2 mt-3" aria-label="Memória de cálculo do crédito B2B">
                  {resultado.memoriaB2b.map((linha) => (
                    <LinhaMemoriaSimuladorExpansivel key={linha.ordem} linha={linha} />
                  ))}
                </ol>
              </details>
            </>
          )}
        </CardContent>
      </Card>
    </section>
  )
}
