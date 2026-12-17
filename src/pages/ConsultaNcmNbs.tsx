/**
 * /consulta-ncm-nbs — Consulta NCM/NBS/cClassTrib com ficha ANTES × DEPOIS.
 *
 * Motor: src/lib/consultaNcmNbs.ts (fontes 100% curadas: cClassTribCatalogo +
 * tabelaNcmLc214). Conferência embutida com os 3 casos-oficiais RTC.
 * Página autenticada (RotaAutenticada), padrão Layout: pt-24 sm:pt-28.
 */

import { useMemo, useState, useEffect, useRef } from 'react'
import {
  PackageSearch,
  Search,
  Scale,
  TrendingDown,
  ShieldCheck,
  AlertTriangle,
  X,
} from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import {
  buscarConsulta,
  obterFichaPorTermo,
  resolverFicha,
  calcularComparativo,
  obterConferenciaRtc,
  ICMS_ESTIMADO_PADRAO,
  type ResultadoConsulta,
  type FichaConsulta,
} from '@/lib/consultaNcmNbs'

const BRL = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

/** Gráfico de barras simples antes × depois (acessível, aria-hidden decorativo). */
function GraficoBarrasAntesDepois({ antes, depois }: { antes: number; depois: number }) {
  const max = Math.max(antes, depois, 0.01)
  const pct = (v: number) => Math.min(100, Math.max(2, (v / max) * 100))
  return (
    <div className="flex items-end gap-6 justify-center py-4" aria-hidden="true">
      <div className="flex flex-col items-center gap-2">
        <span className="text-sm font-bold text-slate-700">{BRL(antes)}</span>
        <div
          className="w-20 sm:w-28 rounded-t-lg bg-gradient-to-t from-rose-500 to-rose-400 motion-safe:transition-all motion-safe:duration-500"
          style={{ height: `${pct(antes) * 1.6}px` }}
        />
        <span className="text-xs font-semibold text-slate-500 uppercase">Antes</span>
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="text-sm font-bold text-slate-700">{BRL(depois)}</span>
        <div
          className="w-20 sm:w-28 rounded-t-lg bg-gradient-to-t from-emerald-600 to-emerald-400 motion-safe:transition-all motion-safe:duration-500"
          style={{ height: `${pct(depois) * 1.6}px` }}
        />
        <span className="text-xs font-semibold text-slate-500 uppercase">Depois</span>
      </div>
    </div>
  )
}

/** Tabela por ano da transição 2026–2033. */
function TabelaTransicao({ anos }: { anos: ReturnType<typeof calcularComparativo>['anos'] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-wide text-slate-500 border-b">
            <th scope="col" className="py-2 pr-3 font-semibold">
              Ano
            </th>
            <th scope="col" className="py-2 pr-3 font-semibold">
              CBS ef.
            </th>
            <th scope="col" className="py-2 pr-3 font-semibold">
              IBS ef.
            </th>
            <th scope="col" className="py-2 pr-3 font-semibold">
              CBS
            </th>
            <th scope="col" className="py-2 pr-3 font-semibold">
              IBS
            </th>
            {anos.some((a) => a.valorIs > 0) && (
              <th scope="col" className="py-2 pr-3 font-semibold">
                IS
              </th>
            )}
            <th scope="col" className="py-2 font-semibold">
              Total
            </th>
          </tr>
        </thead>
        <tbody>
          {anos.map((a) => (
            <tr key={a.ano} className="border-b border-slate-100 last:border-none">
              <td className="py-2 pr-3 font-bold text-slate-700">{a.ano}</td>
              <td className="py-2 pr-3 text-slate-600">{a.aliquotaCbs.toFixed(2)}%</td>
              <td className="py-2 pr-3 text-slate-600">{a.aliquotaIbs.toFixed(2)}%</td>
              <td className="py-2 pr-3">{BRL(a.valorCbs)}</td>
              <td className="py-2 pr-3">{BRL(a.valorIbs)}</td>
              {anos.some((x) => x.valorIs > 0) && (
                <td className="py-2 pr-3">{a.valorIs > 0 ? BRL(a.valorIs) : '—'}</td>
              )}
              <td className="py-2 font-bold text-slate-800">{BRL(a.totalDepois)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function ConsultaNcmNbs() {
  const [termo, setTermo] = useState('')
  const [selecionado, setSelecionado] = useState<ResultadoConsulta | null>(null)
  const [baseCalculo, setBaseCalculo] = useState(1000)
  const [icms, setIcms] = useState(ICMS_ESTIMADO_PADRAO)
  const inputRef = useRef<HTMLInputElement>(null)

  const resultados = useMemo(() => buscarConsulta(termo), [termo])
  const fichaBusca = useMemo(
    () => (termo.trim().length >= 3 ? obterFichaPorTermo(termo) : undefined),
    [termo],
  )
  const ficha: FichaConsulta | undefined = useMemo(
    () => (selecionado ? resolverFicha(selecionado) : fichaBusca?.ficha),
    [selecionado, fichaBusca],
  )
  const comparativo = useMemo(
    () =>
      ficha ? calcularComparativo(ficha, { baseCalculo, icmsEstimadoPercentual: icms }) : undefined,
    [ficha, baseCalculo, icms],
  )
  const conferencia = useMemo(() => (ficha ? obterConferenciaRtc(ficha) : null), [ficha])

  // Foco no campo ao abrir a página e rota limpa na troca de termo.
  useEffect(() => {
    inputRef.current?.focus()
  }, [])
  useEffect(() => {
    setSelecionado(null)
  }, [termo])

  const mostrarAvisoCurado = termo.trim().length >= 3 && resultados.length === 0

  return (
    <div className="min-h-dvh bg-slate-50 pt-24 sm:pt-28 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Cabeçalho */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#07132B] mb-2 bg-[#D4AF37]/20 px-3 py-1 rounded-md border border-[#D4AF37]/30">
            <PackageSearch className="w-3.5 h-3.5" aria-hidden="true" />
            Reforma Tributária
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-[#07132B]">
            Consulta NCM/NBS
          </h1>
          <p className="text-slate-600 text-sm sm:text-base mt-1">
            Busque por código (NCM, NBS ou cClassTrib) ou descrição — acento, ponto e maiúsculas são
            ignorados. Ficha com fundamentação legal, redução da LC 214/2025 e comparativo ANTES ×
            DEPOIS por ano da transição.
          </p>
        </div>

        {/* Busca */}
        <div className="mb-6">
          <Label htmlFor="consulta-termo" className="sr-only">
            Buscar NCM, NBS ou cClassTrib
          </Label>
          <div className="relative">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
              aria-hidden="true"
            />
            <Input
              id="consulta-termo"
              ref={inputRef}
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              placeholder="Ex.: arroz, 10063021, 1006.30.21, cerveja, 200003, educação"
              className="pl-9 pr-9 h-11"
              autoComplete="off"
            />
            {termo && (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setTermo('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7"
                aria-label="Limpar busca"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>

        {/* Aviso de base curada */}
        {mostrarAvisoCurado && (
          <div
            role="alert"
            className="mb-6 flex items-start gap-3 rounded-lg border border-amber-300 bg-amber-50 p-4"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="text-sm">
              <p className="font-bold text-amber-900">
                Base curada — código não listado não significa isento
              </p>
              <p className="text-amber-800 mt-0.5">
                A consulta cobre apenas os códigos conferidos nos catálogos internos (cClassTrib e
                tratamentos da LC 214/2025). Ausência na lista não exclui o item da tributação nem
                garante redução — confirme a classificação antes de decidir.
              </p>
            </div>
          </div>
        )}

        {/* Lista de resultados */}
        {resultados.length > 0 && (
          <div className="mb-6 grid gap-2" role="list" aria-label="Resultados da busca">
            {resultados.slice(0, 12).map((r) => (
              <button
                key={`${r.tipo}-${r.codigo}`}
                type="button"
                onClick={() => setSelecionado(r)}
                className={`text-left w-full rounded-lg border p-3 transition-colors focus-visible:outline-2 focus-visible:outline-[#07132B] ${
                  selecionado?.codigo === r.codigo
                    ? 'border-[#D4AF37] bg-[#D4AF37]/10'
                    : 'border-slate-200 bg-white hover:bg-slate-100'
                }`}
              >
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="text-[10px] font-bold">
                    {r.tipo}
                  </Badge>
                  <span className="font-bold text-[#07132B] text-sm">{r.titulo}</span>
                </div>
                <p className="text-xs text-slate-500 mt-1">{r.detalhe}</p>
              </button>
            ))}
          </div>
        )}

        {/* Ficha */}
        {ficha && comparativo && (
          <div className="grid gap-6">
            {/* Identificação */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg text-[#07132B]">
                  <PackageSearch className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
                  {ficha.codigo} — {ficha.descricao}
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3 text-sm">
                <p className="text-slate-600">{ficha.detalhe}</p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className="bg-[#07132B] text-white">
                    Redução LC 214: {ficha.reducaoPercentual}%
                  </Badge>
                  {ficha.isAplicavel && (
                    <Badge className="bg-rose-600 text-white">Imposto Seletivo aplicável</Badge>
                  )}
                  {ficha.cClassTrib && (
                    <Badge variant="outline">cClassTrib {ficha.cClassTrib.codigo}</Badge>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  <span className="font-semibold">Fundamentação legal:</span>{' '}
                  {ficha.baseLegalReducao}
                </p>
                <p className="text-xs text-slate-400">Fontes: {ficha.origem}</p>
              </CardContent>
            </Card>

            {/* Antes × Depois */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-lg text-[#07132B]">
                  <Scale className="w-5 h-5 text-[#D4AF37]" aria-hidden="true" />
                  Comparativo ANTES × DEPOIS — {BRL(comparativo.baseCalculo)} de receita
                </CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="grid gap-1.5">
                    <Label htmlFor="consulta-base">Receita base (R$)</Label>
                    <Input
                      id="consulta-base"
                      type="number"
                      min={0}
                      step={100}
                      value={baseCalculo}
                      onChange={(e) => setBaseCalculo(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </div>
                  <div className="grid gap-1.5">
                    <Label htmlFor="consulta-icms">ICMS estimado (%) — estimativa editável</Label>
                    <Input
                      id="consulta-icms"
                      type="number"
                      min={0}
                      max={35}
                      step={0.5}
                      value={icms}
                      onChange={(e) =>
                        setIcms(Math.max(0, Math.min(35, Number(e.target.value) || 0)))
                      }
                    />
                    <p className="text-[11px] text-slate-500">
                      Estimativa — o ICMS real depende do estado e da operação.
                    </p>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4 text-sm">
                  <div className="rounded-lg border border-rose-200 bg-rose-50 p-3">
                    <p className="font-bold text-rose-900 uppercase text-xs tracking-wide mb-1.5">
                      Antes (estimativa)
                    </p>
                    <ul className="grid gap-0.5 text-rose-900/90">
                      <li>PIS (1,65%): {BRL(comparativo.antes.pis)}</li>
                      <li>Cofins (7,6%): {BRL(comparativo.antes.cofins)}</li>
                      {comparativo.antes.ipi > 0 && (
                        <li>IPI (estimado): {BRL(comparativo.antes.ipi)}</li>
                      )}
                      <li>
                        ICMS ({icms}% est.): {BRL(comparativo.antes.icms)}
                      </li>
                      <li className="font-bold border-t border-rose-200 pt-1 mt-1">
                        Total: {BRL(comparativo.antes.total)}
                      </li>
                    </ul>
                  </div>
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                    <p className="font-bold text-emerald-900 uppercase text-xs tracking-wide mb-1.5">
                      Depois (2033, pleno)
                    </p>
                    <ul className="grid gap-0.5 text-emerald-900/90">
                      <li>CBS: {BRL(comparativo.anos[comparativo.anos.length - 1].valorCbs)}</li>
                      <li>IBS: {BRL(comparativo.anos[comparativo.anos.length - 1].valorIbs)}</li>
                      {comparativo.anos[comparativo.anos.length - 1].valorIs > 0 && (
                        <li>IS: {BRL(comparativo.anos[comparativo.anos.length - 1].valorIs)}</li>
                      )}
                      <li className="font-bold border-t border-emerald-200 pt-1 mt-1">
                        Total: {BRL(comparativo.totalDepois2033)}
                      </li>
                    </ul>
                  </div>
                </div>

                <GraficoBarrasAntesDepois
                  antes={comparativo.antes.total}
                  depois={comparativo.totalDepois2033}
                />

                <div
                  className={`flex items-center gap-2 rounded-lg p-3 text-sm font-semibold ${
                    comparativo.deltaPorMil >= 0
                      ? 'bg-emerald-100 text-emerald-900'
                      : 'bg-rose-100 text-rose-900'
                  }`}
                >
                  <TrendingDown className="w-4 h-4" aria-hidden="true" />
                  {comparativo.deltaPorMil >= 0
                    ? `Economia de ${BRL(comparativo.deltaPorMil)} a cada R$ 1.000 de receita (2033 vs. hoje)`
                    : `Acréscimo de ${BRL(Math.abs(comparativo.deltaPorMil))} a cada R$ 1.000 de receita (2033 vs. hoje)`}
                </div>
              </CardContent>
            </Card>

            {/* Transição 2026–2033 */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-lg text-[#07132B]">
                  Valores por ano da transição (2026–2033)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <TabelaTransicao anos={comparativo.anos} />
                <p className="text-[11px] text-slate-500 mt-3">
                  2026: fase de teste (CBS 0,9% · IBS 0,1%). 2027: CBS integral, PIS/Cofins
                  extintos. 2028–2033: IBS sobe gradualmente até 100%. Alíquotas de referência (CBS
                  ~11,35% · IBS ~17,05%) são estimativas editáveis pelo próprio usuário.
                </p>
              </CardContent>
            </Card>

            {/* Conferência casos-oficiais RTC */}
            {conferencia && (
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-lg text-[#07132B]">
                    <ShieldCheck
                      className={`w-5 h-5 ${conferencia.bate ? 'text-emerald-600' : 'text-rose-600'}`}
                      aria-hidden="true"
                    />
                    Conferência — caso-oficial RTC {conferencia.numero}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-2 text-sm">
                  <p className="text-slate-600">{conferencia.descricao}</p>
                  {conferencia.itens.map((i) => (
                    <div key={i.rotulo} className="flex items-center justify-between gap-2">
                      <span className="text-slate-700">{i.rotulo}</span>
                      <span className="flex items-center gap-2">
                        <span className="font-bold">
                          {i.esperadoOficial.toFixed(2)} oficial × {i.obtidoFicha.toFixed(2)} ficha
                        </span>
                        <Badge
                          className={
                            i.bate ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                          }
                        >
                          {i.bate ? 'bate' : 'diverge'}
                        </Badge>
                      </span>
                    </div>
                  ))}
                  <p className="text-[11px] text-slate-500">
                    Memória oficial: {conferencia.memoriaOficial.join(' · ')}
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Estado inicial */}
        {!ficha && !mostrarAvisoCurado && (
          <Card>
            <CardContent className="py-10 text-center text-slate-500">
              <PackageSearch className="w-10 h-10 mx-auto mb-3 text-slate-300" aria-hidden="true" />
              <p className="text-sm">
                Digite um código NCM, NBS ou cClassTrib — ou parte da descrição — para abrir a
                ficha.
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Exemplos validados: arroz (10063021), cerveja (22030000), educação (122011200).
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
