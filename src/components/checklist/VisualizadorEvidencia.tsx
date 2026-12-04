import { useCallback, useEffect, useRef, useState } from 'react'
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

/** Content-type esperado a partir da extensão do nome gravado no storage. */
function contentTypePorExtensao(nomeArquivo: string): string {
  const nome = nomeArquivo.toLowerCase()
  if (nome.endsWith('.pdf')) return 'application/pdf'
  if (nome.endsWith('.png')) return 'image/png'
  if (nome.endsWith('.jpg') || nome.endsWith('.jpeg')) return 'image/jpeg'
  return 'application/octet-stream'
}

/**
 * Nome amigável para o download: usa o título do item (quando existe) e mantém
 * a extensão real do arquivo gravado. Caracteres inválidos em nome de arquivo
 * viram hífen.
 */
export function nomeDownloadEvidencia(titulo: string | undefined, nomeArquivo: string): string {
  const ext = (nomeArquivo.match(/\.[a-z0-9]+$/i)?.[0] || '').toLowerCase()
  const base = (titulo || '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 80)
  if (!base) return nomeArquivo || 'evidencia'
  return base.toLowerCase().endsWith(ext) ? base : `${base}${ext}`
}

/**
 * Visualizador de evidências dentro do app.
 *
 * (bug v0.0.483) Com o campo file PROTEGIDO (migração 0084), montar a URL com
 * o token de arquivo no query string e entregá-la direto ao <object>/<img>
 * deixava o PDF EM BRANCO — o servidor respondia 200, mas o embed não
 * renderizava e o download saía vazio. Agora o arquivo é BUSCADO com fetch
 * autenticado (token de arquivo em Authorization e no query), vira um Blob com
 * o content-type correto e é exibido via URL de objeto (createObjectURL).
 * Essa URL de blob alimenta o preview (img para imagem; object para PDF) e o
 * botão "Baixar" (com nome amigável em download=).
 *
 * O blob é revogado (revokeObjectURL) ao fechar o modal, a cada regeneração e
 * na desmontagem.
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
  const [blobUrl, setBlobUrl] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const blobUrlRef = useRef('')

  const revogarBlob = useCallback(() => {
    if (blobUrlRef.current) {
      URL.revokeObjectURL(blobUrlRef.current)
      blobUrlRef.current = ''
    }
    setBlobUrl('')
  }, [])

  const carregarBlob = useCallback(async () => {
    if (!arquivo) return
    revogarBlob()
    setCarregando(true)
    setErro(null)
    try {
      const token = await pb.files.getToken()
      const base = pb.files.getURL(
        { id: arquivo.registroId, collectionName: 'checklist_itens' } as any,
        arquivo.nomeArquivo,
      )
      const u = new URL(base)
      u.searchParams.set('token', token)

      const res = await fetch(u.toString(), {
        method: 'GET',
        headers: { Authorization: token },
      })
      if (!res.ok) {
        throw new Error(`O servidor respondeu ${res.status} ao buscar a evidência.`)
      }

      // Content-type vem do header quando confiável; senão, da extensão.
      const ctServidor = (res.headers.get('content-type') || '').split(';')[0].trim()
      const tipoEsperado = contentTypePorExtensao(arquivo.nomeArquivo)
      const tipo =
        tipoEsperado !== 'application/octet-stream' &&
        (ctServidor === 'application/octet-stream' || ctServidor === '')
          ? tipoEsperado
          : ctServidor || tipoEsperado

      const buffer = await res.arrayBuffer()
      const blob = new Blob([buffer], { type: tipo })
      const url = URL.createObjectURL(blob)
      blobUrlRef.current = url
      setBlobUrl(url)
    } catch (err: any) {
      console.warn('[Evidência] erro ao carregar arquivo da evidência:', err)
      revogarBlob()
      setErro(err?.message || 'Não foi possível abrir a evidência. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }, [arquivo, revogarBlob])

  useEffect(() => {
    if (aberto && arquivo) {
      carregarBlob()
    } else {
      revogarBlob()
      setErro(null)
    }
    // cleanup: revoke também na desmontagem
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current)
        blobUrlRef.current = ''
      }
    }
  }, [aberto, arquivo, carregarBlob, revogarBlob])

  if (!arquivo) return null

  const ehImagem = /\.(jpe?g|png)$/i.test(arquivo.nomeArquivo)
  const nomeDownload = nomeDownloadEvidencia(arquivo.titulo, arquivo.nomeArquivo)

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
              <Button variant="outline" size="sm" onClick={carregarBlob}>
                Tentar novamente
              </Button>
            </div>
          ) : !blobUrl ? null : ehImagem ? (
            <div className="flex h-full w-full items-center justify-center overflow-auto p-4">
              <img
                src={blobUrl}
                alt={`Evidência anexada: ${arquivo.nomeArquivo}`}
                className="max-h-full max-w-full object-contain"
                width={1024}
                height={768}
              />
            </div>
          ) : (
            <object
              data={blobUrl}
              type="application/pdf"
              className="h-full min-h-96 w-full"
              aria-label={`Evidência anexada: ${arquivo.nomeArquivo}`}
            >
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-slate-600">
                <p>
                  O navegador não tem suporte a PDF embutido. Use o botão de download abaixo para
                  abrir o arquivo.
                </p>
                <a href={blobUrl} download={nomeDownload}>
                  <Button variant="outline" size="sm">
                    <Download className="mr-1 h-4 w-4" aria-hidden="true" /> Baixar evidência
                  </Button>
                </a>
              </div>
            </object>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {blobUrl && !carregando && (
            <a href={blobUrl} download={nomeDownload}>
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
