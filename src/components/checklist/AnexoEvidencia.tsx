import { useCallback, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import {
  ChecklistItem,
  anexarEvidencia,
  evidenciaEhImagem,
  nomeArquivoEvidencia,
  removerEvidencia,
  urlArquivoEvidencia,
  validarArquivoEvidencia,
} from '@/services/checklistAdequacao'
import { FileText, Image as ImageIcon, Loader2, Paperclip, Trash2 } from 'lucide-react'

interface AnexoEvidenciaProps {
  item: ChecklistItem
  /** Chamado com o item atualizado (após anexar ou remover) para o pai atualizar a lista. */
  onAtualizado: (item: ChecklistItem) => void
  /** Desabilita ações (ex.: enquanto o item está sendo salvo em outro lugar). */
  desabilitado?: boolean
}

/**
 * Anexo de evidência de conclusão de um item do Checklist de Adequação
 * (Fase 2): PDF/JPG/PNG até 10MB, armazenado no PocketBase (campo file
 * protegido — o download exige login).
 *
 * Estado vazio: quando o item não tem anexo, o componente NÃO renderiza nada
 * além do botão discreto de anexar — nenhum "botão morto".
 */
export function AnexoEvidencia({ item, onAtualizado, desabilitado = false }: AnexoEvidenciaProps) {
  const { toast } = useToast()
  const inputRef = useRef<HTMLInputElement | null>(null)
  const [enviando, setEnviando] = useState(false)
  const [removendo, setRemovendo] = useState(false)

  const nome = nomeArquivoEvidencia(item)
  const url = nome ? urlArquivoEvidencia(item) : ''
  const ehImagem = evidenciaEhImagem(item)

  const aoEscolherArquivo = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const arquivo = e.target.files?.[0]
      // permite reenviar o mesmo arquivo em seguida
      e.target.value = ''
      if (!arquivo) return

      const validacao = validarArquivoEvidencia(arquivo)
      if (!validacao.ok) {
        toast({
          title: 'Arquivo não anexado',
          description: validacao.erro,
          variant: 'destructive',
        })
        return
      }

      setEnviando(true)
      try {
        const atualizado = await anexarEvidencia(item.id, arquivo)
        onAtualizado(atualizado)
        toast({ title: 'Evidência anexada', description: arquivo.name })
      } catch (err: any) {
        console.warn('[Checklist] erro ao anexar evidência:', err)
        toast({
          title: 'Erro ao anexar evidência',
          description: err?.message || 'Tente novamente.',
          variant: 'destructive',
        })
      } finally {
        setEnviando(false)
      }
    },
    [item.id, onAtualizado, toast],
  )

  const aoRemover = useCallback(async () => {
    setRemovendo(true)
    try {
      const atualizado = await removerEvidencia(item.id)
      onAtualizado(atualizado)
      toast({ title: 'Evidência removida' })
    } catch (err: any) {
      console.warn('[Checklist] erro ao remover evidência:', err)
      toast({
        title: 'Erro ao remover evidência',
        description: err?.message || 'Tente novamente.',
        variant: 'destructive',
      })
    } finally {
      setRemovendo(false)
    }
  }, [item.id, onAtualizado, toast])

  return (
    <div className="mt-2">
      {/* anexo existente: link para abrir + botão remover */}
      {nome && url && (
        <div className="flex flex-wrap items-center gap-2 rounded-md border bg-slate-50 px-3 py-2 dark:bg-slate-900">
          {ehImagem ? (
            <ImageIcon className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
          ) : (
            <FileText className="h-4 w-4 shrink-0 text-red-500" aria-hidden="true" />
          )}
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="min-w-0 flex-1 truncate text-sm font-medium text-blue-700 underline-offset-2 hover:underline dark:text-blue-400"
            title={`Abrir evidência: ${nome}`}
          >
            {nome}
          </a>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={aoRemover}
            disabled={removendo || enviando || desabilitado}
            className="h-7 px-2 text-red-600 hover:text-red-700"
            aria-label={`Remover evidência ${nome}`}
          >
            {removendo ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>
        </div>
      )}

      {/* botão anexar (sempre visível; sem anexo, é o único elemento) */}
      <input
        ref={inputRef}
        id={`evidencia-input-${item.id}`}
        type="file"
        accept="application/pdf,image/jpeg,image/png"
        className="sr-only"
        onChange={aoEscolherArquivo}
        aria-label="Anexar evidência (PDF, JPG ou PNG até 10MB)"
      />
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="mt-1 h-7 px-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
        onClick={() => inputRef.current?.click()}
        disabled={enviando || removendo || desabilitado}
      >
        {enviando ? (
          <>
            <Loader2 className="mr-1 h-3 w-3 animate-spin" aria-hidden="true" /> Enviando…
          </>
        ) : (
          <>
            <Paperclip className="mr-1 h-3 w-3" aria-hidden="true" />
            {nome ? 'Trocar anexo' : 'Anexar evidência'}
          </>
        )}
      </Button>
      <p className="sr-only">Formatos aceitos: PDF, JPG e PNG, até 10MB.</p>
    </div>
  )
}
