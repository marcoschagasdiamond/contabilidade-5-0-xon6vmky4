/**
 * Módulo "Serviços na Reforma Tributária" — Consulta por código (Fatia 1).
 *
 * Busca unificada por item da LC 116, subitem da NBS ou código cClassTrib
 * (000001, 200027, 200056…). A ficha mostra cClassTrib, tratamento, reduções
 * IBS/CBS SEPARADAS, condição/o que conferir, local de incidência do IBS, base
 * legal com link, marca de segurança (verde/azul/âmbar/laranja) e simulação de
 * valor com seletor de ano 2026–2033 (componente SimulacaoValor).
 *
 * Contrato: motor puro em src/lib/servicosReforma.ts (calcularServico) +
 * leitura PocketBase em src/services/servicosReforma.ts (listar e buscar).
 */
import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { SimulacaoValor } from '@/components/servicos/SimulacaoValor'
import {
  listarCClassTribNfse,
  listarItensLc116Nbs,
  listarParametrosServicosReforma,
  listarReducoesServicosLc214,
  type CClassTribNfse,
  type ReducaoServicosLc214,
} from '@/services/servicosReforma'
import type { ItemLc116Nbs, ParametroAno, SegurancaFicha } from '@/lib/servicosReforma'
import { fmtPct } from '@/lib/servicosReforma'
import { normalizarParaBusca } from '@/services/matrizArtigos'

/** Ficha unificada: vem de um item da matriz ou diretamente de um cClassTrib. */
interface FichaServico {
  titulo: string
  descricao: string
  cclass: string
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

const ROTULO_SEGURANCA: Record<SegurancaFicha, { texto: string; classe: string }> = {
  lista_oficial: { texto: 'Lista oficial', classe: 'bg-green-100 text-green-800' },
  regra_geral: { texto: 'Regra geral', classe: 'bg-blue-100 text-blue-800' },
  conferir_condicao: { texto: 'Conferir condição', classe: 'bg-amber-100 text-amber-900' },
  validar_contador: { texto: 'Validar com contador', classe: 'bg-orange-100 text-orange-900' },
}

function ChipSeguranca({ seguranca }: { seguranca: SegurancaFicha }) {
  const r = ROTULO_SEGURANCA[seguranca] ?? {
    texto: seguranca,
    classe: 'bg-gray-100 text-gray-800',
  }
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${r.classe}`}
      aria-label={`Segurança do enquadramento: ${r.texto}`}
    >
      {r.texto}
    </span>
  )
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

interface PropsConsulta {
  termoBusca: string
  onTermoBuscaChange: (v: string) => void
  itens: ItemLc116Nbs[]
  cclass: CClassTribNfse[]
  parametros: ParametroAno[]
  carregando: boolean
}

export function ConsultaServicosConteudo({
  termoBusca,
  onTermoBuscaChange,
  itens,
  cclass,
  parametros,
  carregando,
}: PropsConsulta) {
  const cclassPorCodigo = useMemo(() => {
    const mapa = new Map<string, CClassTribNfse>()
    for (const c of cclass) mapa.set(c.codigo, c)
    return mapa
  }, [cclass])

  const palavras = useMemo(
    () =>
      normalizarParaBusca(termoBusca)
        .split(' ')
        .filter((p) => p.length > 0),
    [termoBusca],
  )

  // Busca unificada: itens da matriz (item LC 116, NBS, descrição, chaves) E
  // códigos cClassTrib (por código, nome ou descrição).
  const fichas: FichaServico[] = useMemo(() => {
    if (palavras.length === 0) return []
    const alvo = (s: string) => normalizarParaBusca(s)
    const casa = (texto: string) => {
      const t = alvo(texto)
      return palavras.every((p) => t.includes(p))
    }
    const porItem = itens.filter((item) =>
      casa(
        [
          item.item_lc116,
          item.subitem_nbs,
          item.descricao,
          item.chaves_busca,
          item.tratamento,
          item.cclass_trib,
        ]
          .filter(Boolean)
          .join(' '),
      ),
    )
    const porCclass = cclass.filter((c) =>
      casa(
        [c.codigo, c.nome_resumido, c.descricao_completa, c.cst_descricao, c.base_legal]
          .filter(Boolean)
          .join(' '),
      ),
    )
    return [...porItem.map((i) => fichaDoItem(i, cclassPorCodigo)), ...porCclass.map(fichaDoCclass)]
  }, [palavras, itens, cclass, cclassPorCodigo])

  const ficha = fichas[0] ?? null

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Consulta por código</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="busca-servicos">Item LC 116, código NBS ou cClassTrib</Label>
          <Input
            id="busca-servicos"
            placeholder="Ex.: 1.03, 010303110000, 200056, hotelaria…"
            value={termoBusca}
            onChange={(e) => onTermoBuscaChange(e.target.value)}
            autoComplete="off"
          />
          <p className="text-xs text-gray-500">
            {carregando
              ? 'Carregando tabelas…'
              : `${fichas.length} resultado(s) — a ficha mostra o primeiro; afine a busca se necessário.`}
          </p>
        </CardContent>
      </Card>

      {ficha ? (
        <Ficha ficha={ficha} parametros={parametros} />
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            {termoBusca.trim()
              ? 'Nada encontrado — tente o item da LC 116 (ex. 1.03), o código NBS (ex. 010303110000), o cClassTrib (ex. 200056) ou uma palavra da descrição.'
              : 'Digite um item da LC 116, um código NBS ou um cClassTrib para ver a ficha completa com simulação.'}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

/** Página standalone — usada direto na rota /servicos-reforma-consulta. */
export default function ConsultaServicosReforma() {
  const [termoBusca, setTermoBusca] = useState('')
  const [itens, setItens] = useState<ItemLc116Nbs[]>([])
  const [cclass, setCclass] = useState<CClassTribNfse[]>([])
  const [reducoes, setReducoes] = useState<ReducaoServicosLc214[]>([])
  const [parametros, setParametros] = useState<ParametroAno[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let vivo = true
    // listarItensLc116Nbs aqui de novo é redundante com buscarItensServicos no
    // conteúdo — mas o conteúdo precisa da lista cheia para filtrar client-side.
    ;(async () => {
      const [c, i, r, p] = await Promise.all([
        listarCClassTribNfse(),
        listarItensLc116Nbs(),
        listarReducoesServicosLc214(),
        listarParametrosServicosReforma(),
      ])
      if (!vivo) return
      setCclass(c)
      setItens(i)
      setReducoes(r)
      setParametros(p)
      setCarregando(false)
    })()
    return () => {
      vivo = false
    }
  }, [])

  return (
    <div className="min-h-dvh bg-[#F8FAFC] pt-24 sm:pt-28 pb-16">
      <div className="mx-auto max-w-4xl space-y-6 px-4 sm:px-6 lg:px-8">
        <div>
          <h1 className="text-2xl font-bold">Serviços na Reforma — Consulta</h1>
          <p className="mt-1 text-sm text-gray-600">
            Ficha completa por item da LC 116 / subitem NBS / cClassTrib, com reduções separadas de
            IBS e CBS, condição a conferir, local de incidência do IBS e simulação de valor (IBS =
            valor × alíquota do ano × (1 − redução IBS); CBS análogo).
          </p>
        </div>
        <ConsultaServicosConteudo
          termoBusca={termoBusca}
          onTermoBuscaChange={setTermoBusca}
          itens={itens}
          cclass={cclass}
          parametros={parametros}
          carregando={carregando}
        />
        <ListaReducoes reducoes={reducoes} />
        <div className="text-center">
          <Button asChild variant="ghost">
            <Link to="/reforma-tributaria">Voltar ao hub da Reforma Tributária</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
