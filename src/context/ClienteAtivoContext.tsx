import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import type { Cliente } from '@/types/cliente'
import { listarClientes, obterClientePorId } from '@/services/clientes'
import { getClienteEmpresaPorId } from '@/services/clientesEmpresas'
import { useAuth } from '@/context/AuthContext'
import { toast } from '@/hooks/use-toast'

const STORAGE_CLIENTE_ATIVO_ID_KEY = 'contabilidade50_cliente_ativo_id_v1'
const STORAGE_IDS_ORFAOS_KEY = 'contabilidade50_ids_cliente_orfaos_v1'

/**
 * Cache local de ids órfãos (clientes_empresas que responderam 404). Sem ele,
 * cada revalidação refazia o GET contra um id que não existe mais — os logs
 * mostravam dezenas de 404 repetidos para o MESMO registro excluído.
 * Persistido no localStorage para sobreviver a reloads (o cache em memória
 * morria a cada F5 e o spam de 404 recomeçava).
 */
function lerIdsOrfaos(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_IDS_ORFAOS_KEY)
    const lista = raw ? (JSON.parse(raw) as string[]) : []
    return new Set(Array.isArray(lista) ? lista : [])
  } catch {
    return new Set()
  }
}

function registrarIdOrfao(id: string): void {
  if (!id) return
  try {
    const ids = lerIdsOrfaos()
    ids.add(id)
    localStorage.setItem(STORAGE_IDS_ORFAOS_KEY, JSON.stringify([...ids].slice(-50)))
  } catch {
    /* intentionally ignored */
  }
}

function removerIdOrfao(id: string): void {
  if (!id) return
  try {
    const ids = lerIdsOrfaos()
    if (!ids.delete(id)) return
    localStorage.setItem(STORAGE_IDS_ORFAOS_KEY, JSON.stringify([...ids]))
  } catch {
    /* intentionally ignored */
  }
}

interface ClienteAtivoContextType {
  clienteAtivo: Cliente | null
  clienteAtivoId: string | null
  clientes: Cliente[]
  carregando: boolean
  selecionarClienteAtivo: (clienteOuId: Cliente | string | null) => void
  adicionarCliente: (cliente: Cliente) => void
  limparClienteAtivo: () => void
  recarregarClientes: () => Promise<void>
}

const ClienteAtivoContext = createContext<ClienteAtivoContextType | undefined>(undefined)

/**
 * Id salvo no localStorage é válido? Duas checagens:
 * 1. está na lista já carregada (id direto, ou id de clientes_empresas
 *    referenciado via empresa_id);
 * 2. senão, existe como registro de clientes_empresas PERTENCENTE ao
 *    usuário logado (id órfão ou de outro usuário → inválido).
 */
async function idPertenceAoUsuarioLogado(
  idSalvo: string,
  lista: Cliente[],
  usuarioId: string,
): Promise<boolean> {
  const naLista = lista.some((c) => c.id === idSalvo || (c.empresa_id && c.empresa_id === idSalvo))
  if (naLista) {
    // Voltou a existir (recriado): deixa de ser órfão
    removerIdOrfao(idSalvo)
    return true
  }

  // Já sabemos que este id responde 404: não repete o GET (spam de 404 nos logs)
  if (lerIdsOrfaos().has(idSalvo)) return false

  try {
    const emp = await getClienteEmpresaPorId(idSalvo)
    return !!emp && emp.user_id === usuarioId
  } catch (err) {
    // 404 = registro excluído: marca como órfão para nunca mais repetir o GET.
    // Erros de rede/sessão (401/403/0) NÃO marcam órfão — só ausência real.
    const status = (err as any)?.status ?? (err as any)?.response?.status
    if (status === 404) {
      registrarIdOrfao(idSalvo)
    }
    return false
  }
}

export function ClienteAtivoProvider({ children }: { children: React.ReactNode }) {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [carregando, setCarregando] = useState(true)
  const [clienteAtivoId, setClienteAtivoId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_CLIENTE_ATIVO_ID_KEY) || null
    } catch {
      return null
    }
  })

  const { user } = useAuth()
  const usuarioId = user?.id || null

  const recarregarClientes = useCallback(async () => {
    try {
      setCarregando(true)
      const lista = await listarClientes()
      setClientes(lista)
    } catch (err) {
      console.error('Erro ao recarregar clientes:', err)
    } finally {
      setCarregando(false)
    }
  }, [])

  // Ref para a lista em memória de clientes, permitindo resolver o nome imediatamente
  // e permitir ao efeito abaixo verificar o estado SEM depender do array (que
  // recriaria o efeito a cada carga — o projeto já sofreu com update loops).
  const clientesRef = useRef<Cliente[]>(clientes)
  useEffect(() => {
    clientesRef.current = clientes
  }, [clientes])

  // ------------------------------------------------------------------
  // A carga inicial dos clientes PRECISA refletir a sessão: as regras de
  // acesso do PocketBase são filtros WHERE — uma listagem feita sem sessão
  // responde 200 com ZERO itens (não é erro). Como este provider monta uma
  // única vez na raiz do app, a busca disparava antes do login e a lista
  // ficava vazia para sempre (sintoma: /checklist-adequacao mostrava
  // "Nenhuma empresa na carteira" com o banco cheio, enquanto a /carteira —
  // que busca por conta própria pós-login — exibia os clientes).
  //
  // Recarrega sempre que a identidade logada muda (logout → login, troca de
  // conta). E, como rede de segurança contra a corrida de sessão (montagem
  // do provider ANTES do authStore hidratar o token), refaz UMA vez quando a
  // busca terminou vazia mas já existe sessão ativa — cobre o caso em que
  // o efeito roda com `usuarioId` já setado mas o token ainda não anexado ao
  // cliente PocketBase (200 com zero itens, sem erro no console).
  // ------------------------------------------------------------------
  useEffect(() => {
    let cancelado = false
    recarregarClientes().then(() => {
      if (cancelado) return
      // Busca terminou vazia com sessão ativa: provável corrida de token.
      if (usuarioId && clientesRef.current.length === 0) {
        recarregarClientes()
      }
    })
    return () => {
      cancelado = true
    }
  }, [recarregarClientes, usuarioId])

  // Ref para rastrear o clienteAtivoId atual de forma síncrona dentro de selecionarClienteAtivo
  const clienteAtivoIdRef = useRef<string | null>(clienteAtivoId)
  useEffect(() => {
    clienteAtivoIdRef.current = clienteAtivoId
  }, [clienteAtivoId])

  const dispararAvisoTrocaCliente = useCallback((nomeCliente: string) => {
    const nomeExibicao = (nomeCliente || '').trim() || 'cliente selecionado'
    toast({
      title: 'Cliente Ativo alterado',
      description: `Cliente Ativo alterado para ${nomeExibicao} — as configurações da Calculadora IBS/CBS e os diagnósticos agora refletem o perfil deste cliente.`,
      duration: 5000,
    })
  }, [])

  const selecionarClienteAtivo = useCallback(
    (clienteOuId: Cliente | string | null) => {
      if (!clienteOuId) {
        const idAnterior = clienteAtivoIdRef.current
        if (idAnterior === null) {
          // Já não havia cliente ativo: nenhuma ação nem aviso duplicado
          return
        }
        clienteAtivoIdRef.current = null
        setClienteAtivoId(null)
        try {
          localStorage.removeItem(STORAGE_CLIENTE_ATIVO_ID_KEY)
        } catch {
          /* intentionally ignored */
        }
        toast({
          title: 'Cliente Ativo desativado',
          description:
            'Nenhum cliente ativo selecionado — a Calculadora IBS/CBS e os diagnósticos agora operam em Modo Teste / Geral.',
          duration: 4000,
        })
        return
      }

      const id = typeof clienteOuId === 'string' ? clienteOuId : clienteOuId.id
      const idAnterior = clienteAtivoIdRef.current

      // Regra: se o usuário selecionou exatamente o mesmo cliente que já está ativo,
      // não faz nada e não gera aviso novamente.
      if (idAnterior === id) {
        return
      }

      clienteAtivoIdRef.current = id
      setClienteAtivoId(id)
      try {
        localStorage.setItem(STORAGE_CLIENTE_ATIVO_ID_KEY, id)
      } catch {
        /* intentionally ignored */
      }

      // Resolução do nome do novo cliente ativo:
      // 1) Se o objeto Cliente já veio como parâmetro com a propriedade nome
      if (typeof clienteOuId === 'object' && clienteOuId.nome) {
        dispararAvisoTrocaCliente(clienteOuId.nome)
        return
      }

      // 2) Se o cliente está na lista em memória
      const clienteEncontrado = clientesRef.current.find((c) => c.id === id)
      if (clienteEncontrado && clienteEncontrado.nome) {
        dispararAvisoTrocaCliente(clienteEncontrado.nome)
        return
      }

      // 3) Se não estava na memória (ex.: recém-criado ou seleção direta por ID),
      // busca assincronamente pelo serviço e dispara o aviso com o nome real.
      // Id em cache como órfão (404 já confirmado) nem tenta de novo.
      if (lerIdsOrfaos().has(id)) {
        dispararAvisoTrocaCliente('cliente excluído ou indisponível')
        return
      }
      obterClientePorId(id)
        .then((c) => {
          if (clienteAtivoIdRef.current === id) {
            dispararAvisoTrocaCliente(c?.nome || 'cliente selecionado')
          }
        })
        .catch(() => {
          if (clienteAtivoIdRef.current === id) {
            dispararAvisoTrocaCliente('cliente selecionado')
          }
        })
    },
    [dispararAvisoTrocaCliente],
  )

  // Insere (ou atualiza) um cliente na lista imediatamente, sem esperar o
  // recarregamento do banco — evita janelas em que clienteAtivo fica null
  // logo após criar um cliente novo.
  const adicionarCliente = useCallback((cliente: Cliente) => {
    setClientes((atual) => {
      const jaExiste = atual.some((c) => c.id === cliente.id)
      return jaExiste ? atual.map((c) => (c.id === cliente.id ? cliente : c)) : [cliente, ...atual]
    })
  }, [])

  const limparClienteAtivo = useCallback(() => {
    selecionarClienteAtivo(null)
  }, [selecionarClienteAtivo])

  const clienteAtivo = React.useMemo(() => {
    if (!clienteAtivoId) return null
    return clientes.find((c) => c.id === clienteAtivoId) || null
  }, [clientes, clienteAtivoId])

  // ------------------------------------------------------------------
  // Revalidação anti-empresa-errada (criterio 3 da correção): o id salvo no
  // localStorage pode estar órfão (registro excluído) ou pertencer a OUTRO
  // usuário (conta trocada no mesmo navegador). Sem a checagem, o useMemo
  // devolve null e as telas seguem exibindo os últimos dados carregados —
  // de outra empresa. O id só sobrevive se existir e pertencer ao usuário
  // logado; caso contrário o localStorage é limpo e o sistema segue SEM
  // cliente ativo (nunca com dado alheio). Roda UMA vez por sessão, após a
  // primeira carga da lista; a guarda por ref evita laço de atualização
  // (o projeto já sofreu com "Maximum update depth").
  // ------------------------------------------------------------------
  const revalidadoRef = useRef(false)
  // Ao trocar de usuário logado, permite revalidar o cliente ativo novamente
  useEffect(() => {
    revalidadoRef.current = false
  }, [usuarioId])
  useEffect(() => {
    if (revalidadoRef.current || carregando || !usuarioId) return
    revalidadoRef.current = true

    const idSalvo = clienteAtivoIdRef.current
    if (!idSalvo) return

    let cancelado = false
    ;(async () => {
      const valido = await idPertenceAoUsuarioLogado(idSalvo, clientes, usuarioId)
      if (cancelado || valido) return

      clienteAtivoIdRef.current = null
      setClienteAtivoId(null)
      try {
        localStorage.removeItem(STORAGE_CLIENTE_ATIVO_ID_KEY)
      } catch {
        /* intentionally ignored */
      }
    })()

    return () => {
      cancelado = true
    }
  }, [clientes, carregando, usuarioId])

  return (
    <ClienteAtivoContext.Provider
      value={{
        clienteAtivo,
        clienteAtivoId,
        clientes,
        carregando,
        selecionarClienteAtivo,
        adicionarCliente,
        limparClienteAtivo,
        recarregarClientes,
      }}
    >
      {children}
    </ClienteAtivoContext.Provider>
  )
}

export function useClienteAtivo() {
  const context = useContext(ClienteAtivoContext)
  if (!context) {
    throw new Error('useClienteAtivo deve ser utilizado dentro de um ClienteAtivoProvider')
  }
  return context
}
