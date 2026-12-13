import { listarMatrizArtigos } from '@/services/matrizArtigos'
import type { ArtigoMatriz } from '@/types/matrizArtigos'
import { useEffect, useState } from 'react'
import { useAuth } from '@/context/AuthContext'
import pb from '@/lib/pocketbase/client'

/**
 * Hook de leitura da matriz_artigos para o cruzamento automático da aba
 * "07. Artigos Aplicáveis" do relatório consolidado.
 *
 * MESMO PADRÃO da Consulta Artigo a Artigo (v0.0.507/508) — não reintroduzir
 * os bugs: (1) campos json podem chegar como string (normalização fica no
 * serviço listarMatrizArtigos); (2) a coleção exige sessão (@request.auth.id
 * != '') e listagem sem token responde 200 com ZERO itens — a leitura só
 * dispara com user?.id definido e refaz UMA vez se vier vazio (corrida de
 * hidratação do authStore), padrão ClienteAtivoContext v0.0.471/472.
 */
export function useArtigosMatriz(): { artigos: ArtigoMatriz[]; carregando: boolean } {
  const { user } = useAuth()
  const usuarioId = user?.id || null
  const [artigos, setArtigos] = useState<ArtigoMatriz[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    if (!usuarioId || !pb.authStore.token) {
      setArtigos([])
      setCarregando(true)
      return
    }
    let vivo = true
    setCarregando(true)
    void listarMatrizArtigos().then((lista) => {
      if (!vivo) return
      setArtigos(lista)
      setCarregando(false)
      // Rede de segurança da corrida de token: busca vazia com sessão ativa →
      // refaz UMA vez (retry único; mais que isso nunca).
      if (lista.length === 0) {
        void listarMatrizArtigos().then((refeito) => {
          if (vivo && refeito.length > 0) setArtigos(refeito)
        })
      }
    })
    return () => {
      vivo = false
    }
  }, [usuarioId])

  return { artigos, carregando }
}
