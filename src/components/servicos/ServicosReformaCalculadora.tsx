/**
 * Tela 2 da fatia 2 — "Calculadora de serviço" (modelo da aba CALCULADORA DE
 * SERVIÇO da planilha do usuário).
 *
 * Valor do serviço + seletor de ano 2026–2033 lido de
 * parametros_servicos_reforma (mesmo padrão da Consulta, fatia 1). Mostra as 4
 * faixas de redução lado a lado (0% / 30% / 60% / 100%) com IBS, CBS e total
 * em R$ cada, usando o motor calcularServico com reduções IBS/CBS separadas.
 * Memória de cálculo expansível por faixa (fórmula + fonte). Anos 2028+ vêm
 * com marca VALIDAR + aviso fixo "CBS de 2028 ainda não fixada pelo Senado" e
 * aviso de transição do IBS para 2029+.
 */
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { calcularServico, fmtBrl, fmtPct, type ParametroAno } from '@/lib/servicosReforma'

const ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]
const FAIXAS = [
  { reducao: 0, rotulo: 'Sem redução (0%)' },
  { reducao: 30, rotulo: 'Redução 30%' },
  { reducao: 60, rotulo: 'Redução 60%' },
  { reducao: 100, rotulo: 'Redução 100%' },
]

const FONTE_FAIXA =
  'LC 214/2025 (reduções de alíquota por serviço) + Res. Senado 61/2026 (alíquotas de referência) + tabela cClassTrib (ITC IT 2025.002 v1.71)'

interface Props {
  parametros: ParametroAno[]
  carregando: boolean
}

/** Cabeçalho compartilhado entre as 4 faixas. */
function CabecalhoFaixa({
  rotulo,
  reducao,
  r,
  expandido,
  onAlternar,
}: {
  rotulo: string
  reducao: number
  r: ReturnType<typeof calcularServico> | null
  expandido: boolean
  onAlternar: () => void
}) {
  return (
    <Card className={reducao === 100 ? 'border-green-400' : undefined}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center justify-between text-base">
          {rotulo}
          {r ? (
            <Button variant="ghost" size="sm" onClick={onAlternar} aria-expanded={expandido}>
              {expandido ? 'Fechar memória' : 'Memória de cálculo'}
            </Button>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1">
        {r ? (
          <>
            <div className="flex justify-between text-sm">
              <span>IBS</span>
              <span className="font-semibold">{fmtBrl(r.ibs)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>CBS</span>
              <span className="font-semibold">{fmtBrl(r.cbs)}</span>
            </div>
            <div className="flex justify-between border-t pt-1 text-sm font-bold">
              <span>Total (valor + IBS + CBS)</span>
              <span>{fmtBrl(r.total)}</span>
            </div>
            <div className="flex justify-between text-xs text-gray-500">
              <span>Impostos (IBS + CBS)</span>
              <span>{fmtBrl(r.ibs + r.cbs)}</span>
            </div>
            {expandido ? (
              <div className="mt-2 space-y-1 rounded bg-slate-50 p-2 text-xs text-gray-700">
                <div>
                  IBS = {fmtBrl(r.valor)} × {fmtPct(r.aliquotaIbs)} × (1 − {fmtPct(r.reducaoIbs)}) ={' '}
                  {fmtBrl(r.ibs)}
                </div>
                <div>
                  CBS = {fmtBrl(r.valor)} × {fmtPct(r.aliquotaCbs)} × (1 − {fmtPct(r.reducaoCbs)}) ={' '}
                  {fmtBrl(r.cbs)}
                </div>
                <div className="text-gray-500">Fonte: {FONTE_FAIXA}</div>
                {r.avisos.map((a) => (
                  <div key={a.mensagem} className="font-medium text-amber-900">
                    VALIDAR: {a.mensagem}
                  </div>
                ))}
              </div>
            ) : null}
          </>
        ) : (
          <p className="text-sm text-gray-500">Informe o valor do serviço para calcular.</p>
        )}
      </CardContent>
    </Card>
  )
}

export default function ServicosReformaCalculadora({ parametros, carregando }: Props) {
  const [valorTexto, setValorTexto] = useState('10000')
  const [ano, setAno] = useState(2027)
  const [expandida, setExpandida] = useState<number | null>(null)

  const valor = useMemo(() => {
    const v = Number(valorTexto.replace(',', '.').replace(/[^\d.]/g, ''))
    return Number.isFinite(v) && v > 0 ? v : 0
  }, [valorTexto])

  const resultados = useMemo(
    () =>
      FAIXAS.map((f) => {
        if (valor <= 0) return { faixa: f, r: null as null | ReturnType<typeof calcularServico> }
        try {
          return {
            faixa: f,
            r: calcularServico(
              valor,
              ano,
              { reducao_ibs: f.reducao, reducao_cbs: f.reducao },
              parametros,
            ),
          }
        } catch {
          return { faixa: f, r: null }
        }
      }),
    [valor, ano, parametros],
  )

  const parametrosAno = parametros.find((p) => p.ano === ano)
  const marca = parametrosAno?.marca ?? (ano >= 2028 ? 'VALIDAR' : 'CONFIRMADO')

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Calculadora de serviço</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="valor-servico-calculadora">Valor do serviço (R$)</Label>
              <Input
                id="valor-servico-calculadora"
                type="number"
                min="0"
                step="0.01"
                inputMode="decimal"
                autoComplete="off"
                value={valorTexto}
                onChange={(e) => setValorTexto(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="ano-calculadora">Ano</Label>
              <Select value={String(ano)} onValueChange={(v) => setAno(Number(v))}>
                <SelectTrigger id="ano-calculadora" aria-label="Ano da simulação">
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
          {ano >= 2028 ? (
            <div
              role="alert"
              className="rounded border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
            >
              <strong>VALIDAR:</strong>{' '}
              {ano === 2028
                ? 'CBS de 2028 ainda não fixada pelo Senado'
                : `CBS de ${ano} ainda não fixada pelo Senado e IBS em fase de transição (${parametrosAno?.ibs ?? '?'}% da alíquota cheia).`}
            </div>
          ) : null}
          {carregando ? (
            <p className="text-sm text-gray-500">Carregando parâmetros do ano…</p>
          ) : null}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {resultados.map(({ faixa, r }) => (
          <CabecalhoFaixa
            key={faixa.reducao}
            rotulo={faixa.rotulo}
            reducao={faixa.reducao}
            r={r}
            expandido={expandida === faixa.reducao}
            onAlternar={() =>
              setExpandida((atual) => (atual === faixa.reducao ? null : faixa.reducao))
            }
          />
        ))}
      </div>

      <Card>
        <CardContent className="text-xs text-gray-500">
          Simulação só de IBS/CBS — não inclui ISS, IRPJ/CSLL, retenções nem créditos. Fórmula: IBS
          = valor × alíquota do ano × (1 − redução IBS); CBS = valor × alíquota do ano × (1 −
          redução CBS), com reduções independentes por tributo. Marca do ano {ano}:{' '}
          <strong>{marca}</strong>
          {marca === 'VALIDAR' ? ' — confirme antes de precificar.' : '.'}
        </CardContent>
      </Card>
    </div>
  )
}
