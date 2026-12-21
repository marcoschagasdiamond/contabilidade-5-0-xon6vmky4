import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import Layout from '@/components/Layout'
import {
  buscarItensServicos,
  listarCClassTribNfse,
  listarParametrosServicosReforma,
  type CClassTribNfse,
} from '@/services/servicosReforma'
import type { ItemLc116Nbs, ParametroAno } from '@/lib/servicosReforma'
import {
  calcularServico,
  fmtBrl,
  fmtPct,
  type AvisoConfianca,
  type ResultadoServico,
} from '@/lib/servicosReforma'

const ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const ROTULO_SEGURANCA: Record<string, { texto: string; classe: string }> = {
  lista_oficial: { texto: 'Lista oficial', classe: 'bg-green-100 text-green-800' },
  regra_geral: { texto: 'Regra geral', classe: 'bg-blue-100 text-blue-800' },
  conferir_condicao: { texto: 'Conferir condição', classe: 'bg-amber-100 text-amber-900' },
  validar_contador: { texto: 'Validar com contador', classe: 'bg-red-100 text-red-800' },
}

const ROTULO_MARCA: Record<string, { texto: string; classe: string }> = {
  CONFIRMADO: { texto: 'CONFIRMADO', classe: 'bg-green-100 text-green-800' },
  VALIDAR: { texto: 'VALIDAR', classe: 'bg-amber-100 text-amber-900' },
}

function ChipMarca({ marca }: { marca: string }) {
  const r = ROTULO_MARCA[marca] ?? { texto: marca, classe: 'bg-gray-100 text-gray-800' }
  return (
    <span
      className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${r.classe}`}
      aria-label={`Marca de confiança: ${r.texto}`}
    >
      {r.texto}
    </span>
  )
}

function Avisos({ avisos }: { avisos: AvisoConfianca[] }) {
  if (avisos.length === 0) return null
  return (
    <div role="alert" className="space-y-2">
      {avisos.map((a) => (
        <div
          key={a.mensagem}
          className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
        >
          <strong>VALIDAR:</strong> {a.mensagem}
        </div>
      ))}
    </div>
  )
}

function SimulacaoValor({ item, parametros }: { item: ItemLc116Nbs; parametros: ParametroAno[] }) {
  const [valorTexto, setValorTexto] = useState('10000')
  const [ano, setAno] = useState(2027)

  const resultado: ResultadoServico | null = useMemo(() => {
    const valor = Number(valorTexto.replace(',', '.').replace(/[^\d.]/g, ''))
    if (!Number.isFinite(valor) || valor <= 0) return null
    try {
      return calcularServico(valor, ano, item, parametros)
    } catch {
      return null
    }
  }, [valorTexto, ano, item, parametros])

  return (
    <div className="rounded-lg border bg-slate-50 p-4">
      <h3 className="mb-3 text-base font-semibold">Simulação de valor</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="valor-servico">Valor do serviço (R$)</Label>
          <Input
            id="valor-servico"
            type="number"
            min="0"
            step="0.01"
            inputMode="decimal"
            value={valorTexto}
            onChange={(e) => setValorTexto(e.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="ano-simulacao">Ano</Label>
          <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))}>
            <SelectTrigger id="ano-simulacao" aria-label="Ano da simulação">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ANOS.map((a) => (
                <SelectItem key={a} value={String(a)}>
                  {a}
                  {a >= 2028 ? ' (VALIDAR)' : ''}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {resultado ? (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-md border bg-white p-3">
              <div className="text-xs uppercase tracking-wide text-gray-500">IBS</div>
              <div className="text-lg font-bold">{fmtBrl(resultado.ibs)}</div>
              <div className="text-xs text-gray-500">
                {fmtPct(resultado.aliquotaIbs)} × (1 − {fmtPct(resultado.reducaoIbs)}) ={' '}
                {fmtPct(resultado.aliquotaIbsEfetiva)}
              </div>
            </div>
            <div className="rounded-md border bg-white p-3">
              <div className="text-xs uppercase tracking-wide text-gray-500">CBS</div>
              <div className="text-lg font-bold">{fmtBrl(resultado.cbs)}</div>
              <div className="text-xs text-gray-500">
                {fmtPct(resultado.aliquotaCbs)} × (1 − {fmtPct(resultado.reducaoCbs)}) ={' '}
                {fmtPct(resultado.aliquotaCbsEfetiva)}
              </div>
            </div>
            <div className="rounded-md border bg-white p-3">
              <div className="text-xs uppercase tracking-wide text-gray-500">
                Total (valor + IBS + CBS)
              </div>
              <div className="text-lg font-bold">{fmtBrl(resultado.total)}</div>
            </div>
          </div>
          <Avisos avisos={resultado.avisos} />
        </div>
      ) : (
        <p className="mt-3 text-sm text-gray-500">Informe um valor maior que zero para simular.</p>
      )}
    </div>
  )
}

interface PropsConsulta {
  termoBusca: string
  onTermoBuscaChange: (v: string) => void
  cclass: CClassTribNfse[]
  itens: ItemLc116Nbs[]
  parametros: ParametroAno[]
  carregando: boolean
}

export function ConsultaServicosConteudo({
  termoBusca,
  onTermoBuscaChange,
  cclass,
  itens,
  parametros,
  carregando,
}: PropsConsulta) {
  const cclassPorCodigo = useMemo(() => {
    const mapa = new Map<string, CClassTribNfse>()
    for (const c of cclass) mapa.set(c.codigo, c)
    return mapa
  }, [cclass])

  const achados = useMemo(() => {
    if (!termoBusca.trim()) return []
    const palavras = termoBusca
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .split(/\s+/)
      .filter((p) => p.length > 0)
    if (palavras.length === 0) return []
    return itens.filter((item) => {
      const alvo = [
        item.item_lc116,
        item.subitem_nbs,
        item.descricao,
        item.chaves_busca,
        item.tratamento,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
      return palavras.every((p) => alvo.includes(p))
    })
  }, [termoBusca, itens])

  const ficha = achados[0] ?? null

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Consulta por código</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <Label htmlFor="busca-servicos">Item LC 116 ou código NBS</Label>
          <Input
            id="busca-servicos"
            placeholder="Ex.: 1.01, 015111523000, hotelaria…"
            value={termoBusca}
            onChange={(e) => onTermoBuscaChange(e.target.value)}
            autoComplete="off"
          />
          <p className="text-xs text-gray-500">
            {carregando
              ? 'Carregando tabelas…'
              : `${achados.length} resultado(s) — a ficha mostra o primeiro; afine a busca se necessário.`}
          </p>
        </CardContent>
      </Card>

      {ficha ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {ficha.item_lc116}
              {ficha.subitem_nbs ? ` · NBS ${ficha.subitem_nbs}` : ''}
              <span
                className={`inline-block rounded px-2 py-0.5 text-xs font-semibold ${
                  ROTULO_SEGURANCA[ficha.seguranca]?.classe ?? 'bg-gray-100 text-gray-800'
                }`}
              >
                {ROTULO_SEGURANCA[ficha.seguranca]?.texto ?? ficha.seguranca}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-500">Descrição</div>
              <div>{ficha.descricao}</div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <div className="text-xs uppercase tracking-wide text-gray-500">
                  cClassTrib eleito
                </div>
                <div className="font-medium">
                  {ficha.cclass_trib}
                  {cclassPorCodigo.get(ficha.cclass_trib)
                    ? ` — ${cclassPorCodigo.get(ficha.cclass_trib)!.nome_resumido}`
                    : ''}
                </div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-gray-500">Tratamento</div>
                <div>{ficha.tratamento}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-gray-500">Redução IBS</div>
                <div>{fmtPct(ficha.reducao_ibs ?? 0)}</div>
              </div>
              <div>
                <div className="text-xs uppercase tracking-wide text-gray-500">Redução CBS</div>
                <div>{fmtPct(ficha.reducao_cbs ?? 0)}</div>
              </div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-500">
                O que conferir (condição)
              </div>
              <div>{ficha.condicao || '—'}</div>
            </div>
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-500">
                Local de incidência do IBS
              </div>
              <div>{ficha.local_incidencia_ibs || '—'}</div>
            </div>
            {ficha.outros_cclass_possiveis ? (
              <div>
                <div className="text-xs uppercase tracking-wide text-gray-500">
                  Outros cClassTrib possíveis
                </div>
                <div>{ficha.outros_cclass_possiveis}</div>
              </div>
            ) : null}
            <div>
              <div className="text-xs uppercase tracking-wide text-gray-500">Base legal</div>
              <div>{ficha.base_legal || '—'}</div>
            </div>

            {ficha.varia_por_nbs ? (
              <div
                role="note"
                className="rounded border border-blue-300 bg-blue-50 p-3 text-sm text-blue-900"
              >
                Varia por NBS — veja a tabela completa.
              </div>
            ) : null}

            <SimulacaoValor item={ficha} parametros={parametros} />

            <footer className="border-t pt-3 text-xs text-gray-500">
              Não inclui ISS, IRPJ, CSLL, retenções nem créditos.
            </footer>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-gray-500">
            {termoBusca.trim()
              ? 'Nada encontrado — tente o item da LC 116 (ex. 1.01), o código NBS (ex. 015111523000) ou uma palavra da descrição.'
              : 'Digite um item da LC 116 ou um código NBS para ver a ficha completa com simulação.'}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

/** Página standalone — usada direto na rota /servicos-reforma-consulta. */
export default function ConsultaServicosReforma() {
  const [termoBusca, setTermoBusca] = useState('')
  const [cclass, setCclass] = useState<CClassTribNfse[]>([])
  const [itens, setItens] = useState<ItemLc116Nbs[]>([])
  const [parametros, setParametros] = useState<ParametroAno[]>([])
  const [carregando, setCarregando] = useState(true)

  useEffect(() => {
    let vivo = true
    ;(async () => {
      const [c, i, p] = await Promise.all([
        listarCClassTribNfse(),
        listarItensLc116Nbs(),
        listarParametrosServicosReforma(),
      ])
      if (!vivo) return
      setCclass(c)
      setItens(i)
      setParametros(p)
      setCarregando(false)
    })()
    return () => {
      vivo = false
    }
  }, [])

  return (
    <Layout>
      <div className="min-h-dvh bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl space-y-6 px-4 pb-16">
          <div>
            <h1 className="text-2xl font-bold">Serviços na Reforma — Consulta</h1>
            <p className="mt-1 text-sm text-gray-600">
              Ficha completa por item da LC 116 / subitem NBS, com cClassTrib, reduções separadas de
              IBS/CBS, condição a conferir, local de incidência e simulação de valor.
            </p>
          </div>
          <ConsultaServicosConteudo
            termoBusca={termoBusca}
            onTermoBuscaChange={setTermoBusca}
            cclass={cclass}
            itens={itens}
            parametros={parametros}
            carregando={carregando}
          />
          <div className="text-center">
            <Button asChild variant="ghost">
              <Link to="/reforma-tributaria">Voltar ao hub da Reforma Tributária</Link>
            </Button>
          </div>
        </div>
      </div>
    </Layout>
  )
}
