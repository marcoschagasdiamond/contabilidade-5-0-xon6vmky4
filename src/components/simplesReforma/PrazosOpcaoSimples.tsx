/**
 * Tabela viva de prazos do Simples na Reforma 2027 (Parte 2) — Fatias 1 e 2.
 *
 * Os 14 prazos (2026–2028) vêm da coleção `prazos_simples_reforma` (migração
 * 0117; traduções na 0118) via listarPrazos(), com marca de confiança, base
 * legal, link da fonte, status de vencimento computado por statusVencimento(),
 * a TRADUÇÃO C50 (explicação sem juridiquês, em linguagem de dono de negócio,
 * sob o "O que vale") e botão "Adicionar ao calendário" (.ics gerado no
 * navegador, só para prazos com data). Sem sessão (catálogo exige login,
 * padrão do projeto) ou com falha de rede, mostra aviso e nada de conteúdo de
 * mentira.
 *
 * Mesmo espírito visual da tabela do usuário: colunas Prazo / Quando / O que
 * vale / Base / Marca / Fonte. Mobile: colunas viram blocos empilhados por
 * prazo (grid de cards) — sem scroll horizontal.
 */

import { useEffect, useState } from 'react'
import { CalendarClock, CalendarPlus, ExternalLink, AlertTriangle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  listarPrazos,
  statusVencimento,
  type MarcaPrazo,
  type PrazoSimplesReforma,
  type StatusVencimentoInfo,
} from '@/services/prazosSimplesReforma'
import { baixarIcsPrazo, temDataParaIcs } from '@/lib/icsPrazo'

const ROTULO_MARCA: Record<MarcaPrazo, string> = {
  confirmado: 'CONFIRMADO',
  validar: 'VALIDAR',
  secundario: 'SECUNDÁRIO',
}

/** Paleta dos badges de marca — a mesma dos badges de memória de cálculo. */
function BadgeMarca({ marca }: { marca: MarcaPrazo }) {
  if (marca === 'confirmado') {
    return (
      <Badge className="bg-emerald-100 text-emerald-800 border border-emerald-300 hover:bg-emerald-100">
        {ROTULO_MARCA[marca]}
      </Badge>
    )
  }
  if (marca === 'validar') {
    return (
      <Badge className="bg-amber-100 text-amber-800 border border-amber-300 hover:bg-amber-100">
        {ROTULO_MARCA[marca]}
      </Badge>
    )
  }
  return (
    <Badge className="bg-yellow-100 text-yellow-800 border border-yellow-300 hover:bg-yellow-100">
      {ROTULO_MARCA[marca]}
    </Badge>
  )
}

/** Chip do status computado ("Encerra em X dias", "Aberto agora", ...). */
function ChipStatus({ info }: { info: StatusVencimentoInfo }) {
  const { status, diasRestantes } = info
  if (status === 'permanente') return null

  let texto = ''
  let classe = ''
  switch (status) {
    case 'aberto':
      texto = diasRestantes === undefined ? 'Aberto agora' : `Encerra em ${diasRestantes} dias`
      classe = 'bg-emerald-50 text-emerald-700 border-emerald-200'
      break
    case 'proximidade':
      texto = diasRestantes === 0 ? 'É hoje' : `Vence em ${diasRestantes} dias`
      classe = 'bg-amber-50 text-amber-700 border-amber-200'
      break
    case 'futuro':
      texto = `Começa em ${diasRestantes} dias`
      classe = 'bg-sky-50 text-sky-700 border-sky-200'
      break
    case 'agendado':
      texto = 'Agendado'
      classe = 'bg-slate-100 text-slate-600 border-slate-200'
      break
    case 'encerrado':
      texto = 'Encerrado'
      classe = 'bg-slate-100 text-slate-500 border-slate-200'
      break
  }
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${classe}`}
    >
      {texto}
    </span>
  )
}

/** Links da fonte: "Fonte" + "cópia" quando houver fonte_url_extra. */
function LinksFonte({ prazo }: { prazo: PrazoSimplesReforma }) {
  return (
    <span className="text-[11px] leading-relaxed">
      <a
        href={prazo.fonte_url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold text-[#1A365D] underline decoration-[#1A365D]/30 underline-offset-2 hover:decoration-[#1A365D]"
      >
        Fonte
        <ExternalLink className="ml-0.5 inline w-3 h-3 align-[-1px]" aria-hidden="true" />
        <span className="sr-only"> (abre em nova aba)</span>
      </a>
      <span className="text-slate-400"> · {prazo.fonte_descricao}</span>
      {prazo.fonte_url_extra && (
        <>
          {' '}
          <a
            href={prazo.fonte_url_extra}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#1A365D] underline decoration-[#1A365D]/30 underline-offset-2 hover:decoration-[#1A365D]"
          >
            cópia
            <ExternalLink className="ml-0.5 inline w-3 h-3 align-[-1px]" aria-hidden="true" />
            <span className="sr-only"> (abre em nova aba)</span>
          </a>
        </>
      )}
    </span>
  )
}

/** Botão discreto "Adicionar ao calendário" — só para prazo com data definida. */
function BotaoIcsPrazo({ prazo }: { prazo: PrazoSimplesReforma }) {
  if (!temDataParaIcs(prazo)) return null
  return (
    <button
      type="button"
      onClick={() => baixarIcsPrazo(prazo)}
      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1A365D] underline decoration-[#1A365D]/30 underline-offset-2 hover:decoration-[#1A365D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1A365D]"
      aria-label={`Adicionar ao calendário: ${prazo.titulo}`}
    >
      <CalendarPlus className="w-3 h-3" aria-hidden="true" />
      Adicionar ao calendário
    </button>
  )
}

/** Tradução C50: explicação em linguagem de dono de negócio, sob "O que vale". */
function TraducaoC50({ prazo }: { prazo: PrazoSimplesReforma }) {
  if (!prazo.traducao_c50) return null
  return (
    <p className="mt-1.5 border-l-2 border-[#D4AF37]/70 pl-2 text-[11px] italic text-slate-600 leading-relaxed">
      <span className="font-bold not-italic text-[#07132B]">Tradução C50: </span>
      {prazo.traducao_c50}
    </p>
  )
}

const CABECALHOS = ['Prazo', 'Quando', 'O que vale', 'Base', 'Marca', 'Fonte']

function LinhaPrazo({ prazo }: { prazo: PrazoSimplesReforma }) {
  const info = statusVencimento(prazo)
  return (
    <tr className="border-t border-slate-200 align-top hover:bg-slate-50/60">
      <th
        scope="row"
        className="px-3 py-2.5 text-left text-xs font-bold text-[#07132B] max-w-[220px] space-y-1.5"
      >
        <span className="block">{prazo.titulo}</span>
        <BotaoIcsPrazo prazo={prazo} />
      </th>
      <td className="px-3 py-2.5 text-xs text-slate-600">
        <p>{prazo.quando_texto}</p>
        <div className="mt-1">
          <ChipStatus info={info} />
        </div>
      </td>
      <td className="px-3 py-2.5 text-xs text-slate-600 leading-relaxed min-w-[180px]">
        {prazo.o_que_vale}
        <TraducaoC50 prazo={prazo} />
      </td>
      <td className="px-3 py-2.5 text-xs text-slate-600 max-w-[160px]">{prazo.base_legal}</td>
      <td className="px-3 py-2.5">
        <BadgeMarca marca={prazo.marca} />
      </td>
      <td className="px-3 py-2.5">
        <LinksFonte prazo={prazo} />
      </td>
    </tr>
  )
}

/** Bloco empilhado de um prazo (mobile: a tabela vira cards). */
function CardPrazoMobile({ prazo }: { prazo: PrazoSimplesReforma }) {
  const info = statusVencimento(prazo)
  return (
    <li className="border border-slate-200 rounded-xl bg-white p-3.5 space-y-2">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <span className="text-xs font-bold text-[#07132B]">{prazo.titulo}</span>
        <BadgeMarca marca={prazo.marca} />
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <p className="text-xs text-slate-600">{prazo.quando_texto}</p>
        <ChipStatus info={info} />
      </div>
      <p className="text-xs text-slate-600 leading-relaxed">{prazo.o_que_vale}</p>
      <TraducaoC50 prazo={prazo} />
      <p className="text-[11px] text-slate-500">
        <span className="font-semibold">Base:</span> {prazo.base_legal}
      </p>
      <div className="flex items-center gap-3 flex-wrap">
        <LinksFonte prazo={prazo} />
        <BotaoIcsPrazo prazo={prazo} />
      </div>
    </li>
  )
}

export default function PrazosOpcaoSimples() {
  const [prazos, setPrazos] = useState<PrazoSimplesReforma[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)

  useEffect(() => {
    let cancelado = false
    setCarregando(true)
    setErro(false)
    listarPrazos()
      .then((lista) => {
        if (cancelado) return
        setPrazos(lista)
        setErro(lista.length === 0)
      })
      .catch(() => {
        if (!cancelado) setErro(true)
      })
      .finally(() => {
        if (!cancelado) setCarregando(false)
      })
    return () => {
      cancelado = true
    }
  }, [])

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-bold text-[#07132B] flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-[#D4AF37]" aria-hidden="true" />
          Prazos do Simples Nacional na transição de CBS e IBS (2026 a 2028)
        </CardTitle>
        <p className="text-xs text-slate-500">
          Janelas de opção pelo regime regular de CBS e IBS e outros prazos ligados à transição.
          Cada linha traz a Tradução C50 (o que isso significa na prática, sem juridiquês), fonte e
          marca de confiança: CONFIRMADO (texto expresso da norma) · SECUNDÁRIO (fonte secundária) ·
          VALIDAR (confirmar antes de usar).
        </p>
      </CardHeader>
      <CardContent>
        {carregando && (
          <p className="text-xs text-slate-500 py-4" role="status">
            Carregando prazos…
          </p>
        )}

        {!carregando && erro && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3">
            <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-xs text-amber-800 leading-relaxed">
              Não foi possível carregar os prazos. Entre com sua conta para ver a tabela — e
              recarregue a página após o login se ela vier vazia.
            </p>
          </div>
        )}

        {!carregando && !erro && prazos.length > 0 && (
          <>
            {/* Desktop: tabela de verdade */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <caption className="sr-only">
                  Prazos do Simples Nacional na transição de CBS e IBS, 2026 a 2028
                </caption>
                <thead>
                  <tr className="bg-[#F5F0E1]">
                    {CABECALHOS.map((h) => (
                      <th
                        key={h}
                        scope="col"
                        className="px-3 py-2 text-left text-[11px] font-bold text-[#07132B] uppercase tracking-wide"
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {prazos.map((p) => (
                    <LinhaPrazo key={p.id} prazo={p} />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile: blocos empilhados por prazo */}
            <ul className="md:hidden space-y-2" aria-label="Prazos e janelas de opção">
              {prazos.map((p) => (
                <CardPrazoMobile key={p.id} prazo={p} />
              ))}
            </ul>
          </>
        )}

        <p className="text-[11px] text-slate-500 mt-3">
          Datas conferidas em 15/12/2026. Confirme sempre no Portal do Simples Nacional: o CGSN pode
          prorrogar prazos.
        </p>
      </CardContent>
    </Card>
  )
}
