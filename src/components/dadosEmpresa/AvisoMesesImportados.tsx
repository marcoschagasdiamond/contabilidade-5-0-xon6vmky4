// Aviso dinâmico de precisão por meses importados — versão compacta exibida no
// TOPO da aba única "Documentos Fiscais" (viva também quando a sub-aba Notas
// Fiscais está selecionada). A mesma lógica vive dentro de
// SecaoImportacaoDocumentosFiscais para o bloco de importação; aqui reaproveita
// extrairUltimoValorMonetario para não duplicar a regra.

import { Info, CheckCircle2, Clock } from 'lucide-react'
import type { RegistroHistoricoVinculo } from '@/lib/historicoVinculos'
import type { DadosEmpresaPerfil } from '@/types/dadosEmpresa'
import { extrairUltimoValorMonetario } from '@/components/dadosEmpresa/SecaoImportacaoDocumentosFiscais'

interface AvisoMesesImportadosProps {
  historicoFaturamento?: RegistroHistoricoVinculo[]
  /** Perfil atual — usado como fallback (1 período) quando há documento importado mas sem eventos no histórico */
  perfilAtual?: DadosEmpresaPerfil
  className?: string
}

export function AvisoMesesImportados({
  historicoFaturamento = [],
  perfilAtual,
  className = '',
}: AvisoMesesImportadosProps) {
  const eventosFaturamento = (historicoFaturamento || [])
    .filter(
      (r) => r.acao === 'faturamento_importado' || r.acao === 'faturamento_importado_planilha',
    )
    .slice()
    .sort((a, b) => (a.data < b.data ? -1 : 1))

  const totalMesesImportados =
    eventosFaturamento.length > 0
      ? eventosFaturamento.length
      : perfilAtual?.documentoFiscalImportado
        ? 1
        : 0

  if (totalMesesImportados === 0) {
    return (
      <div
        className={`p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs ${className}`}
      >
        <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-slate-600 leading-relaxed text-[11px]">
          Nenhum período importado ainda. Importe o primeiro mês (SPED, Balancete ou NF-e) para
          começar — quanto mais meses importados, mais precisa fica a análise.
        </p>
      </div>
    )
  }

  return (
    <div
      className={`p-3.5 rounded-xl border flex items-start gap-2.5 text-xs ${
        totalMesesImportados >= 12
          ? 'bg-emerald-50/80 border-emerald-200'
          : 'bg-amber-50/70 border-amber-200'
      } ${className}`}
    >
      {totalMesesImportados >= 12 ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
      ) : (
        <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
      )}
      <p
        className={`leading-relaxed text-[11px] ${
          totalMesesImportados >= 12 ? 'text-emerald-800' : 'text-amber-800'
        }`}
      >
        Você já importou{' '}
        <strong>
          {totalMesesImportados} {totalMesesImportados === 1 ? 'mês' : 'meses'}
        </strong>{' '}
        ({totalMesesImportados} {totalMesesImportados === 1 ? 'período' : 'períodos'}).{' '}
        {totalMesesImportados >= 12
          ? 'Precisão real atingida: a média reflete o período completo.'
          : 'Recomendado: 12 meses para precisão real.'}
      </p>
    </div>
  )
}

export default AvisoMesesImportados
