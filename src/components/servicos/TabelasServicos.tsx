/**
 * Fatia 3 — Tabelas navegáveis do módulo "Serviços na Reforma":
 *   1. Tabela cClassTrib (coleção cclass_trib_nfse) com filtros por CST pai,
 *      por redução, por documento (NFS-e/NF-e) e busca por código/nome;
 *   2. Tabela Reduções LC 214 (coleção reducoes_servicos_lc214) com condição,
 *      artigo e chip de segurança.
 *
 * Degradação elegante: coleção vazia/falha → estado vazio amigável (nunca
 * quebra a página). Seeds parciais por desenho → nota de "base em carga".
 * Dropdowns em <select> nativo (Radix Select morre por pointerdown nesta
 * família de telas — padrão SelectAcaoChecklist).
 */
import { useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { CClassTribNfse, ReducaoServicosLc214 } from '@/services/servicosReforma'
import type { SegurancaFicha } from '@/lib/servicosReforma'

const ROTULO_SEGURANCA: Record<SegurancaFicha, string> = {
  lista_oficial: 'Lista oficial',
  conferir_condicao: 'Conferir condição',
  validar_contador: 'Validar',
  regra_geral: 'Regra geral',
}

function normalizarTexto(t: string): string {
  return t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function ChipMarca({ marca }: { marca: string }) {
  const confirmado = marca === 'CONFIRMADO'
  return (
    <span
      className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
        confirmado
          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
          : 'bg-amber-50 text-amber-700 border border-amber-200'
      }`}
    >
      {confirmado ? 'Confirmado' : 'Validar'}
    </span>
  )
}

function NotaBaseParcial({ quantidade }: { quantidade: number }) {
  return (
    <p className="rounded-lg bg-sky-50 border border-sky-200 px-3 py-2 text-xs text-sky-900">
      Base de referência em carga ({quantidade} registro{quantidade === 1 ? '' : 's'}) — consulte o
      contador para casos não listados.
    </p>
  )
}

function EstadoVazio({ colecao, onRecarregar }: { colecao: string; onRecarregar?: () => void }) {
  return (
    <div className="rounded-lg bg-amber-50 border border-amber-200 px-4 py-6 text-center">
      <p className="text-sm font-semibold text-amber-900">
        Não foi possível carregar a base de {colecao}.
      </p>
      <p className="mt-1 text-xs text-amber-800">
        A tabela pode estar em carga ou indisponível neste momento — valide os enquadramentos com o
        contador responsável antes de qualquer decisão fiscal.
      </p>
      {onRecarregar ? (
        <Button size="sm" variant="outline" className="mt-3" onClick={onRecarregar}>
          <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
          Entrar / recarregar tabelas
        </Button>
      ) : null}
    </div>
  )
}

function formatarReducao(v: number): string {
  return v > 0 ? `${v.toFixed(0)}%` : '—'
}

function TabelaCClassTrib({
  lista,
  carregando,
  onRecarregar,
}: {
  lista: CClassTribNfse[]
  carregando: boolean
  onRecarregar?: () => void
}) {
  const [busca, setBusca] = useState('')
  const [cstPai, setCstPai] = useState('TODOS')
  const [filtroReducao, setFiltroReducao] = useState('TODAS')
  const [filtroDocumento, setFiltroDocumento] = useState('TODOS')

  const cstPais = useMemo(
    () =>
      Array.from(new Set(lista.map((c) => c.cst_pai).filter(Boolean))).sort((a, b) =>
        a.localeCompare(b),
      ),
    [lista],
  )

  const filtrada = useMemo(() => {
    const termo = normalizarTexto(busca.trim())
    return lista.filter((c) => {
      if (cstPai !== 'TODOS' && c.cst_pai !== cstPai) return false
      if (filtroReducao === 'COM_REDUCAO' && c.reducao_ibs <= 0 && c.reducao_cbs <= 0) return false
      if (filtroReducao === 'SEM_REDUCAO' && (c.reducao_ibs > 0 || c.reducao_cbs > 0)) return false
      if (filtroDocumento === 'NFSE' && !c.doc_nfse) return false
      if (filtroDocumento === 'NFE' && !c.doc_nfe) return false
      if (termo) {
        const alvo = normalizarTexto(
          [c.codigo, c.nome_resumido, c.descricao_completa, c.cst_descricao]
            .filter(Boolean)
            .join(' '),
        )
        if (!alvo.includes(termo)) return false
      }
      return true
    })
  }, [lista, busca, cstPai, filtroReducao, filtroDocumento])

  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[180px] flex-1">
            <Label htmlFor="cclass-busca">Buscar por código ou nome</Label>
            <Input
              id="cclass-busca"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Ex.: 200025 ou Pronun"
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="cclass-cst">CST pai</Label>
            <select
              id="cclass-cst"
              value={cstPai}
              onChange={(e) => setCstPai(e.target.value)}
              className="mt-1 h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="TODOS">Todos</option>
              {cstPais.map((cst) => (
                <option key={cst} value={cst}>
                  {cst}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="cclass-reducao">Redução</Label>
            <select
              id="cclass-reducao"
              value={filtroReducao}
              onChange={(e) => setFiltroReducao(e.target.value)}
              className="mt-1 h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="TODAS">Todas</option>
              <option value="COM_REDUCAO">Com redução</option>
              <option value="SEM_REDUCAO">Sem redução</option>
            </select>
          </div>
          <div>
            <Label htmlFor="cclass-documento">Documento</Label>
            <select
              id="cclass-documento"
              value={filtroDocumento}
              onChange={(e) => setFiltroDocumento(e.target.value)}
              className="mt-1 h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="TODOS">Todos</option>
              <option value="NFSE">NFS-e</option>
              <option value="NFE">NF-e</option>
            </select>
          </div>
        </div>

        {carregando ? (
          <p className="text-sm text-gray-500">Carregando cClassTrib…</p>
        ) : lista.length === 0 ? (
          <EstadoVazio colecao="cClassTrib" onRecarregar={onRecarregar} />
        ) : (
          <>
            <NotaBaseParcial quantidade={lista.length} />
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  Tabela de códigos de classificação tributária (cClassTrib) com filtros
                </caption>
                <thead>
                  <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                    <th scope="col" className="px-3 py-2">
                      Código
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Nome
                    </th>
                    <th scope="col" className="px-3 py-2">
                      CST pai
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Red. IBS
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Red. CBS
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Docs
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Segurança
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtrada.map((c) => (
                    <tr key={c.id} className="border-t border-gray-100 align-top">
                      <td className="px-3 py-2 font-mono font-semibold text-gray-800">
                        {c.codigo}
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-medium text-gray-800">{c.nome_resumido}</span>
                        {c.descricao_completa ? (
                          <span className="block text-xs text-gray-500">
                            {c.descricao_completa}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-gray-600">{c.cst_pai}</td>
                      <td className="px-3 py-2 text-gray-600">{formatarReducao(c.reducao_ibs)}</td>
                      <td className="px-3 py-2 text-gray-600">{formatarReducao(c.reducao_cbs)}</td>
                      <td className="px-3 py-2 text-xs text-gray-600">
                        {[c.doc_nfe ? 'NF-e' : null, c.doc_nfse ? 'NFS-e' : null]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </td>
                      <td className="px-3 py-2">
                        <ChipMarca marca={c.marca} />
                      </td>
                    </tr>
                  ))}
                  {filtrada.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-3 py-6 text-center text-sm text-gray-500">
                        Nenhum código cClassTrib atende aos filtros ativos.
                      </td>
                    </tr>
                  ) : null}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-gray-500">
              {filtrada.length} de {lista.length} códigos exibidos.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  )
}

function TabelaReducoesLc214({
  lista,
  carregando,
  onRecarregar,
}: {
  lista: ReducaoServicosLc214[]
  carregando: boolean
  onRecarregar?: () => void
}) {
  return (
    <Card>
      <CardContent className="space-y-4 pt-6">
        {carregando ? (
          <p className="text-sm text-gray-500">Carregando reduções da LC 214…</p>
        ) : lista.length === 0 ? (
          <EstadoVazio colecao="reduções de serviços (LC 214)" onRecarregar={onRecarregar} />
        ) : (
          <>
            <NotaBaseParcial quantidade={lista.length} />
            <div className="overflow-x-auto rounded-lg border border-gray-200">
              <table className="w-full text-sm">
                <caption className="sr-only">
                  Tabela de reduções de alíquota por serviço na LC 214
                </caption>
                <thead>
                  <tr className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
                    <th scope="col" className="px-3 py-2">
                      Redução
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Serviço
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Condição
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Artigo
                    </th>
                    <th scope="col" className="px-3 py-2">
                      Segurança
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((r) => (
                    <tr key={r.id} className="border-t border-gray-100 align-top">
                      <td className="px-3 py-2 font-bold text-gray-800">
                        {r.reducao > 0 ? `${r.reducao.toFixed(0)}%` : '—'}
                      </td>
                      <td className="px-3 py-2">
                        <span className="font-medium text-gray-800">{r.descricao_servico}</span>
                        {r.cclass_trib_vinculados ? (
                          <span className="block text-xs font-mono text-gray-500">
                            cClassTrib: {r.cclass_trib_vinculados}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2 text-gray-600">{r.condicao || '—'}</td>
                      <td className="px-3 py-2 text-gray-600">{r.artigo || '—'}</td>
                      <td className="px-3 py-2">
                        <ChipMarca
                          marca={
                            r.marca_validar || r.seguranca !== 'lista_oficial'
                              ? 'VALIDAR'
                              : 'CONFIRMADO'
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export default function TabelasServicos({
  cclass,
  reducoes,
  carregando,
  onRecarregar,
}: {
  cclass: CClassTribNfse[]
  reducoes: ReducaoServicosLc214[]
  carregando: boolean
  /** Recuperação do EstadoVazio: renova sessão + relê as coleções (painel). */
  onRecarregar?: () => void
}) {
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Tabela navegável de cClassTrib (NFS-e)
          </h2>
          <p className="text-sm text-gray-600">
            Códigos de classificação tributária com redução separada de IBS e CBS, lidos da base do
            sistema.
          </p>
        </div>
        <TabelaCClassTrib lista={cclass} carregando={carregando} onRecarregar={onRecarregar} />
      </section>

      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">Reduções de serviços — LC 214</h2>
          <p className="text-sm text-gray-600">
            Reduções de alíquota por serviço, com condição de enquadramento, artigo da lei e chip de
            segurança.
          </p>
        </div>
        <TabelaReducoesLc214 lista={reducoes} carregando={carregando} onRecarregar={onRecarregar} />
      </section>
    </div>
  )
}
