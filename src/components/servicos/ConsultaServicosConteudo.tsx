/**
 * Conteúdo da tela "Consulta por código" (fatia 1) — movido para cá na fatia 2
 * para o wrapper da página (query param) ficar fino e compartilhar o carregamento
 * das 4 coleções entre as 3 seções.
 *
 * Busca unificada por item da LC 116, subitem da NBS ou código cClassTrib
 * (000001, 200027, 200056…) com AUTOCOMPLETE (dropdown de sugestões clicáveis)
 * e BUSCA TOLERANTE (ignora pontuação de código, acentos e caixa — lib
 * servicosBusca.ts, compartilhada com o padrão matrizArtigos.ts).
 *
 * Estado vazio honesto: se o termo não casa nada, a tela diz que o código não
 * está na carga atual (12 cClassTrib + 4 itens LC 116 × NBS) e LISTA o que
 * existe como chips clicáveis — sem resposta vazia em silêncio. Se as tabelas
 * vierem VAZIAS (sessão expirada/falha de carregamento), mostra aviso de
 * sessão (distingue do caso "base parcial").
 *
 * Contrato: motor puro em src/lib/servicosReforma.ts (calcularServico) +
 * leitura PocketBase em src/services/servicosReforma.ts (listar e buscar).
 */
import { useMemo } from 'react'
import { LogIn } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import ChipSeguranca from '@/components/servicos/ChipSeguranca'
import AutocompleteServicos from '@/components/servicos/AutocompleteServicos'
import { SimulacaoValor } from '@/components/servicos/SimulacaoValor'
import { type CClassTribNfse, type ReducaoServicosLc214 } from '@/services/servicosReforma'
import type { ItemLc116Nbs, ParametroAno, SegurancaFicha } from '@/lib/servicosReforma'
import { fmtPct } from '@/lib/servicosReforma'
import {
  alvoBuscaCclass,
  alvoBuscaItem,
  casaBuscaServicos,
  palavrasServicos,
  sugerirServicos,
  type SugestaoServico,
} from '@/lib/servicosBusca'

/** Ficha unificada: vem de um item da matriz ou diretamente de um cClassTrib. */
interface FichaServico {
  titulo: string
  descricao: string
  cclass: string
>>>>>>>
  nomeCclass?: string
  tratamento: string
  reducaoIbs: number
  reducaoCbs: number
  seguranca: SegurancaFicha
  condicao: string
  localIncidenciaIbs: string
  outrosCclass?: string
  baseLegal: string
  linkNorma?: string
  variaPorNbs: boolean
}

function fichaDoItem(
  item: ItemLc116Nbs,
  cclassPorCodigo: Map<string, CClassTribNfse>,
): FichaServico {
  const cclass = cclassPorCodigo.get(item.cclass_trib)
  return {
    titulo: `Item ${item.item_lc116} da LC 116${item.subitem_nbs ? ` · NBS ${item.subitem_nbs}` : ''}`,
    descricao: item.descricao,
    cclass: item.cclass_trib,
    nomeCclass: cclass?.nome_resumido,
    tratamento: item.tratamento,
    reducaoIbs: item.reducao_ibs ?? 0,
    reducaoCbs: item.reducao_cbs ?? 0,
    seguranca: item.seguranca,
    condicao: item.condicao,
    localIncidenciaIbs: item.local_incidencia_ibs,
    outrosCclass: item.outros_cclass_possiveis,
    baseLegal: item.base_legal,
    linkNorma: cclass?.link_norma,
    variaPorNbs: !!item.varia_por_nbs,
  }
}

function fichaDoCclass(c: CClassTribNfse): FichaServico {
  return {
    titulo: `cClassTrib ${c.codigo} — ${c.nome_resumido}`,
    descricao: c.descricao_completa,
    cclass: c.codigo,
    nomeCclass: c.nome_resumido,
    tratamento: `${c.cst_descricao} (IBS −${fmtPct(c.reducao_ibs ?? 0)} / CBS −${fmtPct(c.reducao_cbs ?? 0)})`,
    reducaoIbs: c.reducao_ibs ?? 0,
    reducaoCbs: c.reducao_cbs ?? 0,
    // Marca do próprio código: CONFIRMADO cai como lista oficial; senão validar.
    seguranca: c.marca === 'CONFIRMADO' ? 'lista_oficial' : 'validar_contador',
    condicao: c.base_legal,
    localIncidenciaIbs:
      'Conforme o local de realização da operação (LC 214/2025, art. 11) — varie por serviço.',
    baseLegal: c.base_legal,
    linkNorma: c.link_norma,
    variaPorNbs: false,
  }
}

function Ficha({ ficha, parametros }: { ficha: FichaServico; parametros: ParametroAno[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {ficha.titulo}
          <ChipSeguranca seguranca={ficha.seguranca} />
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <div className="text-xs uppercase tracking-wide text-gray-500">Descrição</div>
          <div>{ficha.descricao}</div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500">cClassTrib</div>
            <div className="font-medium">
              {ficha.cclass}
              {ficha.nomeCclass ? ` — ${ficha.nomeCclass}` : ''}
            </div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500">Tratamento</div>
            <div>{ficha.tratamento}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500">Redução IBS</div>
            <div className="font-semibold">{fmtPct(ficha.reducaoIbs)}</div>
          </div>
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500">Redução CBS</div>
            <div className="font-semibold">{fmtPct(ficha.reducaoCbs)}</div>
          </div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-gray-500">
            Condição / o que conferir
          </div>
          <div>{ficha.condicao || '—'}</div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-wide text-gray-500">
            Local de incidência do IBS
          </div>
          <div>{ficha.localIncidenciaIbs || '—'}</div>
        </div>
        {ficha.outrosCclass ? (
          <div>
            <div className="text-xs uppercase tracking-wide text-gray-500">
              Outros cClassTrib possíveis
            </div>
            <div>{ficha.outrosCclass}</div>
          </div>
        ) : null}
        <div>
          <div className="text-xs uppercase tracking-wide text-gray-500">Base legal</div>
          <div>
            {ficha.baseLegal || '—'}
            {ficha.linkNorma ? (
              <>
                {' — '}
                <a
                  href={ficha.linkNorma}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-700 underline hover:text-blue-900"
                >
                  abrir a norma oficial
                </a>
              </>
            ) : null}
          </div>
        </div>

        {ficha.variaPorNbs ? (
          <div
            role="note"
            className="rounded border border-blue-300 bg-blue-50 p-3 text-sm text-blue-900"
          >
            Varia por NBS — o cClassTrib eleito pode mudar conforme o subitem; confira a tabela
            completa.
          </div>
        ) : null}

        <SimulacaoValor
          reducaoIbs={ficha.reducaoIbs}
          reducaoCbs={ficha.reducaoCbs}
          parametros={parametros}
        />

        <footer className="border-t pt-3 text-xs text-gray-500">
          Simulação só de IBS/CBS — não inclui ISS, IRPJ/CSLL, retenções nem créditos. Fontes:
          tabela cClassTrib (ITC IT 2025.002 v1.71), LC 214/2025 e Res. Senado 61/2026.
        </footer>
      </CardContent>
    </Card>
  )
}

function ListaReducoes({ reducoes }: { reducoes: ReducaoServicosLc214[] }) {
  if (reducoes.length === 0) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Reduções da LC 214/2025 aplicáveis a serviços</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {reducoes.map((r) => (
            <li key={r.id} className="py-2 text-sm">
              <span className="font-semibold">{fmtPct(r.reducao ?? 0)}</span>
              {' — '}
              {r.descricao_servico} <span className="text-gray-500">({r.artigo})</span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}

/** Chips clicáveis: lista o que EXISTE na base (autocomplete/estado vazio). */
function GradeSugestoes({
  sugestoes,
  onEscolher,
}: {
  sugestoes: SugestaoServico[]
  onEscolher: (s: SugestaoServico) => void
}) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="Códigos disponíveis na base atual">
      {sugestoes.map((s) => (
        <li key={s.id}>
          <button
            type="button"
            onClick={() => onEscolher(s)}
            title={s.detalhe}
            className="max-w-full truncate rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-800 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {s.rotulo}
          </button>
        </li>
      ))}
    </ul>
  )
}

interface PropsConsulta {
  termoBusca: string
  onTermoBuscaChange: (v: string) => void
  itens: ItemLc116Nbs[]
  cclass: CClassTribNfse[]
  parametros: ParametroAno[]
  carregando: boolean
  reducoes: ReducaoServicosLc214[]
  /** true quando a base veio vazia por sessão/falha (≠ base parcial). */
  falhaCarregamento: boolean
  /** Standalone: abre /login; embutida na Calculadora: recarrega as tabelas. */
  onPedirLogin?: () => void
}

export default function ConsultaServicosConteudo({
  termoBusca,
  onTermoBuscaChange,
  itens,
  cclass,
  parametros,
  carregando,
  reducoes,
  falhaCarregamento,
  onPedirLogin,
}: PropsConsulta) {
  const cclassPorCodigo = useMemo(() => {
    const mapa = new Map<string, CClassTribNfse>()
    for (const c of cclass) mapa.set(c.codigo, c)
    return mapa
  }, [cclass])

  const temTermo = palavrasServicos(termoBusca).length > 0

  // Autocomplete: sugestões clicáveis enquanto digita.
  const sugestoes = useMemo(
    () => sugerirServicos(termoBusca, itens, cclass),
    [termoBusca, itens, cclass],
  )

  // Busca tolerante das fichas (mesmo casamento do autocomplete).
  const fichas: FichaServico[] = useMemo(() => {
    if (!temTermo) return []
    const porItem = itens.filter((item) =>
      casaBuscaServicos(termoBusca, alvoBuscaItem(item)),
    )
    const porCclass = cclass.filter((c) => casaBuscaServicos(termoBusca, alvoBuscaCclass(c)))
    return [...porItem.map((i) => fichaDoItem(i, cclassPorCodigo)), ...porCclass.map(fichaDoCclass)]
  }, [temTermo, termoBusca, itens, cclass, cclassPorCodigo])

  const ficha = fichas[0] ?? null

  const escolherSugestao = (s: SugestaoServico) => {
    onTermoBuscaChange(s.termoAbrir)
  }

  // TODOS os códigos da base, para o estado vazio listar o que existe.
  const todos: SugestaoServico[] = useMemo(
    () => sugerirServicos('', itens, cclass) /* vazio por contrato */ || [],
    [itens, cclass],
  )

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Consulta por código</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="busca-servicos">Item LC 116, código NBS ou cClassTrib</Label>
          <AutocompleteServicos
            id="busca-servicos"
            valor={termoBusca}
            onValorChange={onTermoBuscaChange}
            sugestoes={sugestoes}
            carregando={carregando}
            onEscolher={escolherSugestao}
          />
          <p className="text-xs text-gray-500">
            {carregando
              ? 'Carregando tabelas…'
              : temTermo
                ? `${fichas.length} resultado(s) — a ficha mostra o primeiro; afine a busca se necessário.`
                : 'Digite parte do código (com ou sem pontos) ou uma palavra da descrição — as sugestões aparecem abaixo.'}
          </p>
        </CardContent>
      </Card>

      {ficha ? (
        <Ficha ficha={ficha} parametros={parametros} />
      ) : carregando ? null : falhaCarregamento ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <LogIn className="h-8 w-8 text-amber-600" aria-hidden="true" />
            <p className="text-base font-semibold text-gray-800">
              Tabelas não carregadas — sua sessão pode ter expirado
            </p>
            <p className="max-w-md text-sm text-gray-600">
              A consulta precisa das tabelas cClassTrib e LC 116 × NBS, que só carregam com você
              logado. Entre novamente para buscar códigos e ver as fichas.
            </p>
            {onPedirLogin ? (
              <button
                type="button"
                onClick={onPedirLogin}
                className="rounded-md bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                Entrar / recarregar tabelas
              </button>
            ) : null}
          </CardContent>
        </Card>
      ) : temTermo && fichas.length === 0 ? (
        <Card>
          <CardContent className="space-y-4 py-8 text-center">
            <p className="text-sm font-semibold text-gray-800">
              O código “{termoBusca.trim()}” não está na carga atual.
            </p>
            <p className="text-sm text-gray-600">
              A base de referência do sistema traz 12 códigos cClassTrib e 4 itens da LC 116 × NBS
              — ela é parcial e ainda está sendo completada. Estes são os códigos disponíveis
              agora (clique para abrir a ficha):
            </p>
            <div className="flex justify-center">
              <GradeSugestoes sugestoes={todos} onEscolher={escolherSugestao} />
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            Digite um item da LC 116, um código NBS ou um cClassTrib para ver a ficha completa com
            simulação.
          </CardContent>
        </Card>
      )}

      <ListaReducoes reducoes={reducoes} />
    </div>
  )
}