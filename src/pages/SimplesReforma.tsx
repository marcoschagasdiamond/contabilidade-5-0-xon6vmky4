/**
 * /simples-reforma — página standalone do módulo "Simples na Reforma 2027"
 * (LC 214/2025, art. 36; Res. CGSN 196/2026).
 *
 * Renderiza o cabeçalho institucional + o conteúdo compartilhado
 * (SimplesReformaConteudo), que também alimenta o módulo embutido na
 * Calculadora IBS/CBS — zero duplicação de motor ou UI.
 *
 * Tabelas dos anexos vêm do BANCO (migração 0116). Página autenticada
 * (RotaAutenticada), padrão Layout: pt-24 sm:pt-28. Prefill via localStorage
 * só nesta página (chegadas externas / deep-link).
 */

import { Calculator } from 'lucide-react'
import SimplesReformaConteudo from '@/components/simplesReforma/SimplesReformaConteudo'

export default function SimplesReforma() {
  return (
    <div className="min-h-dvh bg-[#F8FAFC] pt-24 sm:pt-28 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Cabeçalho */}
        <div className="mb-8">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#07132B] mb-2 bg-[#D4AF37]/20 px-3 py-1 rounded-md border border-[#D4AF37]/30">
            <Calculator className="w-3.5 h-3.5" />
            Simples Nacional na Reforma
          </div>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-[#07132B]">
            Simples na Reforma 2027 — Calculadora DAS
          </h1>
          <p className="text-slate-600 text-sm sm:text-base mt-2 max-w-3xl">
            A partir de 2027 o DAS do Simples passa a conter CBS (15,33% do valor) e IBS (0,17%),
            além dos tributos extintos (IRPJ, CSLL, COFINS, PIS/Pasep, CPP, ISS, ICMS e IPI).
            Calcule o DAS de 2027–2028 com a memória de cálculo completa, passo a passo, com fonte
            legal por linha — vigência conforme Res. CGSN 196/2026.
          </p>
        </div>

        <SimplesReformaConteudo />
      </div>
    </div>
  )
}
