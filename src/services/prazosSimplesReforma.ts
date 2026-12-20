/**
 * Leitura dos prazos do Simples na Reforma (coleção prazos_simples_reforma,
 * migração 0117) + computação de status de vencimento.
 *
 * GOTCHA DE SESSÃO (padrão matrizArtigos.ts / simplesReforma.ts): regras de
 * acesso exigem @request.auth.id != '' e listagem sem token responde 200 com
 * ZERO itens. Recusa cedo sem token, refaz uma vez se vier vazio com token
 * disponível (guarda + retry único do projeto).
 */
import pb from '@/lib/pocketbase/client'

const COLECAO = 'prazos_simples_reforma'

export type TipoPrazo = 'janela' | 'evento'
export type MarcaPrazo = 'confirmado' | 'validar' | 'secundario'

/** Registro como chega da API (datas em string ISO). */
export interface PrazoSimplesReforma {
  id: string
  ordem: number
  titulo: string
  tipo: TipoPrazo
  quando_inicio?: string
  quando_fim?: string
  quando_texto: string
  o_que_vale: string
  /** Explicação sem juridiquês em linguagem de dono de negócio (migração 0118). */
  traducao_c50?: string
  base_legal: string
  marca: MarcaPrazo
  fonte_url: string
  fonte_url_extra?: string
  fonte_descricao: string
}

/** Status de vencimento computado para a linha do prazo. */
export type StatusVencimento =
  // janela: hoje dentro do período / ainda vai abrir / já passou
  | 'aberto'
  | 'futuro'
  | 'encerrado'
  // evento: data futura próxima (≤ 30 dias) ou agendada / já passou / sem data
  | 'proximidade'
  | 'agendado'
  | 'permanente'

export interface StatusVencimentoInfo {
  status: StatusVencimento
  /** Dias restantes até abrir (futuro com ≤30d) ou até encerrar (proximidade). */
  diasRestantes?: number
}

const DIA_MS = 24 * 60 * 60 * 1000
const LIMITE_PROXIMIDADE_DIAS = 30

function comoData(valor?: string): Date | null {
  if (!valor) return null
  const d = new Date(valor)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Diferença em dias inteiros de hoje até a data (positivo = falta). */
function diasAte(data: Date, hoje: Date): number {
  const a = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate()).getTime()
  const b = new Date(data.getFullYear(), data.getMonth(), data.getDate()).getTime()
  return Math.round((b - a) / DIA_MS)
}

/**
 * Computa o status do prazo para hoje.
 *
 * - Janela: 'encerrado' (hoje > fim) · 'aberto' (hoje dentro) · 'futuro'
 *   (ainda abre; com diasRestantes quando faltam ≤ 30 dias — chip
 *   "Começa em X dias").
 * - Evento com data futura: 'proximidade' (≤ 30 dias) ou 'agendado' (> 30),
 *   com diasRestantes; data passada → 'encerrado'. Sem data → 'permanente'
 *   (ex.: "Junto com a opção pelo Simples").
 */
export function statusVencimento(
  prazo: Pick<PrazoSimplesReforma, 'tipo' | 'quando_inicio' | 'quando_fim'>,
  hoje: Date = new Date(),
): StatusVencimentoInfo {
  if (prazo.tipo === 'janela') {
    const inicio = comoData(prazo.quando_inicio)
    const fim = comoData(prazo.quando_fim)
    if (fim && hoje > fim) return { status: 'encerrado' }
    if (inicio && hoje < inicio) {
      const dias = diasAte(inicio, hoje)
      return {
        status: 'futuro',
        diasRestantes: dias <= LIMITE_PROXIMIDADE_DIAS ? dias : undefined,
      }
    }
    if (fim) {
      const dias = diasAte(fim, hoje)
      return { status: 'aberto', diasRestantes: dias <= LIMITE_PROXIMIDADE_DIAS ? dias : undefined }
    }
    return { status: 'aberto' }
  }

  // evento
  const fim = comoData(prazo.quando_fim) ?? comoData(prazo.quando_inicio)
  if (!fim) return { status: 'permanente' }
  if (hoje > fim) return { status: 'encerrado' }
  const dias = diasAte(fim, hoje)
  return {
    status: dias <= LIMITE_PROXIMIDADE_DIAS ? 'proximidade' : 'agendado',
    diasRestantes: dias,
  }
}

export async function listarPrazos(): Promise<PrazoSimplesReforma[]> {
  if (!pb.authStore.token) return []

  const buscar = () =>
    pb.collection(COLECAO).getList<PrazoSimplesReforma>(1, 100, { sort: 'ordem' })

  try {
    const res = await buscar()
    let itens = res.items
    if (itens.length === 0 && pb.authStore.token) {
      // Rede de segurança contra corrida de hidratação do authStore: refaz UMA vez
      const refeito = await buscar()
      itens = refeito.items
    }
    return itens
  } catch {
    return []
  }
}
