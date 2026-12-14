import { useEffect, useState } from 'react'
import { progressoPorEmpresa } from '@/services/checklistAdequacao'

/**
 * Progresso do Checklist de Adequação de UMA empresa (itens instanciais da
 * coleção checklist_itens com `empresa` = id de clientes_empresas). Exibido no
 * banner do modo Empresa da Consulta Artigo a Artigo, junto ao link para
 * /checklist-adequacao.
 *
 * Sem sessão/token a listagem de checklist_itens também responde 200 vazio
 * (mesmo padrão das demais coleções deste projeto): o chamador só renderiza o
 * banner com progresso quando existe empresa selecionada — e os itens seguem
 * visíveis/gerenciáveis na própria tela do Checklist.
 */
export function useProgressoChecklistEmpresa(empresaId: string | null | undefined): {
  total: number
  concluidos: number
} {
  const [progresso, setProgresso] = useState({ total: 0, concluidos: 0 })

  useEffect(() => {
    if (!empresaId) {
      setProgresso({ total: 0, concluidos: 0 })
      return
    }
    let vivo = true
    void progressoPorEmpresa(empresaId)
      .then((p) => {
        if (vivo) setProgresso(p)
      })
      .catch(() => {
        if (vivo) setProgresso({ total: 0, concluidos: 0 })
      })
    return () => {
      vivo = false
    }
  }, [empresaId])

  return progresso
}
