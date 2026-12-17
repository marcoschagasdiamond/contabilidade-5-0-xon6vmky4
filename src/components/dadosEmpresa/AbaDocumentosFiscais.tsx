// Aba única "Documentos Fiscais" de /dados-empresa (unifica as antigas abas
// Fiscal + Notas Fiscais). Traz o aviso dinâmico de meses importados no TOPO e
// três sub-abas internas: SPED EFD (importação de EFD/Balancete + XML/ZIP NFe —
// SecaoImportacaoDocumentosFiscais), XML NFe e CSV (AbaNotasFiscais). Nenhum
// componente é duplicado: os existentes são reaproveitados com a mesma
// validação, histórico e extração.

import React, { useState } from 'react'
import { FileText, ReceiptText, Table2 } from 'lucide-react'
import { SecaoImportacaoDocumentosFiscais } from '@/components/dadosEmpresa/SecaoImportacaoDocumentosFiscais'
import { AbaNotasFiscais } from '@/components/AbaNotasFiscais'
import { AvisoMesesImportados } from '@/components/dadosEmpresa/AvisoMesesImportados'
import type { DadosEmpresaPerfil } from '@/types/dadosEmpresa'
import type { ResultadoParsingSped } from '@/lib/parseSpedFiscal'
import type { ResultadoParsingLoteNfe } from '@/lib/parseNfeLote'
import type { RegistroHistoricoVinculo } from '@/lib/historicoVinculos'

const SUB_ABAS = [
  { id: 'sped', rotulo: 'SPED EFD', icone: FileText },
  { id: 'xml', rotulo: 'XML NFe', icone: ReceiptText },
  { id: 'csv', rotulo: 'CSV', icone: Table2 },
] as const
type SubAbaId = (typeof SUB_ABAS)[number]['id']

interface AbaDocumentosFiscaisProps {
  perfilAtual: DadosEmpresaPerfil
  onConfirmarImportacao: (
    novosCampos: Partial<DadosEmpresaPerfil>,
    resultado: ResultadoParsingSped,
    resultadoNfe?: ResultadoParsingLoteNfe,
  ) => Promise<void>
  disabled?: boolean
  historicoFaturamento?: RegistroHistoricoVinculo[]
  nomeEmpresa: string
}

export const AbaDocumentosFiscais: React.FC<AbaDocumentosFiscaisProps> = ({
  perfilAtual,
  onConfirmarImportacao,
  disabled = false,
  historicoFaturamento = [],
  nomeEmpresa,
}) => {
  const [subAba, setSubAba] = useState<SubAbaId>('sped')

  return (
    <div className="space-y-5">
      {/* AVISO DINÂMICO DE MESES IMPORTADOS — visível no topo, em qualquer sub-aba */}
      <AvisoMesesImportados historicoFaturamento={historicoFaturamento} perfilAtual={perfilAtual} />

      {/* Sub-abas internas */}
      <div
        role="tablist"
        aria-label="Tipos de documento fiscal para importação"
        className="inline-flex flex-wrap gap-1 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs"
      >
        {SUB_ABAS.map((aba) => {
          const Icone = aba.icone
          const ativa = subAba === aba.id
          return (
            <button
              key={aba.id}
              type="button"
              role="tab"
              aria-selected={ativa}
              onClick={() => setSubAba(aba.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-bold transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#D4AF37] ${
                ativa
                  ? 'bg-[#07132B] text-white shadow-md'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-[#07132B]'
              }`}
            >
              <Icone className="w-4 h-4" />
              {aba.rotulo}
            </button>
          )
        })}
      </div>

      {/* SPED EFD: importação de EFD Contribuições/ICMS-IPI, Balancete (CSV/XLSX)
          e XML/ZIP de NF-e — mesma seção da antiga aba Fiscal */}
      {subAba === 'sped' && (
        <SecaoImportacaoDocumentosFiscais
          perfilAtual={perfilAtual}
          onConfirmarImportacao={onConfirmarImportacao}
          disabled={disabled}
          historicoFaturamento={historicoFaturamento}
        />
      )}

      {/* XML NFe e CSV: listagem/preview/limpeza das notas fiscais reais — mesma
          aba de notas da antiga aba Notas Fiscais */}
      {(subAba === 'xml' || subAba === 'csv') && <AbaNotasFiscais nomeEmpresa={nomeEmpresa} />}
    </div>
  )
}

export default AbaDocumentosFiscais
