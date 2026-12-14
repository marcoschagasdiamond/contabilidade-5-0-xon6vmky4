import { Link } from 'react-router-dom'
import { ExternalLink, Plane, Ship } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { rotuloSelo } from '@/services/matrizArtigos'
import type { ArtigoMatriz, SelosArtigo } from '@/types/matrizArtigos'
import type { DestaqueEmpresa } from '@/lib/artigosAplicaveis'

/**
 * Cartão de uma ficha da matriz. No modo Empresa recebe `destaque`
 * ('exportacao' | 'zfm') e ganha badge + borda próprios; no modo livre o
 * destaque é null e o cartão fica exatamente como antes.
 */
export function CardArtigo({
  artigo,
  aberto,
  onToggle,
  destaque,
}: {
  artigo: ArtigoMatriz
  aberto: boolean
  onToggle: () => void
  destaque?: DestaqueEmpresa
}) {
  const selos: SelosArtigo = artigo.selos ?? { perfil: [], regimes: [], setores: [] }
  const selosVisiveis = [
    ...(selos.perfil ?? []).map((s) => ({ s, g: 'Perfil' })),
    ...(selos.regimes ?? []).map((s) => ({ s, g: 'Regime' })),
    ...(selos.setores ?? []).map((s) => ({ s, g: 'Setor' })),
  ]
  const anosVigencia = [...(artigo.vigencia_anos ?? [])].sort()
  const vigencia =
    anosVigencia.length > 0
      ? anosVigencia[0] === anosVigencia[anosVigencia.length - 1]
        ? `${anosVigencia[0]}`
        : `${anosVigencia[0]}–${anosVigencia[anosVigencia.length - 1]}`
      : '—'

  return (
    <li>
      <Card className={destaque ? 'border-amber-500/60 ring-1 ring-amber-500/40' : undefined}>
        <CardContent className="p-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{artigo.lei}</Badge>
                <Badge variant="outline">{artigo.numero_artigo}</Badge>
                <span className="text-sm font-medium">{artigo.bloco}</span>
              </div>
              <h2 className="mt-1.5 text-base font-semibold">{artigo.tema}</h2>
              <p className="text-sm text-muted-foreground">{artigo.titulo}</p>
            </div>
            <div className="flex flex-col items-end gap-1">
              {destaque === 'exportacao' && (
                <Badge className="gap-1 border-blue-300 bg-blue-100 text-blue-900">
                  <Ship className="h-3 w-3" aria-hidden="true" />
                  Exportação
                </Badge>
              )}
              {destaque === 'zfm' && (
                <Badge className="gap-1 border-amber-400 bg-amber-100 text-amber-900">
                  <Plane className="h-3 w-3" aria-hidden="true" />
                  ZFM Manaus
                </Badge>
              )}
              <Badge variant="outline">Vigência: {vigencia}</Badge>
            </div>
          </div>

          <p className="mt-3 text-sm">{artigo.explicacao_simples}</p>

          <Button
            variant="ghost"
            size="sm"
            className="mt-2"
            onClick={onToggle}
            aria-expanded={aberto}
          >
            {aberto ? 'Ver menos' : 'Ver na prática, exemplo e pontos de atenção'}
          </Button>

          {aberto && (
            <div className="mt-2 space-y-3 text-sm">
              <div>
                <h3 className="font-semibold">Na prática</h3>
                <p className="text-muted-foreground">{artigo.na_pratica}</p>
              </div>
              <div>
                <h3 className="font-semibold">Exemplo numérico</h3>
                <p className="rounded-md bg-muted p-2 font-mono text-xs">
                  {artigo.exemplo_numerico}
                </p>
              </div>
              <div>
                <h3 className="font-semibold">Pontos de atenção</h3>
                <p className="text-muted-foreground">{artigo.pontos_atencao}</p>
              </div>
              <div>
                <h3 className="font-semibold">Selos</h3>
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
