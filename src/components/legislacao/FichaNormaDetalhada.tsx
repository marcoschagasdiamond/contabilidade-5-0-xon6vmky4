import React, { useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import SecaoComentarioNorma, {
  resolverUrlOficial as resolverUrlOficialBase,
  ehRotaInternaApp,
} from '@/components/legislacao/SecaoComentarioNorma'
import { derivarChaveNorma } from '@/services/explicadorLegislacao'

export interface NormaParaFicha {
  id?: string
  titulo: string
  tipo?: string
  numero?: string
  ano?: number | string
  orgao?: string
  dataPublicacao?: string
  dataJulgamento?: string
  tributo?: string
  ementa: string
  linkOficial: string
}

interface Props {
  norma: NormaParaFicha | null
  aberto: boolean
  onFechar: () => void
}

/** Resolve a URL oficial: absoluta e válida, relativa resolvível, ou vazio (link indisponível). */
export function resolverUrlNorma(url: string, orgao: string): string {
  const bruta = (url || '').trim()
  if (!bruta || bruta === 'null' || bruta === 'undefined') return ''
  // Rota interna do app (ex. link_acao '/legislacao', '/recuperador-creditos'):
  // link oficial indisponível — nunca resolver contra domínio externo (link falso).
  if (ehRotaInternaApp(bruta)) return ''
  try {
    const u = new URL(bruta)
    // Domínios placeholder/vazios tratados como indisponíveis
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return ''
    return u.toString()
  } catch {
    /* relativa ou inválida — o resolver base resolve contra o domínio do órgão */
  }
  return resolverUrlOficialBase(bruta, orgao)
}

/**
 * Ficha detalhada da norma (Dialog): tipo, número, ano, órgão/fonte, data e ementa integral.
 * Link oficial em nova aba quando válido; aviso claro (sem link morto) quando vazio/quebrado.
 */
export default function FichaNormaDetalhada({ norma, aberto, onFechar }: Props) {
  const [avisoCopiado, setAvisoCopiado] = useState(false)

  if (!norma) return null

  const urlOficial = resolverUrlNorma(norma.linkOficial, norma.orgao || '')
  const referenciaCompleta = [
    norma.tipo || 'Norma',
    norma.numero || '',
    norma.ano ? `nº ${norma.ano}` : '',
    norma.orgao || '',
  ]
    .filter(Boolean)
    .join(' • ')

  const dataExibicao = norma.dataPublicacao || norma.dataJulgamento || ''

  const copiarReferencia = async () => {
    try {
      await navigator.clipboard.writeText(referenciaCompleta)
      setAvisoCopiado(true)
      setTimeout(() => setAvisoCopiado(false), 2000)
    } catch {
      /* clipboard indisponível — aviso simples já está na tela */
    }
  }

  return (
    <Dialog open={aberto} onOpenChange={(o) => !o && onFechar()}>
      <DialogContent className="max-w-2xl max-h-[85dvh] overflow-y-auto bg-white text-slate-800 border-2 border-[#D4AF37]/60 shadow-2xl">
        <DialogHeader className="space-y-1.5 pb-3 border-b border-slate-200">
          <span className="inline-block w-fit px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-[#07132B] text-[#D4AF37]">
            Ficha da Norma • {norma.tipo || 'Norma'}
          </span>
          <DialogTitle className="font-heading font-extrabold text-lg sm:text-xl text-[#07132B] leading-snug text-left">
            {norma.titulo}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 text-left">
            Dados oficiais completos do ato normativo registrado no Radar Tributário.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-1">
          {/* Campos: tipo, número, ano, órgão, data, tributo */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            {[
              { rotulo: 'Tipo', valor: norma.tipo || '—' },
              { rotulo: 'Número', valor: norma.numero || '—' },
              { rotulo: 'Ano', valor: norma.ano ? String(norma.ano) : '—' },
              { rotulo: 'Órgão / Fonte de origem', valor: norma.orgao || '—' },
              { rotulo: 'Data', valor: dataExibicao || '—' },
              { rotulo: 'Tributo', valor: norma.tributo || '—' },
            ].map((campo) => (
              <div
                key={campo.rotulo}
                className="p-2.5 rounded-lg bg-slate-50 border border-slate-200"
              >
                <span className="block text-[10px] font-mono uppercase font-bold text-slate-500 mb-0.5">
                  {campo.rotulo}
                </span>
                <span className="text-[#07132B] font-semibold break-words">{campo.valor}</span>
              </div>
            ))}
          </div>

          {/* Ementa integral — texto legível, quebra de linha preservada */}
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="block text-[10px] font-mono uppercase font-bold text-slate-500 mb-1.5">
              Ementa integral
            </span>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
              {norma.ementa || 'Sem ementa registrada para esta norma na fonte de captura.'}
            </p>
          </div>

          {/* Link oficial — ou aviso claro quando vazio/quebrado (nunca link morto) */}
          {urlOficial ? (
            <div className="pt-1">
              <a
                href={urlOficial}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 font-heading font-bold text-xs h-10 px-4 rounded-xl bg-[#07132B] hover:bg-[#0A1A38] text-[#D4AF37] border border-[#D4AF37]/40 transition-all shadow-sm"
              >
                Abrir norma oficial
                <span className="sr-only">(abre em nova aba)</span>
              </a>
              <p className="mt-1.5 text-[10px] font-mono text-slate-400 break-all">{urlOficial}</p>
            </div>
          ) : (
            <div
              role="note"
              className="p-3.5 rounded-lg bg-amber-50 border border-amber-300 text-amber-900 space-y-1.5"
            >
              <p className="text-xs font-bold uppercase tracking-wide">
                Link oficial indisponível para esta norma
              </p>
              <p className="text-xs leading-relaxed">
                O link para o texto integral não foi registrado (ou está inválido) na fonte de
                captura. Para localizar manualmente, busque por{' '}
                <span className="font-semibold">{referenciaCompleta}</span> no site do{' '}
                <span className="font-semibold">{norma.orgao || 'órgão de origem'}</span>.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={copiarReferencia}
                className="h-7 text-[11px] border-amber-400 text-amber-900 hover:bg-amber-100"
              >
                {avisoCopiado ? 'Referência copiada ✓' : 'Copiar referência para busca'}
              </Button>
            </div>
          )}

          {/* Análise da norma: comentário (o que mudou, impacto por setor, orientações de
              ajuste) e comparativo antes/depois — ficha institucional seedada (0091) para as
              normas regulamentadoras da CBS/IBS + comentários do próprio escritório. */}
          <div className="pt-3 border-t border-slate-200">
            <SecaoComentarioNorma
              norma={{
                titulo: norma.titulo,
                tipo: norma.tipo || 'Norma',
                numero: norma.numero || '',
                ano: norma.ano || '',
                orgao: norma.orgao || '',
                ementa: norma.ementa,
                linkOficial: norma.linkOficial,
              }}
              chaveNorma={derivarChaveNorma({
                titulo: norma.titulo,
                numero: norma.numero,
                ano: norma.ano,
                tributo: norma.tributo,
              })}
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
