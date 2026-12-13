import { useMemo } from 'react'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { casaTermoBusca, palavrasDeBusca, rotuloSelo } from '@/services/matrizArtigos'
import type { ArtigoMatriz } from '@/types/matrizArtigos'

/**
 * Estado vazio inteligente da Consulta Artigo a Artigo: quando os filtros zeram
 * os resultados, mostra quais filtros estão ativos e permite remover o que
 * zerou com 1 clique — sem perder os demais filtros.
 *
 * INTELIGÊNCIA: para cada filtro ativo, reconta os resultados SEM aquele filtro
 * (mantendo todos os outros). O mesmo cálculo roda com e sem o termo de busca:
 * se nenhum filtro isolado traz material, a página avisa que aquele recorte
 * ainda não tem material (a matriz é construída por blocos — setores como
 * "financeiro" entram em leva futura).
 */
export interface FiltroAtivoVazio {
  tipo: 'lei' | 'livro' | 'ano' | 'selo' | 'busca'
  rotulo: string
  chip?: { chave: string; grupo: 'perfil' | 'regime' | 'setor' }
}

interface ArtigoLike {
  lei: string
  livro: string
  vigencia_anos?: number[]
  selos?: { perfil?: string[]; regimes?: string[]; setores?: string[] }
  numero_artigo: string
  tema: string
  titulo: string
  explicacao_simples: string
  bloco: string
}

interface Props {
  artigos: ArtigoLike[]
  lei: string
  livro: string
  ano: number
  selosAtivos: FiltroAtivoVazio['chip'][]
  busca: string
  onRemoverFiltro: (filtro: FiltroAtivoVazio) => void
}

type Condicao = (a: ArtigoLike) => boolean

function condicoesBase(lei: string, livro: string, ano: number, selosAtivos: Props['selosAtivos']) {
  const lista: Condicao[] = []
  if (lei !== 'todas') lista.push((a) => a.lei === lei)
  if (livro !== 'todos') lista.push((a) => a.livro === livro)
  lista.push((a) => (a.vigencia_anos ?? []).includes(ano))
  for (const chip of selosAtivos) {
    lista.push((a) => {
      const selos = a.selos ?? { perfil: [], regimes: [], setores: [] }
      if (chip.grupo === 'perfil') return (selos.perfil ?? []).includes(chip.chave)
      if (chip.grupo === 'regime') return (selos.regimes ?? []).includes(chip.chave)
      return (selos.setores ?? []).includes(chip.chave)
    })
  }
  return lista
}

const termoCasa = (a: ArtigoLike, termo: string) =>
  // MESMA regra da listagem (casaTermoBusca, conjunção multi-palavra): o
  // diagnóstico de filtros do estado vazio nunca diverge do filtro real.
  casaTermoBusca(
    [a.numero_artigo, a.tema, a.titulo, a.explicacao_simples, a.bloco].join(' '),
    termo,
  )

export function EstadoVazioInteligente({
  artigos,
  lei,
  livro,
  ano,
  selosAtivos,
  busca,
  onRemoverFiltro,
}: Props) {
  type TipoFiltro = 'lei' | 'livro' | 'ano' | 'selo' | 'busca'

  /** Conta resultados mantendo todos os filtros MENOS o do tipo indicado. */
  const contagemSem = (tipo: TipoFiltro): number => {
    // Recalcula explicitamente — mais legível do que indexar condicoesBase.
    const conds: Condicao[] = []
    if (lei !== 'todas' && tipo !== 'lei') conds.push((a) => a.lei === lei)
    if (livro !== 'todos' && tipo !== 'livro') conds.push((a) => a.livro === livro)
    if (tipo !== 'ano') conds.push((a) => (a.vigencia_anos ?? []).includes(ano))
    if (tipo !== 'selo') {
      for (const chip of selosAtivos) {
        conds.push((a) => {
          const selos = a.selos ?? { perfil: [], regimes: [], setores: [] }
          if (chip.grupo === 'perfil') return (selos.perfil ?? []).includes(chip.chave)
          if (chip.grupo === 'regime') return (selos.regimes ?? []).includes(chip.chave)
          return (selos.setores ?? []).includes(chip.chave)
        })
      }
    }
    return artigos.filter((a) => conds.every((c) => c(a))).length
  }

  // Filtros estruturais ativos (com contagem "sem ele").
  const filtrosAtivos = useMemo(() => {
    const lista: FiltroAtivoVazio[] = []
    if (lei !== 'todas') lista.push({ tipo: 'lei', rotulo: `Lei: ${lei}`, chip: undefined })
    if (livro !== 'todos') lista.push({ tipo: 'livro', rotulo: `Livro/Bloco: ${livro}` })
    if (ano !== 2033) lista.push({ tipo: 'ano', rotulo: `Ano: ${ano}` })
    for (const chip of selosAtivos)
      lista.push({ tipo: 'selo', rotulo: `Selo: ${rotuloSelo(chip.chave)}`, chip })
    return lista
  }, [lei, livro, ano, selosAtivos])

  const termoBusca = busca.trim()
  // "Tem busca" usa a MESMA divisão de palavras do casamento (palavrasDeBusca):
  // um termo que, depois da normalização, é só pontuação/espaço não é busca.
  const temBusca = palavrasDeBusca(termoBusca).length > 0

  // Existe material que atenda TODOS os filtros estruturais sem a busca?
  const semBusca = useMemo(() => {
    const conds = condicoesBase(lei, livro, ano, selosAtivos)
    return artigos.filter((a) => conds.every((c) => c(a))).length
  }, [artigos, lei, livro, ano, selosAtivos])

  // Existe material que só falhou por causa da busca?
  const comBuscaSemOutros = useMemo(() => {
    if (!temBusca) return 0
    return artigos.filter((a) => termoCasa(a, termoBusca)).length
  }, [artigos, termoBusca, temBusca])

  // Algum filtro isolado (removendo só ele) traz resultados?
  const algumFiltroIsoladoAjuda = filtrosAtivos.some((f) => contagemSem(f.tipo) > 0)

  const semNenhumMaterial = !algumFiltroIsoladoAjuda && semBusca === 0 && comBuscaSemOutros === 0

  return (
    <Card>
      <CardContent className="py-8">
        <p className="text-center font-medium" role="status" aria-live="polite">
          {semNenhumMaterial
            ? 'Este recorte ainda não tem material: a matriz é construída por blocos e novos setores entram em levas futuras.'
            : temBusca && semBusca === 0
              ? 'A busca não casa com nenhum artigo deste recorte — tente outro termo ou remova um filtro abaixo.'
              : 'Nenhum artigo para esta combinação de filtros — remova um deles abaixo para ver o material disponível.'}
        </p>

        {(filtrosAtivos.length > 0 || temBusca) && (
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5">
            {filtrosAtivos.map((f) => {
              return (
                <Button
                  key={`${f.tipo}:${f.chip?.chave ?? f.rotulo}`}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onRemoverFiltro(f)}
                  className="h-7 gap-1 px-2 text-xs"
                  aria-label={`Remover filtro ${f.rotulo}`}
                >
                  {f.rotulo}
                  <X className="h-3 w-3" aria-hidden="true" />
                </Button>
              )
            })}
            {temBusca && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  onRemoverFiltro({ tipo: 'busca', rotulo: `Busca: "${busca.trim()}"` })
                }
                className="h-7 gap-1 px-2 text-xs"
                aria-label={`Remover busca ${busca.trim()}`}
              >
                Busca: “{busca.trim()}”
                <X className="h-3 w-3" aria-hidden="true" />
              </Button>
            )}
          </div>
        )}

        {semNenhumMaterial && (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Exemplo: o setor Financeiro ainda não tem artigos nesta consulta — use os chips de selo
            para ver os recortes já publicados (Comércio, Indústria, Serviços, Agro, Imobiliário…).
          </p>
        )}
        {!semNenhumMaterial && algumFiltroIsoladoAjuda && (
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Clique no “×” do filtro que zerou os resultados — os outros filtros continuam valendo.
          </p>
        )}
      </CardContent>
    </Card>
  )
}
