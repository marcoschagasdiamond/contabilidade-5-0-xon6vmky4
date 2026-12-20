/** Cartão de alerta de prazos iminentes do Simples na Reforma 2027 (Fatia 2).
 *
 * Lê a coleção `prazos_simples_reforma` via listarPrazos()/statusVencimento()
 * (zero lógica duplicada) e mostra APENAS o que pede ação agora:
 * - janelas de opção do art. 22-A abertas ou que encerram em ≤ 30 dias;
 * - eventos futuros com data que vencem em ≤ 30 dias.
 * Encerrados, permanentes (sem data) e prazos a mais de 30 dias NÃO aparecem.
 * Coleção vazia ou falha de rede ⇒ o componente não renderiza nada.
 *
 * Usado na /carteira, na Home do usuário logado (Index.tsx) e no módulo
 * "Simples na Reforma" da Calculadora IBS/CBS. Por padrão o CTA linka para
 * /simples-reforma#prazos; na Calculadora o destino é interno do próprio
 * painel (prop `destinoPrazos` = '#prazos', faz scroll, sem navegar para fora).
 *
 * Visual: âmbar para VALIDAR (marca de confiança), verde para o resto — o
 * mesmo padrão de badges de marca do PrazosOpcaoSimples.
 */
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { CalendarClock, ChevronRight, AlertTriangle } from 'lucide-react'
import {
  listarPrazos,
  statusVencimento,
  type PrazoSimplesReforma,
} from '@/services/prazosSimplesReforma'

/** Mensagem curta de dono de negócio ("Janela de março encerra em X dias"). */
function mensagemAlerta(prazo: PrazoSimplesReforma, dias: number | undefined): string {
  const janela = prazo.tipo === 'janela'
  if (janela) {
    const nome = prazo.titulo
      .replace(/^Janela de /i, '')
      .replace(/ — opção.*$/i, '')
      .replace(/ — .*$/, '')
    return dias === undefined || dias === 0
      ? `${nome} está aberta agora`
      : `${nome} encerra em ${dias} ${dias === 1 ? 'dia' : 'dias'}`
  }
  // evento
  if (dias === 0) return `${prazo.titulo}: é hoje`
  return `${prazo.titulo}: vence em ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}

const PADRAO_DESTINO_PRAZOS = '/simples-reforma#prazos'

interface AlertaPrazosSimplesProps {
  /**
   * Destino do CTA. Padrão '/simples-reforma#prazos' (carteira/home).
   * Na Calculadora: '#prazos' — rola até a tabela do próprio painel.
   */
  destinoPrazos?: string
}

export default function AlertaPrazosSimples({
  destinoPrazos = PADRAO_DESTINO_PRAZOS,
}: AlertaPrazosSimplesProps) {
  const [alertas, setAlertas] = useState<
    { prazo: PrazoSimplesReforma; mensagem: string; validar: boolean }[]
  >([])
  const [pronto, setPronto] = useState(false)

  useEffect(() => {
    let cancelado = false
    listarPrazos()
      .then((lista) => {
        if (cancelado) return
        const iminentes = lista
          .map((prazo) => ({ prazo, info: statusVencimento(prazo) }))
          .filter(({ prazo, info }) => {
            if (info.status === 'aberto') return true
            // janela futura que abre em ≤ 30 dias também é ação iminente
            if (info.status === 'futuro') return info.diasRestantes !== undefined
            // evento com data futura vencendo em ≤ 30 dias
            if (info.status === 'proximidade') return true
            return false
          })
          .map(({ prazo, info }) => ({
            prazo,
            mensagem: mensagemAlerta(prazo, info.diasRestantes),
            validar: prazo.marca === 'validar',
          }))
        setAlertas(iminentes)
        setPronto(true)
      })
      .catch(() => {
        if (!cancelado) setPronto(true)
      })
    return () => {
      cancelado = true
    }
  }, [])

  // Coleção vazia ou falha: o widget simplesmente não aparece
  if (!pronto || alertas.length === 0) return null

  const algumValidar = alertas.some((a) => a.validar)

  return (
    <section
      aria-label="Alerta de prazos do Simples na Reforma"
      className={`rounded-2xl border p-4 sm:p-5 shadow-sm space-y-3 ${
        algumValidar ? 'border-amber-300 bg-amber-50' : 'border-emerald-200 bg-emerald-50'
      }`}
    >
      <div className="flex items-start gap-3">
        {algumValidar ? (
          <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
        ) : (
          <CalendarClock className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0" aria-hidden="true" />
        )}
        <div className="min-w-0 flex-1">
          <h2 className={`text-sm font-bold ${algumValidar ? 'text-amber-900' : 'text-[#07132B]'}`}>
            Prazos do Simples na Reforma — atenção agora
          </h2>
          <ul className="mt-2 space-y-1.5">
            {alertas.map(({ prazo, mensagem, validar }) => (
              <li key={prazo.id} className="flex items-start gap-2">
                <span
                  className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${
                    validar ? 'bg-amber-500' : 'bg-emerald-600'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                  {mensagem}
                </span>
              </li>
            ))}
          </ul>
          <Link
            to={destinoPrazos}
            onClick={(e) => {
              // Destino interno (#prazos na própria Calculadora): scroll manual,
              // sem depender de mudança de rota/hash para funcionar.
              if (destinoPrazos.startsWith('#')) {
                e.preventDefault()
                const alvo = destinoPrazos.replace(/^#/, '')
                document.getElementById(alvo)?.scrollIntoView({ behavior: 'smooth' })
              }
            }}
            className={`mt-3 inline-flex items-center gap-1 text-xs font-bold hover:underline ${
              algumValidar ? 'text-amber-800' : 'text-[#07132B]'
            }`}
          >
            Ver prazos e decisão
            <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
