import { useMemo, useState } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { type ItemLc116Nbs, type ParametroAno } from '@/lib/servicosReforma'
import { calcularServico, fmtBrl, fmtPct, type ResultadoServico } from '@/lib/servicosReforma'

const ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

function AvisosValidar({ resultado }: { resultado: ResultadoServico }) {
  if (resultado.avisos.length === 0) return null
  return (
    <div role="alert" className="space-y-2">
      {resultado.avisos.map((a) => (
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

function Cartao({ titulo, valor, detalhe }: { titulo: string; valor: string; detalhe?: string }) {
  return (
    <div className="rounded-md border bg-white p-3">
      <div className="text-xs uppercase tracking-wide text-gray-500">{titulo}</div>
      <div className="text-lg font-bold">{valor}</div>
      {detalhe ? <div className="text-xs text-gray-500">{detalhe}</div> : null}
    </div>
  )
}

interface Props {
  /** Redução do IBS em % (do item LC 116 ou do código cClassTrib). */
  reducaoIbs: number
  /** Redução da CBS em % (do item LC 116 ou do código cClassTrib). */
  reducaoCbs: number
  parametros: ParametroAno[]
}

/**
 * Simulação de valor da ficha: IBS = valor × alíq. do ano × (1 − redução IBS);
 * CBS = valor × alíq. do ano × (1 − redução CBS). Anos 2028+ vêm com a marca
 * VALIDAR e o aviso da CBS não fixada (vindo de calcularServico).
 */
export function SimulacaoValor({ reducaoIbs, reducaoCbs, parametros }: Props) {
  const [valorTexto, setValorTexto] = useState('10000')
  const [ano, setAno] = useState(2027)

  const itemFicticio: Pick<ItemLc116Nbs, 'reducao_ibs' | 'reducao_cbs'> = useMemo(
    () => ({ reducao_ibs: reducaoIbs, reducao_cbs: reducaoCbs }),
    [reducaoIbs, reducaoCbs],
  )

  const resultado: ResultadoServico | null = useMemo(() => {
    const valor = Number(valorTexto.replace(',', '.').replace(/[^\d.]/g, ''))
    if (!Number.isFinite(valor) || valor <= 0) return null
    try {
      return calcularServico(valor, ano, itemFicticio, parametros)
    } catch {
      return null
    }
  }, [valorTexto, ano, itemFicticio, parametros])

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
            <Cartao
              titulo="IBS"
              valor={fmtBrl(resultado.ibs)}
              detalhe={`${fmtPct(resultado.aliquotaIbs)} × (1 − ${fmtPct(
                resultado.reducaoIbs,
              )}) = ${fmtPct(resultado.aliquotaIbsEfetiva)}`}
            />
            <Cartao
              titulo="CBS"
              valor={fmtBrl(resultado.cbs)}
              detalhe={`${fmtPct(resultado.aliquotaCbs)} × (1 − ${fmtPct(
                resultado.reducaoCbs,
              )}) = ${fmtPct(resultado.aliquotaCbsEfetiva)}`}
            />
            <Cartao titulo="Total (valor + IBS + CBS)" valor={fmtBrl(resultado.total)} />
          </div>
          <p className="text-xs text-gray-500">
            Marca do ano {resultado.ano}: <strong>{resultado.marca}</strong>
            {resultado.marca === 'VALIDAR' ? ' — confirme antes de precificar.' : ''}
          </p>
          <AvisosValidar resultado={resultado} />
        </div>
      ) : (
        <p className="mt-3 text-sm text-gray-500">Informe um valor maior que zero para simular.</p>
      )}
    </div>
  )
}
