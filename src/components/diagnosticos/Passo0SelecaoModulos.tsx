import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { MODULOS_PASSO0, type IdModuloPasso0 } from '@/lib/relatorioCompleto360'

interface Props {
  modulos: IdModuloPasso0[]
  aoAlternar: (id: IdModuloPasso0, marcado: boolean) => void
  aoConfirmar: () => void
}

/**
 * PASSO 0 do Relatório Completo 360°: escolha dos módulos que entram no
 * diagnóstico antes de rodá-lo. Aparece no topo da aba "Dossiê Consolidado
 * Completo" e persiste em localStorage (padrão do projeto).
 */
export function Passo0SelecaoModulos({ modulos, aoAlternar, aoConfirmar }: Props) {
  return (
    <section
      aria-labelledby="passo0-titulo"
      className="bg-white rounded-2xl p-6 border border-[#D4AF37]/40 shadow-md space-y-4"
    >
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <span className="text-[11px] font-mono font-extrabold uppercase tracking-wider text-[#D4AF37] block">
            Passo 0 — Antes de rodar o diagnóstico
          </span>
          <h3 id="passo0-titulo" className="text-lg font-heading font-black text-[#07132B]">
            Escolha o que entra no diagnóstico
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Os módulos desmarcados ficam de fora desta rodada: o relatório os exibe como
            <strong className="text-slate-700"> “não incluído/pendente”</strong>, nunca com valores
            zerados. Você pode mudar esta seleção a qualquer momento.
          </p>
        </div>
        <Button
          type="button"
          onClick={aoConfirmar}
          className="bg-[#07132B] text-[#D4AF37] hover:bg-[#0c1f44] font-heading font-bold text-xs"
        >
          Confirmar seleção
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {MODULOS_PASSO0.map((m) => {
          const marcado = modulos.includes(m.id)
          const idCb = `passo0-${m.id}`
          return (
            <label
              key={m.id}
              htmlFor={idCb}
              className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-colors ${
                marcado
                  ? 'border-[#D4AF37]/60 bg-amber-50/50'
                  : 'border-slate-200 bg-slate-50/60 hover:border-slate-300'
              }`}
            >
              <Checkbox
                id={idCb}
                checked={modulos.includes(m.id)}
                onCheckedChange={(v) => aoAlternar(m.id, v === true)}
              />
              <span className="text-sm font-semibold text-slate-800 leading-snug">{m.rotulo}</span>
            </label>
          )
        })}
      </div>
    </section>
  )
}
