import React, { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/AuthContext'
import {
  buscarFichaNorma,
  criarFichaNorma,
  atualizarFichaNorma,
  FichaNormaRadar,
} from '@/services/fichasNormasRadar'
import TimelineVersoesAnalise from '@/components/legislacao/TimelineVersoesAnalise'

export interface DadosNormaFicha {
  titulo: string
  tipo: string
  numero: string
  ano: number | string
  orgao: string
  ementa: string
  linkOficial: string
}

/**
 * Rotas internas do próprio app (link_acao de notificações, ex. '/legislacao',
 * '/recuperador-creditos') NÃO são URL oficial da norma: nunca resolver contra domínio
 * externo — isso produzia links falsos como https://www.gov.br/legislacao.
 */
const ROTAS_INTERNAS_APP = [
  '/legislacao',
  '/recuperador-creditos',
  '/reforma-tributaria',
  '/calculadora-ibs-cbs',
  '/diagnostico',
  '/diagnostico-360',
  '/dados-empresa',
  '/carteira',
  '/clientes',
  '/crm',
  '/mercado-creditos',
  '/checklist-adequacao',
  '/onboarding',
  '/dashboard-simulacoes',
  '/meus-relatorios',
  '/metas',
  '/admin',
  '/minha-conta',
  '/agenda',
  '/agendamento',
  '/suporte',
  '/manual',
  '/planos',
  '/blog',
  '/contato',
  '/servicos',
]

/** true quando o caminho relativo é uma rota interna do app (não conteúdo do órgão). */
export function ehRotaInternaApp(url: string): boolean {
  const bruta = (url || '').trim()
  if (!bruta.startsWith('/')) return false
  const caminho = bruta.toLowerCase()
  return ROTAS_INTERNAS_APP.some(
    (r) => caminho === r || caminho.startsWith(r + '/') || caminho.startsWith(r + '?'),
  )
}

/** Resolve URL relativa/quebrada contra o domínio de origem da norma (ex.: gov.br → PGFN). */
export function resolverUrlOficial(url: string, orgao: string): string {
  const bruta = (url || '').trim()
  if (!bruta) return ''
  // Rota interna do app (ex. link_acao '/legislacao'): link oficial indisponível.
  // Caminhos de conteúdo do órgão (ex. '/pgfn/...') continuam resolvendo normalmente.
  if (ehRotaInternaApp(bruta)) return ''
  try {
    return new URL(bruta).toString() // absoluta e válida
  } catch {
    /* intentionally ignored */
  }
  // Relativa ou inválida: resolver contra o domínio de origem pelo órgão/fonte
  const org = (orgao || '').toLowerCase()
  let base = 'https://www.gov.br'
  if (org.includes('senado')) base = 'https://www25.senado.leg.br'
  else if (org.includes('câmara') || org.includes('camara')) base = 'https://www.camara.leg.br'
  else if (org.includes('receita') || org.includes('rfb') || org.includes('fazenda'))
    base = 'https://normas.receita.fazenda.gov.br'
  else if (org.includes('pgfn') || org.includes('procuradoria')) base = 'https://www.gov.br/pgfn'
  else if (org.includes('tcu')) base = 'https://pesquisa.apps.tcu.gov.br'
  else if (org.includes('stf')) base = 'https://portal.stf.jus.br'
  else if (org.includes('stj')) base = 'https://processo.stj.jus.br'
  try {
    return new URL(bruta, base).toString()
  } catch (_) {
    return ''
  }
}

interface Props {
  norma: DadosNormaFicha
  /** chave única da norma para vincular a ficha no banco */
  chaveNorma: string
}

/**
 * Ficha detalhada da norma: dados completos, link oficial tratado (aviso claro em vez de
 * link morto), comentário editável pelo próprio autor e comparativo manual antes/depois.
 */
export default function SecaoComentarioNorma({ norma, chaveNorma }: Props) {
  const { toast } = useToast()
  const { user } = useAuth()
  const [ficha, setFicha] = useState<FichaNormaRadar | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [editando, setEditando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [comentario, setComentario] = useState('')
  const [regraAntiga, setRegraAntiga] = useState('')
  const [regraNova, setRegraNova] = useState('')
  /** muda a cada salvamento → a timeline de versões recarrega */
  const [refreshVersoes, setRefreshVersoes] = useState(0)
  const refTextarea = useRef<HTMLTextAreaElement>(null)

  const urlOficial = resolverUrlOficial(norma.linkOficial, norma.orgao)
  const ehAutor = !!user && !!ficha && ficha.user_id === user.id

  useEffect(() => {
    let vivo = true
    setCarregando(true)
    buscarFichaNorma(chaveNorma)
      .then((f) => {
        if (!vivo) return
        setFicha(f)
        setComentario(f?.comentario || '')
        setRegraAntiga(f?.regra_antiga || '')
        setRegraNova(f?.regra_nova || '')
      })
      .finally(() => vivo && setCarregando(false))
    return () => {
      vivo = false
    }
  }, [chaveNorma])

  useEffect(() => {
    if (editando && !comentario && !regraAntiga && !regraNova) {
      refTextarea.current?.focus()
    }
  }, [editando]) // eslint-disable-line react-hooks/exhaustive-deps

  const iniciarEdicao = () => {
    setComentario(ficha?.comentario || '')
    setRegraAntiga(ficha?.regra_antiga || '')
    setRegraNova(ficha?.regra_nova || '')
    setEditando(true)
  }

  const salvar = async () => {
    if (!user) return
    setSalvando(true)
    try {
      const conteudo = { comentario, regra_antiga: regraAntiga, regra_nova: regraNova }
      if (ficha) {
        const atualizada = await atualizarFichaNorma(ficha.id, conteudo)
        setFicha(atualizada)
      } else {
        const criada = await criarFichaNorma(
          chaveNorma,
          conteudo,
          user.id,
          (user as any).name || (user as any).email || 'Usuário',
        )
        setFicha(criada)
      }
      setEditando(false)

      // Versão automática no histórico (coleção versoes_analise, migração 0114):
      // todo salvamento de comentário registra um snapshot da análise. Uma falha
      // aqui NÃO derruba o salvamento do comentário — apenas avisa no console.
      try {
        const { salvarNovaVersao } = await import('@/services/versoesAnalise')
        await salvarNovaVersao(
          chaveNorma,
          conteudo,
          user.id,
          (user as any).name || (user as any).email || 'Usuário',
        )
      } catch (verr) {
        console.warn('[VersoesAnalise] Falha ao registrar versão automática:', verr)
      }

      setRefreshVersoes((n) => n + 1)
      toast({ title: 'Análise salva', description: 'Comentário e comparativo registrados.' })
    } catch (err: any) {
      toast({
        title: 'Erro ao salvar',
        description: err?.message || 'Falha ao gravar a análise da norma.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }

  const temConteudo = !!(ficha?.comentario || ficha?.regra_antiga || ficha?.regra_nova)
  const temRascunho = !!(comentario || regraAntiga || regraNova)

  return (
    <div className="space-y-4" data-testid={`ficha-norma-${chaveNorma}`}>
      {/* Dados completos da norma */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
        {[
          { rotulo: 'Tipo', valor: norma.tipo || '—' },
          { rotulo: 'Número', valor: norma.numero || '—' },
          { rotulo: 'Ano', valor: String(norma.ano || '—') },
          { rotulo: 'Origem', valor: norma.orgao || '—' },
        ].map((campo) => (
          <div key={campo.rotulo} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
            <span className="block text-[10px] font-mono uppercase font-bold text-slate-500">
              {campo.rotulo}
            </span>
            <span className="text-[#07132B] font-semibold break-words">{campo.valor}</span>
          </div>
        ))}
      </div>

      {/* Ementa integral */}
      <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
        <span className="block text-[10px] font-mono uppercase font-bold text-slate-500 mb-1">
          Ementa integral
        </span>
        <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
          {norma.ementa || 'Sem ementa registrada para esta norma.'}
        </p>
      </div>

      {/* Link oficial tratado: nunca link morto */}
      {urlOficial ? (
        <a
          href={urlOficial}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#07132B] hover:text-[#D4AF37] underline decoration-1 underline-offset-2 transition-colors"
        >
          Abrir norma oficial (nova aba) →
        </a>
      ) : (
        <p
          role="note"
          className="text-xs text-amber-800 bg-amber-50 border border-amber-300 rounded-lg p-2.5"
        >
          Fonte oficial não disponível: o link para o texto integral desta norma não foi registrado
          pela fonte de captura (ou está inválido). Consulte o órgão em{' '}
          <span className="font-semibold">{norma.orgao || 'origem da norma'}</span>.
        </p>
      )}

      {/* Comentário — o que mudou, impacto por setor, orientações de ajuste */}
      <div className="space-y-2 pt-2 border-t border-slate-200">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Label className="text-[10px] font-mono uppercase font-bold text-slate-500">
            Comentário — o que mudou, impacto por setor e orientações de ajuste
          </Label>
          {user && !editando && (temConteudo ? ehAutor : true) && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={iniciarEdicao}
              className="h-7 text-[11px]"
            >
              {temConteudo ? 'Editar comentário' : 'Escrever comentário'}
            </Button>
          )}
        </div>

        {carregando ? (
          <p className="text-xs text-slate-400 font-mono">Consultando análise da norma...</p>
        ) : editando ? (
          <div className="space-y-3">
            <Textarea
              ref={refTextarea}
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
              placeholder="Ex.: A norma alterou o crédito presumido para o setor de... Impacto: comércio... Orientação: revisar apuração de..."
              rows={4}
              className="text-xs"
              aria-label="Comentário da norma"
            />
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                onClick={salvar}
                disabled={salvando}
                className="h-8 text-xs bg-[#07132B] hover:bg-[#0A1A38] text-white"
              >
                {salvando ? 'Salvando...' : 'Salvar comentário'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditando(false)}
                disabled={salvando}
                className="h-8 text-xs"
              >
                Cancelar
              </Button>
            </div>
          </div>
        ) : temConteudo ? (
          <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap bg-white border border-slate-200 rounded-lg p-3">
            {ficha?.comentario || 'Nenhum comentário registrado para esta norma.'}
          </p>
        ) : (
          <p className="text-xs text-slate-400 italic">
            Nenhum comentário registrado para esta norma.
          </p>
        )}

        {ficha && temConteudo && (
          <p className="text-[10px] font-mono text-slate-400">
            {ficha.autor_nome || 'Usuário'}
            {ficha.updated ? ` • ${new Date(ficha.updated).toLocaleDateString('pt-BR')}` : ''}
            {!ehAutor && ' • editável apenas pelo autor'}
          </p>
        )}
      </div>

      {/* Comparativo manual: regra antiga x regra nova */}
      <div className="space-y-2 pt-2 border-t border-slate-200">
        <Label className="text-[10px] font-mono uppercase font-bold text-slate-500">
          Comparativo — regra antiga x regra nova
        </Label>
        {editando ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <span className="block text-[10px] font-mono uppercase font-bold text-slate-400">
                Antes
              </span>
              <Textarea
                value={regraAntiga}
                onChange={(e) => setRegraAntiga(e.target.value)}
                placeholder="Ex.: crédito integral de ICMS-ST..."
                rows={4}
                className="text-xs"
                aria-label="Regra antiga da norma"
              />
            </div>
            <div className="space-y-1">
              <span className="block text-[10px] font-mono uppercase font-bold text-slate-400">
                Depois
              </span>
              <Textarea
                value={regraNova}
                onChange={(e) => setRegraNova(e.target.value)}
                placeholder="Ex.: crédito parcial, com exclusão de..."
                rows={4}
                className="text-xs"
                aria-label="Regra nova da norma"
              />
            </div>
          </div>
        ) : temConteudo ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-red-50/60 border border-red-200">
              <span className="block text-[10px] font-mono uppercase font-bold text-red-700 mb-1">
                Antes
              </span>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                {ficha?.regra_antiga || '—'}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-emerald-50/60 border border-emerald-200">
              <span className="block text-[10px] font-mono uppercase font-bold text-emerald-700 mb-1">
                Depois
              </span>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                {ficha?.regra_nova || '—'}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">
            Comparativo ainda não registrado — use “Escrever comentário” para preencher.
          </p>
        )}
      </div>

      {/* Histórico de versões da análise (migração 0114): timeline com data/autor,
          botão 'Salvar nova versão' (snapshot do estado atual dos comentários) e
          exclusão somente para analista/master. RefreshToken dispara recarga após
          salvar comentário — gravação de versão permanece decisão do usuário. */}
      <TimelineVersoesAnalise
        chaveNorma={chaveNorma}
        conteudoAtual={{
          comentario: editando ? comentario : ficha?.comentario || '',
          regra_antiga: editando ? regraAntiga : ficha?.regra_antiga || '',
          regra_nova: editando ? regraNova : ficha?.regra_nova || '',
        }}
        podeSalvarVersao={!!user && (editando ? temRascunho : temConteudo)}
        refreshToken={refreshVersoes}
      />
    </div>
  )
}
