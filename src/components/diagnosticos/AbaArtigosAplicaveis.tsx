import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useArtigosMatriz } from '@/hooks/useArtigosMatriz'
import { rotuloSelo } from '@/services/matrizArtigos'
import { cruzarArtigosComPerfil } from '@/lib/artigosAplicaveis'
import type { ArtigoMatriz } from '@/types/matrizArtigos'

/**
 * ABA 07 — "Artigos Aplicáveis" do Relatório Consolidado (/diagnostico-relatorio).
 * Cruza AUTOMATICAMENTE o perfil da empresa da Etapa 01 (regime, segmento,
 * PF/PJ) com os selos da coleção matriz_artigos e mostra SOMENTE os artigos
 * que valem para aquele cliente, com os 5 campos completos de cada um.
 *
 * Padrões reusados da Consulta Artigo a Artigo (não reintroduzir bugs das
 * v0.0.505/507/508): normalização de JSON fica no serviço listarMatrizArtigos;
 * guarda de sessão com retry único fica no hook useArtigosMatriz.
 */

export interface AbaArtigosAplicaveisProps {
  regimeAtual?: string
  segmento?: string
  emissaoNf?: string
  nomeEmpresa?: string
}

function CardArtigoAplicavel({ artigo }: { artigo: ArtigoMatriz }) {
  const [aberto, setAberto] = useState(false)
  const selos = artigo.selos ?? { perfil: [], regimes: [], setores: [] }
  const selosVisiveis = [
    ...(selos.perfil ?? []).map((s) => ({ s, g: 'Perfil' })),
    ...(selos.regimes ?? []).map((s) => ({ s, g: 'Regime' })),
    ...(selos.setores ?? []).map((s) => ({ s, g: 'Setor' })),
  ]
  const anos = [...(artigo.vigencia_anos ?? [])].sort()
  const primeiroAno = anos[0]
  const vigencia =
    anos.length > 0
      ? anos[0] === anos[anos.length - 1]
        ? `${anos[0]}`
        : `${anos[0]}–${anos[anos.length - 1]}`
      : '—'

  return (
    <li>
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{artigo.lei}</Badge>
                <Badge variant="outline">{artigo.numero_artigo}</Badge>
                <span className="text-sm font-medium">{artigo.bloco}</span>
              </div>
              <h3 className="mt-1.5 text-base font-semibold">{artigo.tema}</h3>
              <p className="text-sm text-muted-foreground">{artigo.titulo}</p>
            </div>
            <div className="text-right">
              {primeiroAno !== undefined && (
                <Badge
                  variant="outline"
                  className="border-[#D4AF37]/50 bg-[#D4AF37]/10 text-[#07132B]"
                >
                  Vale a partir de {primeiroAno}
                </Badge>
              )}
              <Badge variant="outline" className="mt-1 block">
                Vigência: {vigencia}
              </Badge>
            </div>
          </div>

          <p className="mt-3 text-sm">{artigo.explicacao_simples}</p>

          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={() => setAberto((v) => !v)}
            aria-expanded={aberto}
          >
            {aberto ? 'Ver menos' : 'Ver na prática, exemplo e pontos de atenção'}
          </Button>

          {aberto && (
            <div className="mt-2 space-y-3 text-sm">
              <div>
                <h4 className="font-semibold">Na prática</h4>
                <p className="text-muted-foreground">{artigo.na_pratica}</p>
              </div>
              <div>
                <h4 className="font-semibold">Exemplo numérico</h4>
                <p className="rounded-md bg-muted p-2 font-mono text-xs">
                  {artigo.exemplo_numerico}
                </p>
              </div>
              <div>
                <h4 className="font-semibold">Pontos de atenção</h4>
                <p className="text-muted-foreground">{artigo.pontos_atencao}</p>
              </div>
              <div>
                <h4 className="font-semibold">Selos</h4>
                <div className="flex flex-wrap gap-1.5">
                  {selosVisiveis.map(({ s, g }) => (
                    <Badge key={`${g}:${s}`} variant="secondary" className="text-xs">
                      {g}: {rotuloSelo(s)}
                    </Badge>
                  ))}
                </div>
              </div>
              {artigo.norma_relacionada && (
                <Link
                  to={`/legislacao?ficha=${artigo.norma_relacionada}`}
                  className="inline-flex items-center gap-1 text-sm underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  Ver ficha na Legislação
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </li>
  )
}

/**
 * Estado vazio inteligente — MESMO PADRÃO de EstadoVazioInteligente.tsx:
 * recorte sem material, matriz construída por blocos, sem botão de remover
 * (aqui os "filtros" são o perfil do cliente, não removíveis).
 */
function EstadoVazioPerfilSemMaterial({
  seloRegime,
  seloSetor,
}: {
  seloRegime: string | null
  seloSetor: string | null
}) {
  const recorte = [
    seloRegime ? `regime ${rotuloSelo(seloRegime)}` : null,
    seloSetor ? `setor ${rotuloSelo(seloSetor)}` : null,
  ]
    .filter(Boolean)
    .join(' + ')

  return (
    <Card>
      <CardContent className="py-8">
        <p className="text-center font-medium" role="status" aria-live="polite">
          Este recorte ainda não tem material:{' '}
          {recorte
            ? `a matriz de artigos ainda não cobre ${recorte} para este perfil.`
            : 'a matriz de artigos ainda não cobre o perfil desta empresa.'}{' '}
          A matriz é construída por blocos e novos setores/regimes entram em levas futuras.
        </p>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Use a consulta completa para ver os recortes já publicados (Comércio, Indústria, Serviços,
          Agro, Imobiliário…) e acompanhar a publicação de novos blocos.
        </p>
        <div className="mt-4 text-center">
          <Link
            to="/reforma-tributaria/artigos"
            className="inline-flex items-center justify-center px-4 py-2 rounded-xl text-xs font-bold bg-[#07132B] text-[#D4AF37]"
          >
            Abrir consulta completa
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}

export function AbaArtigosAplicaveis({
  regimeAtual,
  segmento,
  emissaoNf,
  nomeEmpresa,
}: AbaArtigosAplicaveisProps) {
  const { artigos, carregando } = useArtigosMatriz()

  const cruzamento = useMemo(
    () => cruzarArtigosComPerfil(artigos, { regimeAtual, segmento, emissaoNf }),
    [artigos, regimeAtual, segmento, emissaoNf],
  )

  if (carregando) {
    return (
      <div className="bg-white rounded-[24px] p-6 sm:p-10 border border-slate-200 shadow-xl space-y-4 animate-fade-in">
        <Skeleton className="h-6 w-64" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-32 w-full" />
      </div>
    )
  }

  const { aplicaveis, contagemPorGrupo, total, selosCliente } = cruzamento
  const partesResumo: string[] = []
  if (contagemPorGrupo.regime > 0) partesResumo.push(`${contagemPorGrupo.regime} do regime`)
  if (contagemPorGrupo.setor > 0) partesResumo.push(`${contagemPorGrupo.setor} do setor`)
  if (contagemPorGrupo.perfil > 0) partesResumo.push(`${contagemPorGrupo.perfil} de perfil`)

  return (
    <div className="bg-white rounded-[24px] p-6 sm:p-10 border border-slate-200 shadow-xl space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-extrabold uppercase bg-[#07132B] text-[#D4AF37] border border-[#D4AF37]/30 inline-block mb-1">
            RELATÓRIO INDIVIDUAL • ETAPA 07
          </span>
          <h2 className="text-2xl font-heading font-black text-[#07132B]">Artigos Aplicáveis</h2>
          <p className="text-xs text-slate-500 mt-1">
            Cruzamento automático do perfil da empresa {nomeEmpresa ? `(${nomeEmpresa})` : ''} com a
            matriz de artigos da Reforma Tributária — só entra aqui o que vale para este cliente.
          </p>
        </div>
        <Link
          to="/reforma-tributaria/artigos"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-heading font-bold text-xs bg-slate-100 text-[#07132B] hover:bg-slate-200 shrink-0"
        >
          Abrir consulta completa
          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* RESUMO NO TOPO: contagem por grupo */}
      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
        {total > 0 ? (
          <p>
            <strong className="text-[#07132B]">{total} artigos</strong> atingem este cliente
            {partesResumo.length > 0 ? ` — ${partesResumo.join(', ')}` : ''}.
          </p>
        ) : (
          <p className="text-slate-600">
            Nenhum artigo da matriz casa com o perfil atual:{' '}
            {[
              selosCliente.regime[0] ? `regime ${rotuloSelo(selosCliente.regime[0])}` : null,
              selosCliente.setor[0] ? `setor ${rotuloSelo(selosCliente.setor[0])}` : null,
              selosCliente.perfil[0] ? `perfil ${rotuloSelo(selosCliente.perfil[0])}` : null,
            ]
              .filter(Boolean)
              .join(' + ') || 'perfil incompleto'}
            .
          </p>
        )}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {selosCliente.regime[0] && (
            <Badge variant="secondary" className="text-xs">
              Regime: {rotuloSelo(selosCliente.regime[0])}
            </Badge>
          )}
          {selosCliente.setor[0] && (
            <Badge variant="secondary" className="text-xs">
              Setor: {rotuloSelo(selosCliente.setor[0])}
            </Badge>
          )}
          {selosCliente.perfil[0] && (
            <Badge variant="secondary" className="text-xs">
              Perfil: {rotuloSelo(selosCliente.perfil[0])}
            </Badge>
          )}
        </div>
      </div>

      {/* LISTA DE ARTIGOS OU ESTADO VAZIO INTELIGENTE */}
      {total > 0 ? (
        <ul className="space-y-4">
          {aplicaveis.map((a) => (
            <CardArtigoAplicavel key={a.id} artigo={a} />
          ))}
        </ul>
      ) : (
        <EstadoVazioPerfilSemMaterial
          seloRegime={selosCliente.regime[0] ?? null}
          seloSetor={selosCliente.setor[0] ?? null}
        />
      )}
    </div>
  )
}
