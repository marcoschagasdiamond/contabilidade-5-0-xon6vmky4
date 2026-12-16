import React, { useState } from 'react'
import type { ResultadosRecuperador, ConfiguracoesRecuperador } from '@/types/recuperadorCreditos'
import { formatarMoeda } from '@/lib/calculadoraUtils'
import { obterRelacaoComCancelamento } from '@/lib/relacionamentoEst04'
import { QuadroTesesContextuaisRecuperador } from './QuadroTesesContextuaisRecuperador'
import { AvisoOrientativo } from '@/components/common/AvisoOrientativo'
import { ModalLimparDashboard } from '@/components/common/ModalLimparDashboard'

interface Props {
  resultados: ResultadosRecuperador
  configuracoes?: ConfiguracoesRecuperador
  cenarioSelecionado: 'integral' | 'conservador'
  segmento?: string
  regimeAtual?: string
  onChangeCenario: (cenario: 'integral' | 'conservador') => void
  onLimparDashboard?: () => void
  onIrParaConfiguracoes?: () => void
  onGerarPdf: () => void
  onSalvarAnalise: () => void
  onExportarDados?: () => void
  onSelecionarTese?: (teseId: string) => void
}

export default function ModuloDashboardRecuperador({
  resultados,
  configuracoes,
  cenarioSelecionado,
  segmento,
  regimeAtual,
  onChangeCenario,
  onLimparDashboard,
  onIrParaConfiguracoes,
  onGerarPdf,
  onSalvarAnalise,
  onExportarDados,
  onSelecionarTese,
}: Props) {
  const [modalLimparAberto, setModalLimparAberto] = useState(false)

  // Camada de relacionamento com a tese EST-04 (Cancelamento de NF-e e Devoluções):
  // apenas indicação textual na matriz de teses — não altera seleção nem cálculo.
  const est04Ativa = resultados.resultadosTeses.some(
    (t) => t.teseId === 'tese_cancelamento_nf_devolucoes_estornos' && t.ativa,
  )

  // Faturamento total somado de 60 meses
  const faturamentoTotal60Meses = configuracoes?.anosFaturamento
    ? configuracoes.anosFaturamento.reduce((acc, a) => acc + (a.faturamento || 0), 0)
    : (configuracoes?.faturamentoMensal || 0) * 60

  const semDadosOuSemResultado =
    (faturamentoTotal60Meses === 0 && (configuracoes?.faturamentoMensal || 0) === 0) ||
    resultados.totalIntegralCorrigido === 0
  const valorExibir =
    cenarioSelecionado === 'integral'
      ? resultados.totalIntegralCorrigido
      : resultados.totalConservadorCorrigido

  const originalExibir =
    cenarioSelecionado === 'integral'
      ? resultados.totalIntegralOriginal
      : resultados.totalConservadorOriginal

  const selicExibir =
    cenarioSelecionado === 'integral'
      ? resultados.totalIntegralSelic
      : resultados.totalConservadorSelic

  return (
    <div className="space-y-6">
      {/* SELETOR DE CENÁRIO CONSERVADOR X INTEGRAL */}
      <div className="bg-[#07132B] text-white rounded-2xl p-6 border border-[#D4AF37]/30 shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[10px] font-bold text-[#D4AF37] uppercase tracking-wider">
                Dashboard Executivo • Recuperação 5.0
              </span>
              {segmento && (
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/30">
                  Setor: {segmento}
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold text-white mt-0.5">
              Potencial Total Recuperável: {formatarMoeda(valorExibir)}
            </h2>
            <p className="text-xs text-slate-300 mt-1 mb-2.5">
              Valores acumulados nos últimos 60 meses com correção monetária pela taxa SELIC para as{' '}
              {resultados.resultadosTeses.length} teses aplicáveis ao setor{' '}
              {segmento || 'selecionado'}.
            </p>
            <AvisoOrientativo variante="curta" tema="escuro" className="max-w-2xl" />
          </div>

          {/* TOGGLE CENÁRIO INTEGRAL VS CONSERVADOR */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-white/10 border border-white/10">
            <button
              type="button"
              onClick={() => onChangeCenario('integral')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                cenarioSelecionado === 'integral'
                  ? 'bg-[#D4AF37] text-[#07132B] shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Cenário Integral ({formatarMoeda(resultados.totalIntegralCorrigido)})
            </button>
            <button
              type="button"
              onClick={() => onChangeCenario('conservador')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                cenarioSelecionado === 'conservador'
                  ? 'bg-emerald-500 text-[#07132B] shadow-sm'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Cenário Conservador ({formatarMoeda(resultados.totalConservadorCorrigido)})
            </button>
          </div>
        </div>

        {/* 3 CARDS DE KPI */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-5">
          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <span className="text-[11px] text-slate-400 block font-medium">Principal Original</span>
            <span className="text-lg font-bold font-mono text-white block mt-0.5">
              {formatarMoeda(originalExibir)}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Soma histórica das competências
            </span>
          </div>

          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <span className="text-[11px] text-slate-400 block font-medium">
              Acréscimo Taxa SELIC
            </span>
            <span className="text-lg font-bold font-mono text-[#D4AF37] block mt-0.5">
              +{formatarMoeda(selicExibir)}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Ganho médio financeiro de ~
              {originalExibir > 0 ? ((selicExibir / originalExibir) * 100).toFixed(1) : 0}%
            </span>
          </div>

          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <span className="text-[11px] text-slate-400 block font-medium">
              {cenarioSelecionado === 'integral' ? 'Todas as Teses' : 'Apenas Teses Verdes'}
            </span>
            <span className="text-lg font-bold font-mono text-emerald-400 block mt-0.5">
              {formatarMoeda(valorExibir)}
            </span>
            <span className="text-[10px] text-slate-400 mt-1 block">
              Total disponível para PER/DCOMP
            </span>
          </div>
        </div>

        {/* NOTA: SELIC × CICLO DE AJUSTE FISCAL (EC 143/2026) */}
        <div className="flex gap-3 items-start p-4 rounded-xl bg-amber-500/10 border border-amber-400/40">
          <span className="mt-0.5 shrink-0 inline-flex items-center justify-center w-5 h-5 rounded-full bg-amber-400 text-[#07132B] text-[11px] font-bold">
            !
          </span>
          <div className="text-xs leading-relaxed text-amber-100">
            <strong className="block text-amber-200 mb-0.5">
              Ponto de atenção — SELIC em ciclo de ajuste fiscal (EC 143/2026):
            </strong>
            A correção monetária pela taxa SELIC que compõe o potencial recuperável pode ser afetada
            pelo ciclo de ajuste fiscal aberto pela EC 143/2026 (gatilho fiscal automático
            dívida/PIB): um esforço de contenção tende a pressionar a taxa para cima (aumentando o
            acréscimo nominal), mas também a reduzir a disposição e o fluxo de caixa do fisco para
            restituir — o que atrasa a liberação efetiva do crédito. Na prática, antecipar a
            recuperação (PER/DCOMP, compensação imediata) vale mais do que esperar a correção
            acumulada: crédito recebido hoje financia o caixa; crédito esperado anos na fila da
            Selic perde valor real e sofre o risco de contingência fiscal.
          </div>
        </div>

        {/* BOTÕES DE AÇÃO DO DASHBOARD */}
        <div className="flex flex-wrap items-center gap-3 pt-5 mt-5 border-t border-white/10">
          {onLimparDashboard && (
            <button
              type="button"
              onClick={() => setModalLimparAberto(true)}
              className="px-4 py-2 rounded-xl bg-transparent border-2 border-[#D4AF37]/70 text-[#D4AF37] font-bold text-xs hover:bg-[#D4AF37]/15 transition-all shadow-sm"
            >
              Limpar Dashboard
            </button>
          )}
          {onExportarDados && (
            <button
              type="button"
              onClick={onExportarDados}
              className="px-4 py-2 rounded-xl bg-[#07132B] hover:bg-[#0f244c] text-white border border-[#D4AF37]/70 font-extrabold text-xs tracking-wide shadow-sm transition-all hover:scale-[1.01] active:scale-[0.99]"
              title="Exportar planilha (CSV/Excel) e dados da simulação atual"
            >
              Exportar dados
            </button>
          )}
          <button
            type="button"
            onClick={onSalvarAnalise}
            className="px-4 py-2 rounded-xl bg-[#D4AF37] text-[#07132B] font-bold text-xs hover:bg-[#c49f2e] transition-colors shadow-sm"
          >
            Salvar Análise na Carteira
          </button>
          <button
            type="button"
            onClick={onGerarPdf}
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-bold text-xs hover:bg-emerald-500 transition-colors shadow-sm"
          >
            Gerar relatório de créditos
          </button>
        </div>
      </div>

      {/* Estado Vazio de Ausência de Dados de Entrada */}
      {semDadosOuSemResultado ? (
        <div className="bg-white rounded-2xl border-2 border-dashed border-[#D4AF37]/50 p-8 sm:p-12 text-center shadow-sm">
          <div className="max-w-xl mx-auto space-y-4">
            <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#07132B] text-[#D4AF37] border border-[#D4AF37]/30">
              RECUPERADOR DE CRÉDITOS • SEM ANÁLISE REALIZADA
            </span>
            <h3 className="text-xl sm:text-2xl font-bold text-[#07132B] tracking-tight">
              Nenhum crédito tributário apurado
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              O faturamento dos 60 meses está zerado ou nenhuma tese foi ativada. Para gerar o
              levantamento retroativo de créditos tributários com correção SELIC e gráficos por
              bloco/risco, informe os faturamentos históricos ou ative as teses aplicáveis no menu.
            </p>
            {onIrParaConfiguracoes && (
              <div className="pt-2 flex justify-center">
                <button
                  type="button"
                  onClick={onIrParaConfiguracoes}
                  className="px-4 py-2 rounded-xl bg-[#07132B] text-[#D4AF37] font-bold text-xs border border-[#D4AF37]/50 hover:bg-[#0c224a] transition-colors shadow-sm"
                >
                  Ir para Módulo 1 (Configurações)
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* AVISO LEGAL COMPLETO NO RESUMO FINAL DO DASHBOARD EXECUTIVO */}
          <AvisoOrientativo variante="completa" tema="claro" />

          {/* CARDS DE DISTRIBUIÇÃO: POR TRIBUTO & POR FAROL */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* QUADRO DE TESES EXCLUSIVAS DO PERFIL */}
            <div className="md:col-span-2">
              <QuadroTesesContextuaisRecuperador
                segmentoSelecionado={segmento}
                regimeSelecionado={regimeAtual}
                onSelecionarTese={onSelecionarTese}
              />
            </div>

            {/* DISTRIBUIÇÃO POR TRIBUTO */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-bold text-[#07132B] uppercase tracking-wide pb-3 border-b border-slate-100">
                Distribuição por Bloco de Tributo
              </h3>
              <div className="space-y-4 pt-4 text-xs">
                <div>
                  <div className="flex justify-between font-bold text-slate-700 mb-1">
                    <span>PIS / COFINS (Tributos sobre Faturamento)</span>
                    <span className="font-mono text-[#07132B]">
                      {formatarMoeda(resultados.totalPisCofinsCorrigido)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 rounded-full"
                      style={{
                        width: `${
                          resultados.totalIntegralCorrigido > 0
                            ? (resultados.totalPisCofinsCorrigido /
                                resultados.totalIntegralCorrigido) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block text-right font-mono">
                    {resultados.totalIntegralCorrigido > 0
                      ? (
                          (resultados.totalPisCofinsCorrigido / resultados.totalIntegralCorrigido) *
                          100
                        ).toFixed(1)
                      : 0}
                    % do total
                  </span>
                </div>

                <div>
                  <div className="flex justify-between font-bold text-slate-700 mb-1">
                    <span>Folha de Pagamento & Previdenciário (INSS/RAT)</span>
                    <span className="font-mono text-[#07132B]">
                      {formatarMoeda(resultados.totalFolhaCorrigido)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{
                        width: `${
                          resultados.totalIntegralCorrigido > 0
                            ? (resultados.totalFolhaCorrigido / resultados.totalIntegralCorrigido) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block text-right font-mono">
                    {resultados.totalIntegralCorrigido > 0
                      ? (
                          (resultados.totalFolhaCorrigido / resultados.totalIntegralCorrigido) *
                          100
                        ).toFixed(1)
                      : 0}
                    % do total
                  </span>
                </div>

                <div>
                  <div className="flex justify-between font-bold text-slate-700 mb-1">
                    <span>IRPJ & CSLL (Diretos Federais / Lucro Presumido e Real)</span>
                    <span className="font-mono text-[#07132B]">
                      {formatarMoeda(resultados.totalIrpjCsllCorrigido || 0)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-indigo-600 rounded-full"
                      style={{
                        width: `${
                          resultados.totalIntegralCorrigido > 0
                            ? ((resultados.totalIrpjCsllCorrigido || 0) /
                                resultados.totalIntegralCorrigido) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block text-right font-mono">
                    {resultados.totalIntegralCorrigido > 0
                      ? (
                          ((resultados.totalIrpjCsllCorrigido || 0) /
                            resultados.totalIntegralCorrigido) *
                          100
                        ).toFixed(1)
                      : 0}
                    % do total
                  </span>
                </div>

                <div>
                  <div className="flex justify-between font-bold text-slate-700 mb-1">
                    <span>ICMS, ISS & ITCMD (Estaduais e Municipais)</span>
                    <span className="font-mono text-[#07132B]">
                      {formatarMoeda(resultados.totalOutrosTributosCorrigido || 0)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-cyan-600 rounded-full"
                      style={{
                        width: `${
                          resultados.totalIntegralCorrigido > 0
                            ? ((resultados.totalOutrosTributosCorrigido || 0) /
                                resultados.totalIntegralCorrigido) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-0.5 block text-right font-mono">
                    {resultados.totalIntegralCorrigido > 0
                      ? (
                          ((resultados.totalOutrosTributosCorrigido || 0) /
                            resultados.totalIntegralCorrigido) *
                          100
                        ).toFixed(1)
                      : 0}
                    % do total
                  </span>
                </div>
              </div>
            </div>

            {/* DISTRIBUIÇÃO POR FAROL DE RISCO */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
              <h3 className="text-sm font-bold text-[#07132B] uppercase tracking-wide pb-3 border-b border-slate-100">
                Distribuição por Farol de Risco Jurídico
              </h3>
              <div className="space-y-4 pt-4 text-xs">
                <div>
                  <div className="flex justify-between font-bold text-slate-700 mb-1">
                    <span className="text-emerald-800">
                      Farol Verde (Jurisprudência Pacificada / Baixo Risco)
                    </span>
                    <span className="font-mono text-emerald-800">
                      {formatarMoeda(resultados.totalVerdeCorrigido)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-600 rounded-full"
                      style={{
                        width: `${
                          resultados.totalIntegralCorrigido > 0
                            ? (resultados.totalVerdeCorrigido / resultados.totalIntegralCorrigido) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-bold text-slate-700 mb-1">
                    <span className="text-amber-800">
                      Farol Amarelo (Depende de Laudo/Auditoria • Moderado)
                    </span>
                    <span className="font-mono text-amber-800">
                      {formatarMoeda(resultados.totalAmareloCorrigido)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full"
                      style={{
                        width: `${
                          resultados.totalIntegralCorrigido > 0
                            ? (resultados.totalAmareloCorrigido /
                                resultados.totalIntegralCorrigido) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between font-bold text-slate-700 mb-1">
                    <span className="text-rose-800">
                      Farol Vermelho (Tese em Disputa / Alto Risco)
                    </span>
                    <span className="font-mono text-rose-800">
                      {formatarMoeda(resultados.totalVermelhoCorrigido)}
                    </span>
                  </div>
                  <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-rose-600 rounded-full"
                      style={{
                        width: `${
                          resultados.totalIntegralCorrigido > 0
                            ? (resultados.totalVermelhoCorrigido /
                                resultados.totalIntegralCorrigido) *
                              100
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* MATRIZ DE TESES E CLASSIFICAÇÃO */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
            <h3 className="text-sm font-bold text-[#07132B] uppercase tracking-wide pb-4 border-b border-slate-100">
              Quadro Consolidado por Tese & Risco
            </h3>

            <div className="overflow-x-auto pt-4">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="bg-slate-50 text-slate-700 border-b border-slate-200">
                    <th className="py-2.5 px-3 font-bold">Tese</th>
                    <th className="py-2.5 px-3 font-bold">Módulo</th>
                    <th className="py-2.5 px-3 font-bold text-center">Farol</th>
                    <th className="py-2.5 px-3 font-bold text-right">Original (5 Anos)</th>
                    <th className="py-2.5 px-3 font-bold text-right">SELIC</th>
                    <th className="py-2.5 px-3 font-bold text-right">Total Corrigido</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resultados.resultadosTeses.map((tese) => (
                    <tr
                      key={tese.teseId}
                      className={tese.ativa ? 'hover:bg-slate-50' : 'opacity-40'}
                    >
                      <td className="py-2.5 px-3 font-medium text-slate-800">
                        <span className="font-bold block">{tese.titulo}</span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {tese.fundamento}
                        </span>
                        {est04Ativa &&
                          tese.teseId !== 'tese_cancelamento_nf_devolucoes_estornos' &&
                          obterRelacaoComCancelamento({
                            id: tese.teseId,
                            modulo: tese.modulo,
                            titulo: tese.titulo,
                          }) && (
                            <span className="mt-1 inline-block text-[10px] font-mono px-2 py-0.5 rounded font-bold bg-slate-100 text-[#07132B] border border-[#D4AF37]/60">
                              Relacionada à EST-04
                            </span>
                          )}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-600">
                        {tese.modulo === 'pis_cofins'
                          ? 'PIS/COFINS'
                          : tese.modulo === 'folha'
                            ? 'Folha/INSS'
                            : tese.modulo === 'irpj_csll'
                              ? 'IRPJ/CSLL'
                              : 'ICMS/ISS/Outros'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            tese.farol === 'verde'
                              ? 'bg-emerald-100 text-emerald-800'
                              : tese.farol === 'amarelo'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {tese.farol.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                        {formatarMoeda(tese.valorOriginalTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                        +{formatarMoeda(tese.correcaoSelicTotal)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-bold text-[#07132B]">
                        {formatarMoeda(tese.totalCorrigido)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal de Limpeza do Dashboard do Recuperador */}
      {onLimparDashboard && (
        <ModalLimparDashboard
          open={modalLimparAberto}
          onOpenChange={setModalLimparAberto}
          onConfirmar={onLimparDashboard}
          titulo="Limpar Dashboard do Recuperador"
          descricao="Isso apagará todos os faturamentos de 60 meses, desmarcará as teses e redefinirá os parâmetros. Deseja continuar?"
          avisoDestaque="Todos os faturamentos mensais e anuais, folha, teses ativas e créditos apurados com correção SELIC serão zerados, retornando ao estado inicial sem análise."
        />
      )}
    </div>
  )
}
