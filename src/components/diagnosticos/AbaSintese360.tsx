import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  BadgeDollarSign,
  Calculator,
  ExternalLink,
  Landmark,
  Sparkles,
} from 'lucide-react'
import pb from '@/lib/pocketbase/client'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatarMoeda } from '@/lib/calculadoraUtils'

// ============================================================
// SÍNTESE 360° — ABA EXTRA do Relatório Consolidado
// (/diagnostico-relatorio). Junta o essencial de três fontes:
//   1. Diagnóstico 360°        (coleção diagnosticos)
//   2. Calculadora IBS/CBS     (coleção simulacoes_calculadora)
//   3. Recuperador de Créditos (coleção simulacoes_recuperador)
//
// Parse defensivo: resultados_json/parametros_json podem ter estrutura
// variável — exibimos o que houver, nunca quebramos a página.
// Campos confirmados no banco real (db_query):
//   simulacoes_calculadora: aliquota_efetiva, economia_anual,
//     regime_recomendado, ano_base (top-level) +
//     resultados_json.resultadoComparativo.ibsCbs (OBJETO — usar totalNominal)
//   simulacoes_recuperador: total_recuperavel_integral,
//     total_recuperavel_conservador, total_pis_cofins, total_folha (top-level)
// ============================================================

export interface DiagnosticoParaSintese {
  regime_recomendado?: string
  economia_anual?: number
  cargaAtual?: number
  cargaNova?: number
  created?: string
}

export interface SimulacaoCalculadoraParaSintese {
  id: string
  nome: string
  created: string
  aliquota_efetiva?: number
  economia_anual?: number
  regime_recomendado?: string
  ano_base?: number
  ibs?: number
  cbs?: number
}

export interface SimulacaoRecuperadorParaSintese {
  id: string
  nome: string
  created: string
  regime_atual?: string
  total_recuperavel_integral?: number
  total_recuperavel_conservador?: number
  total_pis_cofins?: number
  total_folha?: number
}

// ============================================================
// PARSE DEFENSIVO
// ============================================================

function parseJsonSeguro(valor: unknown): Record<string, unknown> {
  if (!valor) return {}
  if (typeof valor === 'string') {
    try {
      const p = JSON.parse(valor)
      return typeof p === 'object' && p !== null ? (p as Record<string, unknown>) : {}
    } catch {
      return {}
    }
  }
  return typeof valor === 'object' ? (valor as Record<string, unknown>) : {}
}

function numeroSeguro(v: unknown): number | undefined {
  if (typeof v === 'number') return isFinite(v) ? v : undefined
  if (typeof v === 'string') {
    const n = Number(
      String(v)
        .replace(/[R$\s.]/g, '')
        .replace(',', '.'),
    )
    return isFinite(n) ? n : undefined
  }
  return undefined
}

function textoSeguro(v: unknown): string | undefined {
  if (typeof v === 'string' && v.trim()) return v.trim()
  if (typeof v === 'number') return String(v)
  return undefined
}

function dataCurta(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '' : d.toLocaleDateString('pt-BR')
}

/** Valor IBS/CBS do caminho real resultados_json.resultadoComparativo.ibsCbs.
 *  No banco real `ibsCbs` é um OBJETO (ex.: { totalNominal, aliquotaEfetiva, ... });
 *  aceita também número puro por segurança, com fallback para undefined. */
function extrairIbsCbs(resultadosJson: unknown): { ibs?: number; cbs?: number } {
  const res = parseJsonSeguro(resultadosJson)
  const comp = parseJsonSeguro(res.resultadoComparativo)
  const bruto: unknown = comp.ibsCbs
  let ibs: number | undefined
  if (bruto !== null && typeof bruto === 'object') {
    const obj = bruto as Record<string, unknown>
    ibs = numeroSeguro(obj.totalNominal) ?? numeroSeguro(obj.total)
  } else {
    ibs = numeroSeguro(bruto)
  }
  return { ibs, cbs: undefined }
}

// ============================================================
// CARREGAMENTO (três coleções, tolerante a falhas)
// ============================================================

function normalizarCalculadora(
  rec: Record<string, unknown> | null,
): SimulacaoCalculadoraParaSintese | null {
  if (!rec) return null
  const { ibs } = extrairIbsCbs(rec.resultados_json)
  return {
    id: textoSeguro(rec.id) ?? '',
    nome: textoSeguro(rec.nome) ?? 'Simulação',
    created: textoSeguro(rec.created) ?? '',
    aliquota_efetiva: numeroSeguro(rec.aliquota_efetiva),
    economia_anual: numeroSeguro(rec.economia_anual),
    regime_recomendado: textoSeguro(rec.regime_recomendado),
    ano_base: numeroSeguro(rec.ano_base),
    ibs,
    cbs: undefined,
  }
}

function normalizarRecuperador(
  rec: Record<string, unknown> | null,
): SimulacaoRecuperadorParaSintese | null {
  if (!rec) return null
  return {
    id: textoSeguro(rec.id) ?? '',
    nome: textoSeguro(rec.nome) ?? 'Simulação',
    created: textoSeguro(rec.created) ?? '',
    regime_atual: textoSeguro(rec.regime_atual),
    total_recuperavel_integral: numeroSeguro(rec.total_recuperavel_integral),
    total_recuperavel_conservador: numeroSeguro(rec.total_recuperavel_conservador),
    total_pis_cofins: numeroSeguro(rec.total_pis_cofins),
    total_folha: numeroSeguro(rec.total_folha),
  }
}

function normalizarDiagnostico(rec: Record<string, unknown> | null): DiagnosticoParaSintese | null {
  if (!rec) return null
  return {
    regime_recomendado: textoSeguro(rec.regime_recomendado),
    economia_anual: numeroSeguro(rec.economia_anual),
    cargaAtual: numeroSeguro(rec.cargaAtual),
    cargaNova: numeroSeguro(rec.cargaNova),
    created: textoSeguro(rec.created),
  }
}

export function useSintese360(clienteId: string | null, cnpj?: string | null) {
  const [diagnostico, setDiagnostico] = useState<DiagnosticoParaSintese | null>(null)
  const [calculadora, setCalculadora] = useState<SimulacaoCalculadoraParaSintese | null>(null)
  const [recuperador, setRecuperador] = useState<SimulacaoRecuperadorParaSintese | null>(null)
  const [carregando, setCarregando] = useState(false)

  useEffect(() => {
    let cancelado = false

    async function maisRecente(
      colecao: string,
      filtro: string,
    ): Promise<Record<string, unknown> | null> {
      const recs = await pb.collection(colecao).getFullList({ filter: filtro, sort: '-created' })
      return (recs[0] as unknown as Record<string, unknown>) ?? null
    }

    async function carregar() {
      if (!clienteId) {
        setDiagnostico(null)
        setCalculadora(null)
        setRecuperador(null)
        return
      }
      setCarregando(true)
      // Filtro por vínculo OU CNPJ (registros antigos têm cliente_id vazio)
      const porCnpj = cnpj ? ` || cnpj = "${cnpj}"` : ''
      const filtro = `cliente_id = "${clienteId}"${porCnpj}`

      const [diag, calc, recup] = await Promise.all([
        maisRecente('diagnosticos', filtro).catch(() => null),
        maisRecente('simulacoes_calculadora', filtro).catch(() => null),
        maisRecente('simulacoes_recuperador', filtro).catch(() => null),
      ])
      if (cancelado) return
      setDiagnostico(normalizarDiagnostico(diag))
      setCalculadora(normalizarCalculadora(calc))
      setRecuperador(normalizarRecuperador(recup))
      setCarregando(false)
    }

    carregar()
    return () => {
      cancelado = true
    }
  }, [clienteId, cnpj])

  return { diagnostico, calculadora, recuperador, carregando }
}

// ============================================================
// PEÇAS DE UI
// ============================================================

function LinhaDado({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-2 text-sm">
      <span className="text-muted-foreground">{rotulo}</span>
      <span className="font-semibold text-[#07132B] text-right">{valor}</span>
    </div>
  )
}

function BotaoVerCompleta({ to }: { to: string }) {
  return (
    <Link
      to={to}
      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#07132B] underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      Ver simulação completa
      <ExternalLink className="h-3 w-3" aria-hidden="true" />
    </Link>
  )
}

function BlocoEstadoVazio({
  titulo,
  descricao,
  rota,
  textoBotao,
}: {
  titulo: string
  descricao: string
  rota: string
  textoBotao: string
}) {
  return (
    <Card className="flex-1 border-dashed">
      <CardContent className="py-6">
        <h4 className="font-semibold text-[#07132B]">{titulo}</h4>
        <p className="mt-1 text-sm text-muted-foreground">{descricao}</p>
        <Link
          to={rota}
          className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#07132B] text-[#D4AF37]"
        >
          {textoBotao}
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </CardContent>
    </Card>
  )
}

// ============================================================
// COMPONENTE PRINCIPAL
// ============================================================

export interface Sintese360Props {
  clienteId: string | null
  cnpj?: string | null
  nomeCliente?: string
  /** Dados já carregados pela página — quando informados, a aba não busca de novo. */
  diagnostico?: DiagnosticoParaSintese | null
  calculadora?: SimulacaoCalculadoraParaSintese | null
  recuperador?: SimulacaoRecuperadorParaSintese | null
}

export function Sintese360({
  clienteId,
  cnpj,
  nomeCliente,
  diagnostico: diagProp,
  calculadora: calcProp,
  recuperador: recProp,
}: Sintese360Props) {
  // Props "definidas" = a página já carregou (ou é um snapshot arquivado):
  // usa só elas, sem re-buscar. Props AUSENTES (undefined) = aba standalone.
  const usaProps = diagProp !== undefined || calcProp !== undefined || recProp !== undefined
  const interno = useSintese360(usaProps ? null : clienteId, usaProps ? null : cnpj)
  const diagnostico = usaProps ? (diagProp ?? null) : interno.diagnostico
  const calculadora = usaProps ? (calcProp ?? null) : interno.calculadora
  const recuperador = usaProps ? (recProp ?? null) : interno.recuperador
  const carregando = usaProps ? false : interno.carregando

  const fraseSintese = useMemo(() => {
    const nome = nomeCliente || 'Este cliente'
    const partes: string[] = []
    if (diagnostico?.regime_recomendado) {
      partes.push(`${nome} no regime ${diagnostico.regime_recomendado}`)
    }
    if (calculadora?.economia_anual && calculadora.economia_anual > 0) {
      partes.push(`economia projetada de ${formatarMoeda(calculadora.economia_anual)} na reforma`)
    }
    if (
      recuperador?.total_recuperavel_conservador &&
      recuperador.total_recuperavel_conservador > 0
    ) {
      partes.push(
        `${formatarMoeda(recuperador.total_recuperavel_conservador)} em créditos não aproveitados hoje`,
      )
    }
    if (partes.length === 0) return null
    // Junta: "Cliente X no regime Y: economia... + créditos..."
    return `${partes[0]}: ${partes.slice(1).join(' + ')}`
  }, [nomeCliente, diagnostico, calculadora, recuperador])

  if (carregando) {
    return (
      <div className="bg-white rounded-[24px] p-6 sm:p-10 border border-slate-200 shadow-xl space-y-4 animate-fade-in">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    )
  }

  const temAlgum = Boolean(diagnostico || calculadora || recuperador)

  return (
    <div className="bg-white rounded-[24px] p-6 sm:p-10 border border-slate-200 shadow-xl space-y-6 animate-fade-in">
      {/* Cabeçalho da aba */}
      <div className="pb-4 border-b border-slate-200">
        <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-extrabold uppercase bg-[#07132B] text-[#D4AF37] border border-[#D4AF37]/30 inline-block mb-1">
          SÍNTESE 360° • CONSOLIDADO
        </span>
        <h2 className="text-2xl font-heading font-black text-[#07132B]">
          Síntese 360° {nomeCliente ? `— ${nomeCliente}` : ''}
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Um diagnóstico único reunindo o relevante de três ferramentas: Diagnóstico 360°,
          Calculadora IBS/CBS e Recuperador de Créditos.
        </p>
      </div>

      {/* FRASE-SÍNTESE em caixa destacada */}
      {temAlgum && (
        <div className="p-5 rounded-xl bg-[#07132B] text-white" role="status" aria-live="polite">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            <span className="text-xs font-mono font-extrabold uppercase text-[#D4AF37]">
              Conclusão
            </span>
          </div>
          <p className="mt-2 text-base font-medium leading-relaxed">
            {fraseSintese ??
              'Dados insuficientes para uma síntese completa — complete as ferramentas abaixo.'}
          </p>
        </div>
      )}

      {/* GRID DE BLOCOS */}
      <div className="grid gap-5 md:grid-cols-3">
        {/* BLOCO 1 — Diagnóstico 360° (perfil e regime) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Landmark className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            <h3 className="font-semibold text-[#07132B]">Perfil e regime</h3>
          </div>
          {diagnostico ? (
            <Card className="flex-1">
              <CardContent className="p-4 space-y-2.5">
                <LinhaDado
                  rotulo="Regime recomendado"
                  valor={diagnostico.regime_recomendado ?? '—'}
                />
                <LinhaDado
                  rotulo="Carga atual"
                  valor={
                    diagnostico.cargaAtual != null ? formatarMoeda(diagnostico.cargaAtual) : '—'
                  }
                />
                <LinhaDado
                  rotulo="Carga na reforma"
                  valor={diagnostico.cargaNova != null ? formatarMoeda(diagnostico.cargaNova) : '—'}
                />
                <LinhaDado
                  rotulo="Economia anual"
                  valor={
                    diagnostico.economia_anual != null
                      ? formatarMoeda(diagnostico.economia_anual)
                      : '—'
                  }
                />
                <BotaoVerCompleta to="/diagnostico-360" />
                <p className="text-[11px] text-muted-foreground">
                  Fonte: Diagnóstico 360°
                  {dataCurta(diagnostico.created) ? ` (${dataCurta(diagnostico.created)})` : ''}
                </p>
              </CardContent>
            </Card>
          ) : (
            <BlocoEstadoVazio
              titulo="Sem diagnóstico 360°"
              descricao="Rode o Diagnóstico 360° para este cliente para incluir regime recomendado, carga por regime e economia anual."
              rota="/diagnostico-360"
              textoBotao="Rodar diagnóstico 360°"
            />
          )}
        </div>

        {/* BLOCO 2 — Transição IBS/CBS (Calculadora) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Calculator className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            <h3 className="font-semibold text-[#07132B]">Transição IBS/CBS</h3>
          </div>
          {calculadora ? (
            <Card className="flex-1">
              <CardContent className="p-4 space-y-2.5">
                <LinhaDado
                  rotulo="Alíquota efetiva"
                  valor={
                    calculadora.aliquota_efetiva != null
                      ? `${calculadora.aliquota_efetiva.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
                      : '—'
                  }
                />
                <LinhaDado
                  rotulo="IBS/CBS"
                  valor={calculadora.ibs != null ? formatarMoeda(calculadora.ibs) : '—'}
                />
                <LinhaDado
                  rotulo="Economia projetada"
                  valor={
                    calculadora.economia_anual != null
                      ? formatarMoeda(calculadora.economia_anual)
                      : '—'
                  }
                />
                <LinhaDado
                  rotulo="Regime recomendado"
                  valor={calculadora.regime_recomendado ?? '—'}
                />
                <BotaoVerCompleta to="/calculadora-ibs-cbs" />
                <p className="text-[11px] text-muted-foreground">
                  Fonte: Calculadora IBS/CBS
                  {calculadora.ano_base != null ? ` — ano-base ${calculadora.ano_base}` : ''}
                  {dataCurta(calculadora.created) ? ` (${dataCurta(calculadora.created)})` : ''}
                </p>
              </CardContent>
            </Card>
          ) : (
            <BlocoEstadoVazio
              titulo="Sem simulação da Calculadora"
              descricao="Rode a Calculadora IBS/CBS para este cliente para incluir alíquota efetiva, IBS/CBS e a economia projetada."
              rota="/calculadora-ibs-cbs"
              textoBotao="Rodar calculadora IBS/CBS"
            />
          )}
        </div>

        {/* BLOCO 3 — Créditos à vista (Recuperador) */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <BadgeDollarSign className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            <h3 className="font-semibold text-[#07132B]">Créditos à vista</h3>
          </div>
          {recuperador ? (
            <Card className="flex-1">
              <CardContent className="p-4 space-y-2.5">
                <LinhaDado
                  rotulo="Total integral"
                  valor={
                    recuperador.total_recuperavel_integral != null
                      ? formatarMoeda(recuperador.total_recuperavel_integral)
                      : '—'
                  }
                />
                <LinhaDado
                  rotulo="Total conservador (honesto)"
                  valor={
                    recuperador.total_recuperavel_conservador != null
                      ? formatarMoeda(recuperador.total_recuperavel_conservador)
                      : '—'
                  }
                />
                {recuperador.total_pis_cofins != null && recuperador.total_pis_cofins > 0 && (
                  <LinhaDado
                    rotulo="PIS/Cofins"
                    valor={formatarMoeda(recuperador.total_pis_cofins)}
                  />
                )}
                {recuperador.total_folha != null && recuperador.total_folha > 0 && (
                  <LinhaDado rotulo="Folha" valor={formatarMoeda(recuperador.total_folha)} />
                )}
                <BotaoVerCompleta to="/recuperador-creditos" />
                <p className="text-[11px] text-muted-foreground">
                  Fonte: Recuperador de Créditos
                  {dataCurta(recuperador.created) ? ` (${dataCurta(recuperador.created)})` : ''}
                </p>
              </CardContent>
            </Card>
          ) : (
            <BlocoEstadoVazio
              titulo="Sem simulação do Recuperador"
              descricao="Rode o Recuperador de Créditos para este cliente para incluir os créditos recuperáveis (integral e conservador)."
              rota="/recuperador-creditos"
              textoBotao="Rodar recuperador de créditos"
            />
          )}
        </div>
      </div>

      {/* NOTA RODAPÉ */}
      <p className="text-[11px] text-muted-foreground">
        A síntese considera a simulação mais recente de cada ferramenta vinculada a este cliente. O
        cenário conservador (jurisprudência pacificada) é o número honesto de recuperação.
      </p>
    </div>
  )
}
