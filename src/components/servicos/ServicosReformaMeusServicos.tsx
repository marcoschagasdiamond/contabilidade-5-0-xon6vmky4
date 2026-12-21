/**
 * Tela 1 da fatia 2 — "Meus Serviços": triagem em lote (modelo da aba MEUS
 * SERVIÇOS da planilha do usuário).
 *
 * Cola a lista de códigos do cliente (item LC 116, subitem NBS ou cClassTrib,
 * um por linha, tolerante a vírgula/espaço), resolve contra itens_lc116_nbs +
 * cclass_trib_nfse, mostra contadores no topo, tabela por linha com ficha
 * ("o que conferir", cClassTrib, base legal, tipo) e R$ por linha (motor da
 * fatia 1). Linhas não encontradas ficam em bloco separado no fim.
 */
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import ChipSeguranca from '@/components/servicos/ChipSeguranca'
import {
  calcularLinha,
  contarTriagem,
  dividirLinhasCodigo,
  oQueConferir,
  resolverCodigo,
  rotuloSituacao,
  rotuloTipo,
  type LinhaResultado,
} from '@/lib/servicosReformaTriagem'
import { fmtPct } from '@/lib/servicosReforma'
import type { ParametroAno, ItemLc116Nbs } from '@/lib/servicosReforma'
import type { CClassTribNfse } from '@/services/servicosReforma'

const ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

interface Props {
  itens: ItemLc116Nbs[]
  cclass: CClassTribNfse[]
  parametros: ParametroAno[]
  carregando: boolean
}

interface ValorLinha {
  [bruto: string]: string
}

export default function MeusServicos({ itens, cclass, parametros, carregando }: Props) {
  const [listaColada, setListaColada] = useState('')
  const [valorLinha, setValorLinha] = useState<ValorLinha>({})
  const [ano, setAno] = useState(2027)
  const [analisado, setAnalisado] = useState<string | null>(null)

  const ccPorCodigo = useMemo(() => {
    const mapa = new Map<string, CClassTribNfse>()
    for (const c of cclass) mapa.set(c.codigo, c)
    return mapa
  }, [cclass])

  const codigos = useMemo(
    () => (analisado === null ? [] : dividirLinhasCodigo(analisado)),
    [analisado],
  )

  const linhas: LinhaResultado[] = useMemo(
    () =>
      codigos.map((bruto) => {
        const ficha = resolverCodigo(bruto, itens, ccPorCodigo)
        return ficha ? { bruto, ...ficha } : { bruto }
      }),
    [codigos, itens, ccPorCodigo],
  )

  const contadores = useMemo(
    () => contarTriagem(linhas, itens, ccPorCodigo),
    [linhas, itens, ccPorCodigo],
  )
  const encontradas = linhas.filter((l) => l.ficha)
  const naoEncontradas = linhas.filter((l) => !l.ficha)

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Meus Serviços — triagem em lote</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div>
            <Label htmlFor="lista-codigos">
              Cole aqui a lista de códigos (um por linha — item LC 116, NBS ou cClassTrib; vírgula e
              espaço também são aceitos)
            </Label>
            <Textarea
              id="lista-codigos"
              className="mt-1 min-h-32 font-mono text-sm"
              placeholder={'1.03\n010303110000\n200056\n17.01'}
              value={listaColada}
              onChange={(e) => setListaColada(e.target.value)}
              autoComplete="off"
              aria-describedby="lista-codigos-ajuda"
            />
            <p id="lista-codigos-ajuda" className="mt-1 text-xs text-gray-500">
              A análise roda com o botão abaixo — nada é salvo, é só conferência.
            </p>
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <Label htmlFor="ano-triagem">Ano da simulação (coluna R$)</Label>
              <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))}>
                <SelectTrigger id="ano-triagem" className="w-44" aria-label="Ano da simulação">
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
            <Button
              onClick={() => setAnalisado(listaColada)}
              disabled={carregando || dividirLinhasCodigo(listaColada).length === 0}
            >
              Analisar lista
            </Button>
            {analisado !== null ? (
              <Button variant="ghost" onClick={() => setAnalisado(null)}>
                Limpar resultado
              </Button>
            ) : null}
          </div>
          {carregando ? <p className="text-sm text-gray-500">Carregando tabelas…</p> : null}
        </CardContent>
      </Card>

      {analisado !== null && !carregando ? (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contadores</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {(
                  [
                    ['Total de serviços', contadores.totalServicos],
                    ['Zerados', contadores.zerados],
                    ['Com redução parcial', contadores.comReducaoParcial],
                    ['Sem redução', contadores.semReducao],
                    ['Para conferir', contadores.paraConferir],
                    ['Não encontrado', contadores.naoEncontrado],
                  ] as const
                ).map(([rotulo, valor]) => (
                  <div key={rotulo} className="rounded-md border bg-white p-3">
                    <dt className="text-xs uppercase tracking-wide text-gray-500">{rotulo}</dt>
                    <dd className="text-xl font-bold">{valor}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          {encontradas.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Resultado por linha</CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Código digitado</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead>Situação</TableHead>
                      <TableHead>Valor do serviço (R$)</TableHead>
                      <TableHead>CBS + IBS (R$)</TableHead>
                      <TableHead>%</TableHead>
                      <TableHead>O que conferir</TableHead>
                      <TableHead>cClassTrib</TableHead>
                      <TableHead>Base legal</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead>Segurança do enquadramento</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {encontradas.map((l) => {
                      const ficha = l.ficha!
                      const calculo = calcularLinha(
                        ficha,
                        Number((valorLinha[l.bruto] ?? '').replace(',', '.')),
                        ano,
                        parametros,
                      )
                      return (
                        <TableRow key={`${l.bruto}-${ficha.cclass}`}>
                          <TableCell className="font-mono text-xs">{l.bruto}</TableCell>
                          <TableCell className="max-w-56 text-sm">{ficha.descricao}</TableCell>
                          <TableCell className="text-sm">{rotuloSituacao(ficha)}</TableCell>
                          <TableCell>
                            <Input
                              aria-label={`Valor do serviço para ${l.bruto}`}
                              className="w-28"
                              inputMode="decimal"
                              autoComplete="off"
                              placeholder="0,00"
                              value={valorLinha[l.bruto] ?? ''}
                              onChange={(e) =>
                                setValorLinha((m) => ({ ...m, [l.bruto]: e.target.value }))
                              }
                            />
                          </TableCell>
                          <TableCell className="whitespace-nowrap font-semibold">
                            {calculo ? calculo.textoR$ : '—'}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm">
                            {calculo ? `${fmtPct(calculo.pctEfetiva)}` : '—'}
                          </TableCell>
                          <TableCell className="max-w-64 text-sm">{oQueConferir(ficha)}</TableCell>
                          <TableCell className="font-mono text-xs">{ficha.cclass}</TableCell>
                          <TableCell className="max-w-56 text-xs">{ficha.baseLegal}</TableCell>
                          <TableCell className="text-sm">{rotuloTipo(l.tipo!)}</TableCell>
                          <TableCell>
                            <ChipSeguranca seguranca={ficha.seguranca} />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
                <p className="mt-2 text-xs text-gray-500">
                  R$ usa o motor da Consulta: IBS = valor × alíquota do ano × (1 − redução IBS); CBS
                  idem com redução CBS. Ano selecionado: {ano}
                  {ano >= 2028 ? ' (VALIDAR)' : ''}.
                </p>
              </CardContent>
            </Card>
          ) : null}

          {naoEncontradas.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base text-orange-900">
                  Não encontradas ({naoEncontradas.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="mb-2 text-sm text-orange-900">
                  Revise o código — não casou com item da LC 116, subitem NBS nem cClassTrib.
                </p>
                <ul className="list-inside list-disc font-mono text-sm">
                  {naoEncontradas.map((l) => (
                    <li key={l.bruto}>{l.bruto}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  )
}
