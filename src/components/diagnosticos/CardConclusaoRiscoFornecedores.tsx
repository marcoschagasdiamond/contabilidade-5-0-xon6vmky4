/**
 * Card "Conclusão de Risco" da Análise de Fornecedores (Etapa 06).
 *
 * Renderiza a saída de calcularConclusaoRiscoFornecedores: nível com cor
 * (Baixo/Médio/Alto), % das compras sem crédito, R$/ano em risco, concentração
 * do maior fornecedor e recomendações com os 2 maiores sem crédito. Sem dados
 * suficientes mostra aviso honesto — nunca risco falso nem R$ 0.
 */
import { AlertTriangle, ShieldCheck, TrendingUp } from 'lucide-react'
import { type ConclusaoRiscoFornecedores } from '@/lib/conclusaoRiscoFornecedores'

const fmtBrl = (v: number) =>
  v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const CORES_NIVEL: Record<
  ConclusaoRiscoFornecedores['nivel'],
  { chip: string; valor: string; borda: string; fundo: string }
> = {
  baixo: {
    chip: 'bg-emerald-100 text-emerald-800 border border-emerald-300',
    valor: 'text-emerald-700',
    borda: 'border-emerald-200',
    fundo: 'bg-emerald-50',
  },
  medio: {
    chip: 'bg-amber-100 text-amber-800 border border-amber-300',
    valor: 'text-amber-700',
    borda: 'border-amber-200',
    fundo: 'bg-amber-50',
  },
  alto: {
    chip: 'bg-rose-100 text-rose-800 border border-rose-300',
    valor: 'text-rose-700',
    borda: 'border-rose-200',
    fundo: 'bg-rose-50',
  },
}

export function CardConclusaoRiscoFornecedores({
  conclusao,
  totalFornecedoresCarteira,
  carregando,
}: {
  conclusao: ConclusaoRiscoFornecedores | null
  totalFornecedoresCarteira: number
  carregando: boolean
}) {
  // Estado vazio honesto: sem carteira, sem cálculo, sem risco falso.
  if (carregando) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm animate-pulse">
        <div className="h-4 w-56 bg-slate-200 rounded mb-3" />
        <div className="h-10 w-40 bg-slate-200 rounded mb-4" />
        <div className="h-16 bg-slate-100 rounded" />
      </div>
    )
  }

  if (!conclusao) {
    return (
      <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-base font-heading font-extrabold text-slate-900">
              Conclusão de Risco — dados insuficientes
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {totalFornecedoresCarteira === 0
                ? 'Nenhum fornecedor cadastrado ainda. Adicione ou importe a carteira com regime tributário e volume de compras para que a conclusão de risco seja calculada a partir de dados reais.'
                : 'Poucos fornecedores analisados: a carteira não tem volume de compras informado (ou está zerada), então não há base para estimar risco — nenhum valor de R$ é exibido para não induzir conclusão falsa.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const cor = CORES_NIVEL[conclusao.nivel]

  return (
    <div
      className={`rounded-2xl border-2 p-6 shadow-sm space-y-4 ${cor.borda} bg-white`}
      role="region"
      aria-label="Conclusão de risco da análise de fornecedores"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
        <div>
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
            Fechamento da Etapa 06 • Visão Consolidada
          </span>
          <h2 className="text-lg font-heading font-extrabold text-slate-900">
            Conclusão de Risco da Carteira de Fornecedores
          </h2>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wide self-start sm:self-auto ${cor.chip}`}
        >
          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
          Risco {conclusao.rotuloNivel}
        </span>
      </div>

      <p className="text-sm text-slate-700 leading-relaxed">{conclusao.frase}</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className={`p-4 rounded-xl border space-y-1 ${cor.fundo} ${cor.borda}`}>
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Compras sem crédito
          </span>
          <p className={`text-xl font-heading font-black font-mono ${cor.valor}`}>
            {conclusao.metricas.pctComprasSemCredito.toFixed(1)}%
          </p>
          <p className="text-[11px] text-slate-500">
            {conclusao.metricas.fornecedoresSemCredito} de {conclusao.metricas.totalFornecedores}{' '}
            fornecedores
          </p>
        </div>
        <div className={`p-4 rounded-xl border space-y-1 ${cor.fundo} ${cor.borda}`}>
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Compras em risco (R$/ano)
          </span>
          <p className={`text-xl font-heading font-black font-mono ${cor.valor}`}>
            R$ {fmtBrl(conclusao.metricas.valorAnualEmRisco)}
          </p>
          <p className="text-[11px] text-slate-500">
            Volume com fornecedores sem crédito na entrada
          </p>
        </div>
        <div className={`p-4 rounded-xl border space-y-1 ${cor.fundo} ${cor.borda}`}>
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Crédito perdido no ano
          </span>
          <p className={`text-xl font-heading font-black font-mono ${cor.valor}`}>
            R$ {fmtBrl(conclusao.metricas.creditoPerdidoAno)}
          </p>
          <p className="text-[11px] text-slate-500">Soma do desvio contra o regime regular</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Concentração do maior fornecedor
          </span>
          <p className="text-sm font-bold text-slate-800">
            {conclusao.metricas.maiorFornecedorNome} —{' '}
            {conclusao.metricas.maiorFornecedorPct.toFixed(1)}% das compras
          </p>
          {conclusao.metricas.concentracaoAlta && (
            <p className="text-[11px] font-semibold text-amber-700">
              Concentração alta: diversificação recomendada
            </p>
          )}
        </div>
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
          <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
            Economia potencial (2 maiores sem crédito)
          </span>
          <p className="text-sm font-bold text-emerald-700 inline-flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
            R$ {fmtBrl(conclusao.metricas.economiaPotencialTop2)}
          </p>
        </div>
      </div>

      {conclusao.recomendacoes.length > 0 && (
        <div className="space-y-2">
          <span className="text-xs font-bold text-[#D4AF37] uppercase tracking-wider block">
            Recomendações
          </span>
          <ul className="space-y-1.5">
            {conclusao.recomendacoes.map((rec, idx) => (
              <li key={idx} className="flex items-start gap-2 text-xs text-slate-700">
                <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] shrink-0 mt-1.5" />
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
