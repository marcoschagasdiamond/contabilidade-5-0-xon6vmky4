/**
 * Seção de prazos e janelas de opção — Simples na Reforma 2027 (Parte 2).
 *
 * Cards expansíveis com as datas centrais da decisão (janela de opção
 * setembro–março, cancelamento, vigência das regras), cada uma com marca de
 * confiança no padrão Radar/Legislação: CONFIRMADO / SECUNDÁRIO / VALIDAR.
 * Conteúdo estático e institucional (datas de norma), sem back-end.
 */

import { useState } from 'react'
import { CalendarClock, ChevronDown } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type MarcaPrazo = 'CONFIRMADO' | 'SECUNDÁRIO' | 'VALIDAR'

interface PrazoItem {
  titulo: string
  descricao: string
  marca: MarcaPrazo
  fonteLegal: string
  observacao?: string
}

const PRAZOS: PrazoItem[] = [
  {
    titulo: 'Vigência das regras de 2027–2028',
    descricao:
      'As novas tabelas e a partilha do DAS (CBS 15,33% e IBS 0,17%) valem para os anos-calendário de 2027 e 2028. A partir de 2029 o ISS sai integralmente do Simples e a tabela volta a ser redefinida.',
    marca: 'CONFIRMADO',
    fonteLegal: 'Res. CGSN 196/2026; art. 36 da LC 214/2025',
  },
  {
    titulo: 'Janela de opção pelo art. 22-A (CBS/IBS por fora)',
    descricao:
      'A opção pela apuração por fora das parcelas de CBS/IBS é feita na janela anual do Simples: setembro a março, valendo a partir do ano seguinte (set/2026 → 2027).',
    marca: 'CONFIRMADO',
    fonteLegal:
      'art. 22-A da Res. CGSN 140/2018 (redação Res. CGSN 196/2026); art. 23 da LC 123/2006',
    observacao:
      'Confirme no PGDAS-D a rubrica específica da opção de 2026 — o layout de habilitação pode ser publicado em ato complementar da Receita.',
  },
  {
    titulo: 'Cancelamento da opção',
    descricao:
      'O cancelamento segue o prazo geral do Simples: até o último dia útil de março, com efeito a partir de 1º de janeiro do ano seguinte.',
    marca: 'SECUNDÁRIO',
    fonteLegal: 'art. 23 da LC 123/2006 (prazo geral de opção/desistência)',
    observacao:
      'Marque como SECUNDÁRIO porque o ato específico da CGSN pode prever janela própria para desistir do art. 22-A sem esperar o ciclo geral.',
  },
  {
    titulo: 'Saída da empresa de crescer — enquadramento 2027',
    descricao:
      'Empresas que estourarem o sublimite ou o teto em 2026 precisam planejar a saída até a janela de setembro–março para trocar de regime a partir de 2027 sem lacuna de recolhimento.',
    marca: 'VALIDAR',
    fonteLegal: 'art. 3º da LC 123/2006 (sublimites); LC 214/2025 (transição)',
    observacao:
      'A regra de desenquadramento automático x comunicação obrigatória para o ano de 2027 ainda precisa de confirmação em ato específico.',
  },
]

function CardPrazo({ prazo }: { prazo: PrazoItem }) {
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
            <span className="text-sm font-bold text-[#07132B]">{prazo.titulo}</span>
            {prazo.marca === 'CONFIRMADO' && (
              <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-100">
                CONFIRMADO
              </Badge>
            )}
            {prazo.marca === 'SECUNDÁRIO' && (
              <Badge className="bg-sky-100 text-sky-800 border border-sky-300 hover:bg-sky-100">
                SECUNDÁRIO
              </Badge>
            )}
            {prazo.marca === 'VALIDAR' && (
              <Badge className="bg-amber-100 text-amber-800 border border-amber-300 hover:bg-amber-100">
                VALIDAR
              </Badge>
            )}
          </div>
          <p className="text-xs text-slate-600 mt-1 leading-relaxed">{prazo.descricao}</p>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-slate-400 shrink-0 motion-safe:transition-transform ${aberto ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {aberto && (
        <div className="px-3.5 pb-3.5 space-y-2 border-t border-slate-100 pt-2.5">
          {prazo.observacao && (
            <p className="text-xs text-amber-700 leading-relaxed">{prazo.observacao}</p>
          )}
          <p className="text-[11px] text-slate-500 font-semibold">
            Fonte legal: {prazo.fonteLegal}
          </p>
        </div>
      )}
    </li>
  )
}

export default function PrazosOpcaoSimples() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-bold text-[#07132B] flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
          Prazos e janelas de opção
        </CardTitle>
        <p className="text-xs text-slate-500">
          Datas que definem quando a decisão vale — toque na linha para ver observação e fonte
          legal. Marcas de confiança: CONFIRMADO (texto expresso da norma) · SECUNDÁRIO (deduzido do
          regime geral) · VALIDAR (confirmar em ato complementar).
        </p>
      </CardHeader>
      <CardContent>
        <ol className="space-y-2" aria-label="Prazos e janelas de opção">
          {PRAZOS.map((p) => (
            <CardPrazo key={p.titulo} prazo={p} />
          ))}
        </ol>
      </CardContent>
    </Card>
  )
}
