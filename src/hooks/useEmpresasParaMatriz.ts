import { useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/context/AuthContext'
import { listarClientesEmpresas } from '@/services/clientesEmpresas'
import type { ClienteEmpresaRecord } from '@/services/clientesEmpresas'

/**
 * Empresas cadastradas em Dados da Empresa (coleção clientes_empresas) para o
 * seletor do "modo Empresa" da Consulta Artigo a Artigo.
 *
 * MESMO GOTCHA DE SESSÃO da matriz_artigos (padrão ClienteAtivoContext,
 * v0.0.471/472): a coleção exige @request.auth.id != '' — uma listagem sem
 * token responde 200 com ZERO itens (o catch não pega). A leitura só dispara
 * com usuário definido + token anexado e refaz UMA vez se vier vazia (corrida
 * de hidratação do authStore); recarrega sempre que a identidade muda
 * (logout → login, recarga com sessão salva, troca de conta).
 */
export function useEmpresasParaMatriz(): {
  empresas: ClienteEmpresaRecord[]
  carregando: boolean
} {
  const { user } = useAuth()
  const usuarioId = user?.id || null
  const [empresas, setEmpresas] = useState<ClienteEmpresaRecord[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!usuarioId || !pb.authStore.token) {
      setEmpresas([])
      setCarregando(true)
      return
    }
    let vivo = true
    setCarregando(true)
    void listarClientesEmpresas()
      .then((lista) => {
        if (!vivo) return
        setEmpresas(lista)
        setCarregando(false)
        // Rede de segurança da corrida de token: lista vazia com sessão ativa
        // → refaz UMA vez (retry único; mais que isso nunca).
        if (lista.length === 0) {
          void listarClientesEmpresas().then((refeita) => {
            if (vivo && refeita.length > 0) setEmpresas(refeita)
          })
        }
      })
      .catch(() => {
        if (vivo) setCarregando(false)
      })
    return () => {
      vivo = false
    }
  }, [usuarioId])

  return { empresas, carregando }
}
