import { useEffect, useRef } from 'react'
import { X, ShieldAlert } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { CasoReforma } from '@/types/casoReforma'
import { notaAtualizacaoCaso } from '@/types/casoReforma'
import { rotuloTipoImpacto, corPrioridade } from '@/lib/casosReformaVisual'

interface Props {
  caso: CasoReforma | null
  onClose: () => void
}

/**
 * Modal de detalhe do caso (rota /reforma-tributaria/casos).
 * Foco vai para o painel ao abrir, fecha em Escape e devolve o foco ao fechar.
 */
export default function DetalheCasoModal({ caso, onClose }: Props) {
  const refPainel = useRef<HTMLDivElement>(null)
  const refGatilho = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!caso) return
    refGatilho.current = document.activeElement as HTMLElement | null
    refPainel.current?.focus()
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', aoTeclar)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = ''
      refGatilho.current?.focus()
    }
  }, [caso, onClose])

  if (!caso) return null
  const nota = notaAtualizacaoCaso(caso.id_caso)

  const secoes: Array<{ titulo: string; texto: string }> = [
    { titulo: 'Situação', texto: caso.situacao },
    { titulo: 'Questão central', texto: caso.questao_central },
    { titulo: 'Tratamento / Entendimento', texto: caso.tratamento_entendimento },
    { titulo: 'Fundamentação normativa', texto: caso.fundamentacao_normativa },
    { titulo: 'Ação necessária', texto: caso.acao_necessaria },
    { titulo: 'Observações / Lacunas', texto: caso.observacoes_lacunas },
  ].filter((s) => s.texto)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 motion-safe:animate-in motion-safe:fade-in-0"
      onClick={onClose}
      role="presentation"
    >
      <div
        ref={refPainel}
        role="dialog"
        aria-modal="true"
        aria-label={`Caso ${caso.id_caso}: ${caso.titulo}`}
        tabIndex={-1}
        className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[85dvh] overflow-y-auto outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-100 p-5 flex items-start justify-between gap-4 rounded-t-2xl">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Badge variant="outline" className="font-mono text-[10px]">
                {caso.id_caso}
              </Badge>
              <Badge className={`text-[10px] ${corPrioridade(caso.prioridade)}`}>
                {caso.prioridade || 'P3'}
              </Badge>
              <Badge variant="outline" className="text-[10px]">
                {rotuloTipoImpacto(caso.tipo_impacto || 'misto')}
              </Badge>
            </div>
            <h2 className="text-lg font-bold text-[#07132B] leading-snug">{caso.titulo}</h2>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Fechar detalhe do caso"
            className="shrink-0"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-5 space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {caso.regime_contribuinte && (
              <Badge variant="secondary">{caso.regime_contribuinte}</Badge>
            )}
            {caso.setor && <Badge variant="secondary">{caso.setor}</Badge>}
            {caso.bloco_tematico && <Badge variant="secondary">{caso.bloco_tematico}</Badge>}
            {caso.tributos_afetados && <Badge variant="outline">{caso.tributos_afetados}</Badge>}
            {caso.tipo_operacao && <Badge variant="outline">{caso.tipo_operacao}</Badge>}
          </div>

          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="rounded-lg bg-slate-50 p-2">
              <span className="block font-bold text-[#07132B]">{caso.impacto || '—'}</span>
              <span className="text-slate-500">Impacto</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <span className="block font-bold text-[#07132B]">{caso.risco || '—'}</span>
              <span className="text-slate-500">Risco</span>
            </div>
            <div className="rounded-lg bg-slate-50 p-2">
              <span className="block font-bold text-[#07132B]">{caso.esforco || '—'}</span>
              <span className="text-slate-500">Esforço</span>
            </div>
          </div>

          {nota && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
              <p className="text-xs font-black uppercase tracking-wide text-amber-700 flex items-center gap-1.5 mb-1">
                <ShieldAlert className="w-3.5 h-3.5" />
                {nota.titulo}
              </p>
              <p className="text-sm text-amber-900 leading-relaxed">{nota.texto}</p>
            </div>
          )}

          {secoes.map((s) => (
            <section key={s.titulo}>
              <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 mb-1">
                {s.titulo}
              </h3>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {s.texto}
              </p>
            </section>
          ))}

          <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 border-t border-slate-100 pt-3">
            {caso.area_responsavel && (
              <p>
                <span className="font-bold text-slate-500">Área responsável:</span>{' '}
                {caso.area_responsavel}
              </p>
            )}
            {caso.prazo && (
              <p>
                <span className="font-bold text-slate-500">Prazo:</span> {caso.prazo}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
