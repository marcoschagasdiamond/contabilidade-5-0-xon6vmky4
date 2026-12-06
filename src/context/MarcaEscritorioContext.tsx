import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/context/AuthContext'
import { useClienteAtivo } from '@/context/ClienteAtivoContext'
import { getClienteEmpresaPorClienteAtivo } from '@/services/clientesEmpresas'
import { obterMarcaDoEscritorioLogado, obterMarcaPorEscritorioId } from '@/services/marcaEscritorio'
import {
  MARCA_PADRAO_C50,
  marcaPadraoCompleta,
  urlLogoMarca,
  type MarcaEscritorio,
} from '@/types/marcaEscritorio'

/**
 * Contexto de marca (white-label).
 *
 * Regras:
 *  - Usuário analista/admin/master (escritório parceiro): usa a PRÓPRIA marca
 *    (configurada no painel de personalização).
 *  - Usuário empresário (cliente): usa a marca do ESCRITÓRIO do cliente,
 *    resolvida pelo vínculo clientes_empresas → user_id do escritório.
 *  - Sem marca configurada: MARCA_PADRAO_C50 (Contabilidade 5.0).
 *
 * Telas internas da C50 (carteira, checklist, CRM) simplesmente não consomem
 * este contexto — continuam com a marca padrão.
 */

export interface MarcaResolvida {
  /** Sempre um MarcaEscritorio completo — fallback = marcaPadraoCompleta() (C50, inativa). */
  marca: MarcaEscritorio
  logoUrl: string | null
  /** true quando a marca ativa é a de um escritório (não a padrão C50). */
  isWhiteLabel: boolean
  /** Indicador de carregamento inicial (evita flash da marca errada). */
  carregando: boolean
}

interface MarcaContextType extends MarcaResolvida {
  /** Recarrega a marca após salvar no painel de personalização. */
  recarregarMarca: () => Promise<void>
}

const MarcaContext = createContext<MarcaContextType | undefined>(undefined)

const MARCA_PADRAO_RESOLVIDA: MarcaResolvida = {
  marca: marcaPadraoCompleta(),
  logoUrl: null,
  isWhiteLabel: false,
  carregando: true,
}

export const MarcaProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, nivelAcesso } = useAuth()
  const { clienteAtivo } = useClienteAtivo()
  const [estado, setEstado] = useState<MarcaResolvida>(MARCA_PADRAO_RESOLVIDA)

  const isCliente = nivelAcesso === 'empresario'

  useEffect(() => {
    let montado = true
    const resolver = async () => {
      if (!isAuthenticated || !user) {
        if (montado) setEstado({ ...MARCA_PADRAO_RESOLVIDA, carregando: false })
        return
      }
      setEstado((prev) => ({ ...prev, carregando: true }))
      try {
        let marca: MarcaEscritorio | null = null

        if (isCliente) {
          // Cliente: resolve o escritório dono via clientes_empresas — o user_id
          // do vínculo É o analista/escritório dono da marca (a coleção não tem
          // campo escritorio_id).
          try {
            const vinculo = clienteAtivo
              ? await getClienteEmpresaPorClienteAtivo(clienteAtivo)
              : null
            if (vinculo?.user_id) {
              marca = await obterMarcaPorEscritorioId(vinculo.user_id)
            } else if (clienteAtivo?.user_id) {
              // Fallback: o próprio registro de clientes do cliente aponta o dono.
              marca = await obterMarcaPorEscritorioId(clienteAtivo.user_id)
            }
          } catch (err) {
            console.warn('[MarcaEscritorio] Erro ao resolver escritório do cliente:', err)
          }
        } else {
          // Escritório parceiro (analista/admin/master): usa a própria marca.
          marca = await obterMarcaDoEscritorioLogado()
        }

        if (montado) {
          if (marca) {
            setEstado({
              marca,
              logoUrl: urlLogoMarca(marca),
              isWhiteLabel: true,
              carregando: false,
            })
          } else {
            setEstado({ ...MARCA_PADRAO_RESOLVIDA, carregando: false })
          }
        }
      } catch (err) {
        console.warn('[MarcaEscritorio] Erro ao resolver marca:', err)
        if (montado) setEstado({ ...MARCA_PADRAO_RESOLVIDA, carregando: false })
      }
    }
    resolver()
    return () => {
      montado = false
    }
  }, [isAuthenticated, user?.id, isCliente, clienteAtivo?.id])

  const recarregarMarca = async () => {
    if (!isAuthenticated || !user) return
    const marca = isCliente ? null : await obterMarcaDoEscritorioLogado()
    if (marca) {
      setEstado({ marca, logoUrl: urlLogoMarca(marca), isWhiteLabel: true, carregando: false })
    } else {
      setEstado({ ...MARCA_PADRAO_RESOLVIDA, carregando: false })
    }
  }

  const value = useMemo(() => ({ ...estado, recarregarMarca }), [estado])

  return <MarcaContext.Provider value={value}>{children}</MarcaContext.Provider>
}

export function useMarca(): MarcaContextType {
  const ctx = useContext(MarcaContext)
  if (!ctx) {
    throw new Error('useMarca deve ser usado dentro de MarcaProvider')
  }
  return ctx
}
