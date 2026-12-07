import React from 'react'
import type {
  TeseRecuperacaoDefinicao,
  TeseSelecaoUsuario,
  FarolRisco,
  ResultadoTese,
} from '@/types/recuperadorCreditos'
import { formatarMoeda } from '@/lib/calculadoraUtils'
import { obterRelacaoComCancelamento } from '@/lib/relacionamentoEst04'

import { Sparkles, Info } from 'lucide-react'
import type { ConfiguracoesRecuperador } from '@/types/recuperadorCreditos'
import { obterMapaTesesSugeridasPorLoteNfe } from '@/lib/ncmRecuperadorCreditos'
import type { ItemNcmImportadoReferencia } from '@/types/dadosEmpresa'
import { obterCClasTribPorNcmNbs } from '@/data/cClassTribCatalogo'

interface Props {
  tesesDefinicoes: TeseRecuperacaoDefinicao[]
  tesesSelecionadas: Record<string, TeseSelecaoUsuario>
  resultadosTeses: ResultadoTese[]
  segmento: string
  onChangeTese: (teseId: string, atualizacao: Partial<TeseSelecaoUsuario>) => void
  configuracoes?: ConfiguracoesRecuperador
  itensNcmImportados?: ItemNcmImportadoReferencia[]
}

export default function BlocoPisCofinsRecuperador({
  tesesDefinicoes,
  tesesSelecionadas,
  resultadosTeses,
  segmento,
  onChangeTese,
  configuracoes,
  itensNcmImportados,
}: Props) {
  const tesesPis = tesesDefinicoes.filter((t) => t.modulo === 'pis_cofins')

  // Mapa de sugestões alimentado por NCMs importados do lote de NF-e
  const mapaSugeridosNfe = React.useMemo(() => {
    return obterMapaTesesSugeridasPorLoteNfe(itensNcmImportados)
  }, [itensNcmImportados])

  const mapaResultados = React.useMemo(() => {
    const map: Record<string, ResultadoTese> = {}
    resultadosTeses.forEach((r) => {
      map[r.teseId] = r
    })
    return map
  }, [resultadosTeses])

  const totalModuloCorrigido = tesesPis.reduce((acc, t) => {
    const res = mapaResultados[t.id]
    return acc + (res?.ativa ? res.totalCorrigido : 0)
  }, 0)

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-[#07132B] uppercase tracking-wide">
              Bloco 2 • Teses de PIS / COFINS (Com Farol de Risco)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Checklist filtrado para o setor{' '}
              <strong className="text-[#07132B]">{segmento || 'Geral'}</strong> ({tesesPis.length}{' '}
              {tesesPis.length === 1 ? 'tese aplicável' : 'teses aplicáveis'}).
            </p>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-bold block">
              Total Recuperável PIS/COFINS (60 Meses c/ SELIC)
            </span>
            <span className="text-base font-bold text-emerald-600 font-mono">
              {formatarMoeda(totalModuloCorrigido)}
            </span>
          </div>
        </div>

        {/* NOTA DE TESE REGULAMENTAR — art. 602 do Decreto 12.955/2026 (argumento comercial) */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-600 text-white">
              Tese Regulamentar • Art. 602
            </span>
            <span className="text-[10px] font-mono text-emerald-800">Decreto 12.955/2026</span>
          </div>
          <p className="text-[11px] text-emerald-900 leading-relaxed">
            <strong>Créditos de PIS/Cofins sobrevivem à extinção dos tributos:</strong> saldos de
            PIS/Cofins regularmente escriturados permanecem compensáveis com a CBS, mediante pedido
            (ou ressarcíveis), mesmo após a extinção desses tributos na Reforma Tributária.
            Levantamento retroativo de 60 meses com SELIC — o argumento comercial do Bloco 2
            permanece válido após a transição.
          </p>
        </div>

        <div className="space-y-4 pt-5">
          {tesesPis.map((tese) => {
            const selecao = tesesSelecionadas[tese.id] || {
              teseId: tese.id,
              ativa: true,
              farol: tese.riscoPadrao,
              percentualBaseCustomizado: tese.percentualEstimadoPadrao,
            }
            const res = mapaResultados[tese.id]
            const ativa = selecao.ativa
            const farol = selecao.farol

            const relacaoEst04 = tese.relacionadaEst04 ? obterRelacaoComCancelamento(tese) : null

            // Destaques contextuais da Fase 1 (Dados da Empresa) - SOMENTE INDICAÇÃO VISUAL, NUNCA MARCA/DESMARCA
            const destaquesFase1: { rotulo: string; motivo: string; destaque: boolean }[] = []

            const temMonofasicos =
              !!configuracoes?.presencaMonofasicos ||
              Number(configuracoes?.perfilInsumosMonofasicos ?? 0) > 0
            const temEnergeticos = !!configuracoes?.insumosEnergeticos
            const temIntangiveis = !!configuracoes?.intangiveisRoyalties
            const temImobilizado = Number(configuracoes?.imobilizadoUltimos5Anos ?? 0) > 0

            // Tema 69 (Exclusão do ICMS da base do PIS/Cofins) / Tema 118 (Exclusão do ISS)
            if (tese.id === 'tese_pis_01') {
              destaquesFase1.push({
                rotulo: 'Tese Mestra (Tema 69 / STF)',
                motivo:
                  'Você possui parâmetros fiscais informados em Dados da Empresa pertinentes à tese do século.',
                destaque: true,
              })
            }

            if (tese.id === 'tese_pis_02') {
              destaquesFase1.push({
                rotulo: 'Exclusão de Tributos da Base (Tema 118 / STF)',
                motivo:
                  'Aplicável sobre aquisições e receitas tributadas à alíquota cheia/reduzida informadas no perfil de insumos.',
                destaque: true,
              })
            }

            // Tema 201 (Monofásicos / PIS/Cofins)
            if (tese.id === 'tese_pis_04' && temMonofasicos) {
              const cats = (configuracoes?.categoriasMonofasicos || []).join(', ')
              destaquesFase1.push({
                rotulo: 'Você indicou insumos/produtos monofásicos',
                motivo: `Parâmetro cadastrado em Dados da Empresa (${configuracoes?.perfilInsumosMonofasicos || 0}% do perfil${cats ? ` • Categorias: ${cats}` : ''}). Seleção de tese permanece manual.`,
                destaque: true,
              })
            }

            // Tema 329 / Conceito de Insumos (Energéticos e Intangíveis)
            if (tese.id === 'tese_pis_03') {
              if (temEnergeticos) {
                destaquesFase1.push({
                  rotulo: 'Você indicou insumos energéticos',
                  motivo:
                    'Parâmetro cadastrado em Dados da Empresa (energia elétrica / vapor industrial na operação). Seleção manual.',
                  destaque: true,
                })
              }
              if (temIntangiveis) {
                destaquesFase1.push({
                  rotulo: 'Você indicou intangíveis e royalties',
                  motivo:
                    'Parâmetro cadastrado em Dados da Empresa (software, marcas e licenças). Seleção manual.',
                  destaque: true,
                })
              }
            }

            // LC 87 / Imobilizado e créditos de ICMS/PIS/COFINS
            if (tese.id === 'tese_pis_05' && temImobilizado) {
              destaquesFase1.push({
                rotulo: 'Investimento em imobilizado informado',
                motivo: `Investimentos de R$ ${Number(configuracoes?.imobilizadoUltimos5Anos || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} nos últimos 5 anos cadastrados em Dados da Empresa.`,
                destaque: true,
              })
            }

            const possuiDestaqueAtivo = destaquesFase1.length > 0

            return (
              <div
                key={tese.id}
                className={`p-4 rounded-xl border transition-all ${
                  ativa
                    ? 'bg-white border-slate-300 shadow-sm'
                    : possuiDestaqueAtivo
                      ? 'bg-amber-50/20 border-amber-200/80 shadow-xs'
                      : 'bg-slate-50/70 border-slate-200 opacity-60'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  {/* LADO ESQUERDO: CHECKBOX, CÓDIGO, TÍTULO E DESCRIÇÃO */}
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <input
                      type="checkbox"
                      checked={ativa}
                      onChange={(e) => onChangeTese(tese.id, { ativa: e.target.checked })}
                      className="mt-1 w-4 h-4 rounded border-slate-300 text-[#07132B] focus:ring-[#D4AF37]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-[#07132B] text-[#D4AF37]">
                          {tese.codigo}
                        </span>
                        {((selecao as any).origem === 'ncm_sugerido' ||
                          mapaSugeridosNfe[tese.id]) && (
                          <span
                            className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-[#07132B] text-[#D4AF37] border border-[#D4AF37]/40 shadow-xs"
                            title={
                              mapaSugeridosNfe[tese.id]?.descricao
                                ? `Sugerido pelo NCM ${mapaSugeridosNfe[tese.id].ncmReferencia} (${mapaSugeridosNfe[tese.id].descricao}) do lote de NF-e importado. Seleção manual livre.`
                                : 'Sugerido via NCM. Seleção manual livre.'
                            }
                          >
                            Sugerido via NCM{' '}
                            {(selecao as any).ncmReferencia
                              ? `(${(selecao as any).ncmReferencia})`
                              : mapaSugeridosNfe[tese.id]?.ncmReferencia
                                ? `(${mapaSugeridosNfe[tese.id].ncmReferencia})`
                                : ''}
                          </span>
                        )}
                        {(() => {
                          const ncmReferenciaCClassTrib =
                            (selecao as any).ncmReferencia ||
                            mapaSugeridosNfe[tese.id]?.ncmReferencia
                          const entradaCClassTrib = ncmReferenciaCClassTrib
                            ? obterCClasTribPorNcmNbs(ncmReferenciaCClassTrib)
                            : undefined
                          return entradaCClassTrib ? (
                            <span
                              className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-[#D4AF37]/15 text-[#07132B] border border-[#D4AF37]/60 shadow-xs"
                              title={`Sugerido via cClassTrib ${entradaCClassTrib.codigo} — ${entradaCClassTrib.descricao}. Fundamentação legal: ${entradaCClassTrib.fundamentacaoLegal}. Seleção manual livre.`}
                            >
                              Sugerido via cClassTrib {entradaCClassTrib.codigo}
                            </span>
                          ) : null
                        })()}
                        {relacaoEst04 && (
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-slate-100 text-[#07132B] border border-[#D4AF37]/60 shadow-xs">
                            Relacionada à EST-04
                          </span>
                        )}
                        {destaquesFase1.map((d, idx) => (
                          <span
                            key={idx}
                            className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full font-bold bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs"
                            title={d.motivo}
                          >
                            <Sparkles className="w-3 h-3 text-[#D4AF37]" />
                            {d.rotulo}
                          </span>
                        ))}
                        <h4 className="text-xs font-bold text-[#07132B]">{tese.titulo}</h4>
                      </div>
                      {destaquesFase1.length > 0 && (
                        <div className="mb-2 p-2 rounded-lg bg-amber-50/80 border border-amber-200/80 text-[11px] text-amber-900 flex items-start gap-1.5">
                          <Info className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                          <div className="space-y-0.5">
                            {destaquesFase1.map((d, i) => (
                              <p key={i}>
                                <strong>Contexto cadastral:</strong> {d.motivo}
                              </p>
                            ))}
                          </div>
                        </div>
                      )}
                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded inline-block mb-1.5 border border-emerald-200">
                        {tese.fundamento}
                      </span>
                      <p className="text-xs text-slate-600 leading-relaxed mb-2">
                        {tese.descricao}
                      </p>
                      <div className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                        <strong className="text-slate-700">Justificativa técnica:</strong>{' '}
                        {tese.justificativaRisco}
                      </div>
                    </div>
                  </div>

                  {/* LADO DIREITO: SELETOR DE FAROL, PERCENTUAL & VALOR APURADO */}
                  <div className="flex flex-col sm:flex-row md:flex-col items-end gap-3 shrink-0 pt-2 md:pt-0">
                    {/* Farol de risco */}
                    <div className="w-full sm:w-auto">
                      <label className="text-[10px] font-bold text-slate-500 block mb-1">
                        Farol de Risco
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onChangeTese(tese.id, { farol: 'verde' })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                            farol === 'verde'
                              ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                          }`}
                        >
                          Verde (Pacífico)
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeTese(tese.id, { farol: 'amarelo' })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                            farol === 'amarelo'
                              ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                              : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                          }`}
                        >
                          Amarelo (Moderado)
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangeTese(tese.id, { farol: 'vermelho' })}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                            farol === 'vermelho'
                              ? 'bg-rose-600 text-white border-rose-700 shadow-sm'
                              : 'bg-rose-50 text-rose-800 border-rose-200 hover:bg-rose-100'
                          }`}
                        >
                          Vermelho (Alto)
                        </button>
                      </div>
                    </div>

                    {/* % sobre base e valor apurado */}
                    <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-0.5 text-right">
                          % Estimado
                        </label>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="0.05"
                            value={
                              selecao.percentualBaseCustomizado !== undefined
                                ? selecao.percentualBaseCustomizado
                                : tese.percentualEstimadoPadrao
                            }
                            onChange={(e) =>
                              onChangeTese(tese.id, {
                                percentualBaseCustomizado: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="w-16 px-2 py-1 text-xs font-bold text-right rounded-lg border border-slate-200 bg-white"
                          />
                          <span className="text-xs text-slate-500">%</span>
                        </div>
                      </div>

                      <div className="text-right pl-3 border-l border-slate-200">
                        <span className="text-[10px] font-bold text-slate-400 block uppercase">
                          Total c/ SELIC
                        </span>
                        <span className="text-sm font-bold text-slate-800 font-mono">
                          {formatarMoeda(res?.totalCorrigido || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
