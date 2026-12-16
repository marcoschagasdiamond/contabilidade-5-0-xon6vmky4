import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/AuthContext'
import {
  listarVersoesNorma,
  salvarNovaVersao,
  excluirVersao,
  interpretarConteudo,
  ConteudoVersaoAnalise,
  VersaoAnalise,
} from '@/services/versoesAnalise'

interface Props {
  chaveNorma: string
  /** snapshot atual dos comentários da ficha (gravado na nova versão) */
  conteudoAtual: ConteudoVersaoAnalise
  /** o botão só grava quando a ficha tem conteúdo (novo ou já salvo) */
  podeSalvarVersao: boolean
  /** recarrega a timeline quando o conteúdo da ficha mudou (ex.: comentário salvo) */
  refreshToken?: string | number
}

/**
 * Linha do tempo das versões da análise regulatória de uma norma
 * (coleção versoes_analise, migração 0114): data/autor por versão, botão
 * 'Salvar nova versão' (snapshot do estado atual dos comentários) e exclusão
 * visível somente para analista/master.
 */
export default function TimelineVersoesAnalise({
  chaveNorma,
  conteudoAtual,
  podeSalvarVersao,
  refreshToken,
}: Props) {
  const { user } = useAuth()
  const { toast } = useToast()
  const [versoes, setVersoes] = useState<VersaoAnalise[]>([])
  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [excluindoId, setExcluindoId] = useState<string | null>(null)

  const nivel = String((user as any)?.nivel_acesso || '')
  const podeGerenciar = nivel === 'master' || nivel === 'analista' || nivel === 'admin'

  const carregar = useCallback(async () => {
    if (!chaveNorma) {
      setVersoes([])
      setCarregando(false)
      return
    }
    setCarregando(true)
    const lista = await listarVersoesNorma(chaveNorma)
    setVersoes(lista)
    setCarregando(false)
  }, [chaveNorma])

  useEffect(() => {
    carregar()
  }, [carregar, refreshToken])

  const salvarVersao = async () => {
    if (!user) return
    setSalvando(true)
    try {
      const criada = await salvarNovaVersao(
        chaveNorma,
        conteudoAtual,
        user.id,
        (user as any).name || (user as any).email || 'Usuário',
      )
      setVersoes((atual) => [criada, ...atual])
      toast({
        title: 'Nova versão gravada',
        description: `Versão ${criada.versao} registrada no histórico da análise.`,
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao gravar versão',
        description: err?.message || 'Falha ao gravar o snapshot da análise.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  const excluir = async (id: string, numeroVersao: number) => {
    setExcluindoId(id)
    try {
      await excluirVersao(id)
      setVersoes((atual) => atual.filter((v) => v.id !== id))
      toast({
        title: 'Versão excluída',
        description: `Versão ${numeroVersao} removida do histórico.`,
      })
    } catch (err: any) {
      toast({
        title: 'Erro ao excluir',
        description: err?.message || 'Falha ao excluir a versão.',
        variant: 'destructive',
      })
    } finally {
      setExcluindoId(null)
    }
  }

  if (!chaveNorma) return null

  return (
    <section
      aria-label="Histórico de versões da análise"
      className="space-y-3 pt-3 border-t border-slate-200"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="text-[10px] font-mono uppercase font-bold text-slate-500">
          Histórico de versões da análise
        </h3>
        <Button
          type="button"
          size="sm"
          onClick={salvarVersao}
          disabled={!podeSalvarVersao || salvando || !user}
          title={user ? undefined : 'Entre para gravar versões da análise'}
          className="h-7 text-[11px] bg-[#07132B] hover:bg-[#0A1A38] text-white"
        >
          {salvando ? 'Gravando...' : 'Salvar nova versão'}
        </Button>
      </div>

      {carregando ? (
        <p className="text-xs text-slate-400 font-mono" role="status">
          Consultando histórico de versões...
        </p>
      ) : versoes.length === 0 ? (
        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center space-y-1">
          <p className="text-xs font-semibold text-slate-600">Nenhuma versão gravada ainda</p>
          <p className="text-xs text-slate-500">
            Ao concluir a análise desta norma, use “Salvar nova versão” para registrar um snapshot —
            com data e autor — do comentário e do comparativo antes/depois.
          </p>
        </div>
      ) : (
        <ol
          className="relative space-y-4 border-l border-slate-200 ml-2"
          data-testid="timeline-versoes"
        >
          {versoes.map((v) => {
            const conteudo = interpretarConteudo(v.conteudo_json)
            const data = v.created
              ? new Date(v.created).toLocaleString('pt-BR', {
                  dateStyle: 'short',
                  timeStyle: 'short',
                })
              : '—'
            const resumo =
              conteudo.comentario ||
              conteudo.regra_antiga ||
              conteudo.regra_nova ||
              'Sem conteúdo registrado neste snapshot.'
            return (
              <li key={v.id} className="ml-4">
                <span
                  className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-[#07132B] bg-white"
                  aria-hidden="true"
                />
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div className="space-y-0.5 min-w-0">
                    <p className="text-xs font-bold text-[#07132B]">
                      Versão {v.versao}
                      <span className="font-normal text-slate-400"> • {data}</span>
                    </p>
                    <p className="text-[10px] font-mono text-slate-400">
                      Autor: {v.autor || 'Usuário'}
                    </p>
                    <p className="text-xs text-slate-600 whitespace-pre-wrap">
                      {resumo.length > 220 ? resumo.slice(0, 220) + '…' : resumo}
                    </p>
                  </div>
                  {podeGerenciar && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => excluir(v.id, v.versao)}
                      disabled={excluindoId === v.id}
                      aria-label={`Excluir versão ${v.versao}`}
                      className="h-7 text-[11px] text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      {excluindoId === v.id ? 'Excluindo...' : 'Excluir'}
                    </Button>
                  )}
                </div>
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
