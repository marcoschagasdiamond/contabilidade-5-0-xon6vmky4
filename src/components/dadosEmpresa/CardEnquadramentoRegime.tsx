import { AlertTriangle, Ban, Building2, FileText, Info, TrendingUp } from 'lucide-react'
import { ANEXOS_SIMPLES_NACIONAL, type EnquadramentoRegime } from '@/lib/enquadramentoRegimeDados'

interface CardEnquadramentoRegimeProps {
  enquadramento: EnquadramentoRegime | null
}

/**
 * Card dinâmico de /dados-empresa: reage ao regime escolhido no select e mostra
 * o enquadramento do segmento (anexo provável, faixa de RBT12, Fator R, presunção,
 * alíquotas e avisos das vedações marcadas). Apenas orientativo.
 */
export function CardEnquadramentoRegime({ enquadramento }: CardEnquadramentoRegimeProps) {
  if (!enquadramento) return null

  const { titulo, resumo, faixaRbt12, fatorR, anexo, presuncao, impostos, avisos } = enquadramento

  return (
    <div className="rounded-xl border-2 border-[#07132B]/15 bg-gradient-to-br from-slate-50 via-white to-blue-50/40 p-5 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-lg bg-[#07132B] text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </span>
          <div>
            <h4 className="text-sm font-heading font-bold uppercase tracking-wider text-[#07132B]">
              Enquadramento do Regime
            </h4>
            <p className="text-xs text-slate-600 mt-0.5">{titulo}</p>
          </div>
        </div>
        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-600 uppercase shrink-0">
          Orientativo
        </span>
      </div>

      <p className="text-xs text-slate-700 leading-relaxed">{resumo}</p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {anexo && (
          <LinhaEnquadramento
            icone={<FileText className="w-4 h-4" />}
            titulo={anexo.titulo}
            texto={anexo.texto}
          />
        )}
        {faixaRbt12 && (
          <LinhaEnquadramento
            icone={<TrendingUp className="w-4 h-4" />}
            titulo={faixaRbt12.titulo}
            texto={faixaRbt12.texto}
          />
        )}
        {fatorR && (
          <LinhaEnquadramento
            icone={<TrendingUp className="w-4 h-4" />}
            titulo={fatorR.titulo}
            texto={fatorR.texto}
          />
        )}
        {presuncao && (
          <LinhaEnquadramento
            icone={<Info className="w-4 h-4" />}
            titulo={presuncao.titulo}
            texto={presuncao.texto}
          />
        )}
      </div>

      {impostos.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Tributos do regime
          </p>
          <div className="flex flex-wrap gap-1.5">
            {impostos.map((imposto) => (
              <span
                key={imposto}
                className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700"
              >
                {imposto}
              </span>
            ))}
          </div>
        </div>
      )}

      {avisos.length > 0 && (
        <div className="space-y-2">
          {avisos.map((aviso) => (
            <div
              key={aviso.titulo}
              className={`rounded-lg border p-3 flex items-start gap-2.5 ${
                aviso.nivel === 'erro' ? 'border-red-300 bg-red-50' : 'border-amber-300 bg-amber-50'
              }`}
            >
              {aviso.nivel === 'erro' ? (
                <Ban className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              )}
              <div className="text-xs leading-relaxed">
                <strong className={aviso.nivel === 'erro' ? 'text-red-800' : 'text-amber-800'}>
                  {aviso.titulo}.
                </strong>{' '}
                {aviso.texto}
                {aviso.vedacoes && aviso.vedacoes.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {aviso.vedacoes.map((v) => (
                      <span
                        key={v}
                        className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white border border-red-200 text-red-700"
                      >
                        {rotuloVedacao(v)}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <p className="text-[10px] text-slate-400 leading-relaxed">
        Referências: LC 123/2006 (Simples/MEI), Lei 9.718/98 (Presumido) e legislação do IRPJ/CSLL.
        {ANEXOS_SIMPLES_NACIONAL.length > 0 ? ' Alíquotas nominais iniciais por anexo.' : ''}
      </p>
    </div>
  )
}

function LinhaEnquadramento({
  icone,
  titulo,
  texto,
}: {
  icone: React.ReactNode
  titulo: string
  texto: string
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-3 flex items-start gap-2.5">
      <span className="text-[#07132B] shrink-0 mt-0.5">{icone}</span>
      <div className="min-w-0">
        <p className="text-xs font-bold text-[#07132B] leading-snug">{titulo}</p>
        <p className="text-[11px] text-slate-600 leading-relaxed mt-0.5">{texto}</p>
      </div>
    </div>
  )
}

/** Converte o id interno da vedação num rótulo curto legível. */
function rotuloVedacao(id: string): string {
  return id
    .replace(/^(inc\d+[a-z]?_|presumido_|mei_)/, '')
    .replace(/_/g, ' ')
    .trim()
}
