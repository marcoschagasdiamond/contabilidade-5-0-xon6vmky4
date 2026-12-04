import { useCallback, useEffect, useState } from 'react'
import pb from '@/lib/pocketbase/client'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Download, FileText, Image as ImageIcon, Loader2, X } from 'lucide-react'

export interface ArquivoVisualizador {
  /** Id do registro dono do arquivo (ex.: id do checklist_item). */
  registroId: string
  /** Nome do arquivo gravado no campo file. */
  nomeArquivo: string
  /** Nome amigável exibido no título do modal. */
  titulo?: string
}

/**
 * Visualizador de evidências dentro do app.
 *
 * PocketBase: com o campo file PROTEGIDO (migração 0084), o download exige um
 * token de ARQUIVO próprio (`pb.files.getToken()`), de vida curta — o token do
 * authStore é rejeitado. Por isso o token é gerado NO MOMENTO da abertura (e a
 * cada reabertura do modal), nunca guardado em URL pré-montada.
 */
export function VisualizadorEvidencia({
  arquivo,
  aberto,
  onFechar,
}: {
  /** Arquivo a exibir; null fecha o modal. */
  arquivo: ArquivoVisualizador | null
  aberto: boolean
  onFechar: () => void
}) {
  const [url, setUrl] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const ehImagem = /\.(jpe?g|png)$/i.test(arquivo?.nomeArquivo || '')

  const carregarUrl = useCallback(async () => {
    if (!arquivo) return
    setCarregando(true)
    setErro(null)
    setUrl('')
    try {
      const token = await pb.files.getToken()
      const u = new URL(
        pb.files.getURL(
          { id: arquivo.registroId, collectionName: 'checklist_itens' } as any,
          arquivo.nomeArquivo,
        ),
      )
      u.searchParams.set('token', token)
      setUrl(u.toString())
    } catch (err: any) {
      console.warn('[Evidência] erro ao gerar token de arquivo:', err)
      setErro(err?.message || 'Não foi possível abrir a evidência. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }, [arquivo])

  useEffect(() => {
    if (aberto) {
      carregarUrl()
    } else {
      setUrl('')
      setErro(null)
    }
  }, [aberto, carregarUrl])

  if (!arquivo) return null

  return (
    <Dialog open={aberto} onOpenChange={(open) => (!open ? onFechar() : null)}>
      <DialogContent className="flex h-dvh max-h-dvh w-full max-w-4xl flex-col gap-4 overflow-hidden rounded-none border-0 p-4 sm:rounded-xl sm:p-6">
        <DialogHeader className="shrink-0 space-y-1 text-left">
          <DialogTitle className="flex items-center gap-2 truncate pr-8 text-base">
            {ehImagem ? (
              <ImageIcon className="h-5 w-5 shrink-0 text-slate-500" aria-hidden="true" />
            ) : (
              <FileText className="h-5 w-5 shrink-0 text-red-500" aria-hidden="true" />
            )}
            <span className="truncate">{arquivo.titulo || arquivo.nomeArquivo}</span>
          </DialogTitle>
          <DialogDescription className="sr-only">
            Pré-visualização da evidência anexada ao item do checklist.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 overflow-hidden rounded-lg border bg-slate-50 dark:bg-slate-900">
          {carregando ? (
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              <p>Carregando evidência…</p>
            </div>
          ) : erro ? (
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 p-6 text-center">
              <p className="font-medium text-red-700 dark:text-red-400">{erro}</p>
              <Button variant="outline" size="sm" onClick={carregarUrl}>
                Tentar novamente
              </Button>
            </div>
          ) : ehImagem ? (
            <div className="flex h-full w-full items-center justify-center overflow-auto p-4">
              <img
                src={url}
                alt={`Evidência anexada: ${arquivo.nomeArquivo}`}
                className="max-h-full max-w-full object-contain"
                width={1024}
                height={768}
              />
            </div>
          ) : (
            <object
              data={url}
              type="application/pdf"
              className="h-full min-h-96 w-full"
              aria-label={`Evidência anexada: ${arquivo.nomeArquivo}`}
            >
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-slate-600">
                <p>
                  O navegador não tem suporte a PDF embutido. Use o botão de download abaixo para
                  abrir o arquivo.
                </p>
                <a href={url} download={arquivo.nomeArquivo}>
                  <Button variant="outline" size="sm">
                    <Download className="mr-1 h-4 w-4" aria-hidden="true" /> Baixar evidência
                  </Button>
                </a>
              </div>
            </object>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {url && !carregando && (
            <a href={url} download={arquivo.nomeArquivo}>
              <Button variant="outline" size="sm">
                <Download className="mr-1 h-4 w-4" aria-hidden="true" /> Baixar
              </Button>
            </a>
          )}
          <Button variant="outline" size="sm" onClick={onFechar}>
            <X className="mr-1 h-4 w-4" aria-hidden="true" /> Fechar
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
