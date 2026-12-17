// ============================================================
// RELATÓRIO COMPLETO 360° — montagem das seções (tela + PDF)
// Fontes: registro de ENQUADRAMENTO do cliente (dados_extra_json
// com as frentes gravadas por gravarFrenteNoEnquadramento:
// autoavaliacao_7frentes / comparacao_regimes / analise_fornecedores),
// ranking_json do próprio enquadramento, perfil da empresa
// (DadosEmpresa) e as simulações já lidas pelo useSintese360
// (calculadora IBS/CBS + recuperador de créditos).
//
// Regra de ouro: seção sem dados => status 'pendente' com aviso
// honesto ("Não incluído/pendente") — NUNCA "R$ 0".
// ============================================================

import type { ConclusaoRiscoFornecedores } from './conclusaoRiscoFornecedores'
import {
  calcularResumoComposicaoNcm,
  classificarNcmParaCalculadora,
  OPCOES_TRATAMENTO_NCM,
} from './ncmCalculadora'
import type { ItemComposicaoNcmNbs } from '@/types/dadosEmpresa'

export type StatusSecao = 'ok' | 'pendente'

export interface LinhaSecao {
  rotulo: string
  /** null => linha omitida (nunca "R$ 0,00" falso) */
  valor: string | null
}

export interface SecaoRelatorio {
  id: string
  numero: string
  titulo: string
  status: StatusSecao
  /** Aviso exibido quando pendente. */
  avisoPendencia: string
  /** Link/ação sugerida para completar (rota interna). */
  rotaCompletar?: string
  rotuloCompletar?: string
  linhas: LinhaSecao[]
  /** Conclusão de risco de fornecedores (seção 09). */
  risco?: ConclusaoRiscoFornecedores | null
  /** Itens de lista (recomendações, plano de ação, ranking). */
  itens?: string[]
}

export interface NumeroDestaque {
  rotulo: string
  valor: string
}

export interface RelatorioCompleto360 {
  clienteNome: string
  cnpj: string | null
  geradoEm: string
  fraseSintese: string | null
  numerosDestaque: NumeroDestaque[]
  secoes: SecaoRelatorio[]
  /** Ids das seções pendentes — alimenta o plano de ação. */
  pendencias: string[]
}

// ------------------------------------------------ PASSO 0 (módulos)
export const MODULOS_PASSO0 = [
  { id: 'enquadramento', rotulo: 'Enquadramento e ranking de regimes' },
  { id: 'calculadora', rotulo: 'Calculadora IBS/CBS (transição)' },
  { id: 'recuperador', rotulo: 'Recuperador de créditos' },
  { id: 'checklist', rotulo: 'Legislação + Checklist de Adequação' },
  { id: 'fornecedores', rotulo: 'Análise de fornecedores (conclusão de risco)' },
  { id: 'autoavaliacao', rotulo: 'Autoavaliação das 7 frentes' },
  { id: 'comparacao_regimes', rotulo: 'Comparação de regimes' },
] as const

export type IdModuloPasso0 = (typeof MODULOS_PASSO0)[number]['id']

const STORAGE_PASSO0 = 'contabilidade50_relatorio360_modulos_v1'

export function lerModulosSelecionados(): IdModuloPasso0[] {
  try {
    const bruto = localStorage.getItem(STORAGE_PASSO0)
    if (!bruto) return MODULOS_PASSO0.map((m) => m.id) // padrão: todos
    const lista = JSON.parse(bruto)
    if (!Array.isArray(lista) || lista.length === 0) return []
    return lista.filter((v: any) => MODULOS_PASSO0.some((m) => m.id === v))
  } catch {
    return MODULOS_PASSO0.map((m) => m.id)
  }
}

export function salvarModulosSelecionados(ids: IdModuloPasso0[]): void {
  try {
    localStorage.setItem(STORAGE_PASSO0, JSON.stringify(ids))
  } catch {
    /* sem storage — segue com seleção em memória */
  }
}

// ------------------------------------------------ helpers defensivos
function texto(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null
}
function num(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v.replace(/\./g, '').replace(',', '.'))
    return Number.isFinite(n) ? n : null
  }
  return null
}
function moeda(v: unknown): string | null {
  const n = num(v)
  if (n === null) return null
  return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}
function pct(v: unknown): string | null {
  const n = num(v)
  if (n === null) return null
  return `${n.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`
}

/** Aceita o shape camelCase (Sintese360Calculadora de lib/sintese360.ts) OU o
 *  snake_case normalizado pela aba (SimulacaoCalculadoraParaSintese). */
function normalizarCalculadoraEntrada(c: any) {
  if (!c) return null
  const out = {
    nomeSimulacao: texto(c.nomeSimulacao) ?? texto(c.nome),
    data: texto(c.data) ?? texto(c.created),
    aliquotaEfetiva: num(c.aliquotaEfetiva ?? c.aliquota_efetiva),
    impostoIbsCbs: num(c.impostoIbsCbs ?? c.ibs),
    economiaAnual: num(c.economiaAnual ?? c.economia_anual),
    anoBase: num(c.anoBase ?? c.ano_base),
    regimeRecomendado: texto(c.regimeRecomendado) ?? texto(c.regime_recomendado),
  }
  return Object.values(out).some((v) => v !== null) ? out : null
}

/** Mesma tolerância para o Recuperador (camelCase ou snake_case). */
function normalizarRecuperadorEntrada(r: any) {
  if (!r) return null
  const out = {
    nomeSimulacao: texto(r.nomeSimulacao) ?? texto(r.nome),
    data: texto(r.data) ?? texto(r.created),
    totalIntegral: num(r.totalIntegral ?? r.total_recuperavel_integral),
    totalConservador: num(r.totalConservador ?? r.total_recuperavel_conservador),
    totalPisCofins: num(r.totalPisCofins ?? r.total_pis_cofins),
    totalFolha: num(r.totalFolha ?? r.total_folha),
  }
  return Object.values(out).some((v) => v !== null) ? out : null
}

export interface EntradaRelatorioCompleto {
  clienteNome?: string | null
  cnpj?: string | null
  /** Registros da coleção diagnosticos do cliente (busca já feita na página). */
  diagnosticos: any[]
  /** Perfil da empresa (DadosEmpresaContext) — opcional. */
  perfilEmpresa?: any
  /** Simulações já derivadas pelo useSintese360 (parse defensivo pronto). */
  sinteseCalculadora?: any
  sinteseRecuperador?: any
  /** Módulos marcados no Passo 0. */
  modulos: IdModuloPasso0[]
  fraseSintese?: string | null
}

/** Localiza o registro de enquadramento (mesma regra do serviço). */
export function acharEnquadramento(diagnosticos: any[]): any | null {
  return (
    diagnosticos.find((d: any) => d?.tipo_diagnostico === 'enquadramento') ||
    diagnosticos.find((d: any) => !d?.tipo_diagnostico) ||
    null
  )
}

export function montarRelatorioCompleto360(e: EntradaRelatorioCompleto): RelatorioCompleto360 {
  const enf = acharEnquadramento(e.diagnosticos || [])
  const extra = (enf?.dados_extra_json as Record<string, any>) || {}
  const ranking = Array.isArray(enf?.ranking_json) ? enf.ranking_json : null
  const perfil7 = (extra.autoavaliacao_7frentes as Record<string, any>) || null
  const compReg = (extra.comparacao_regimes as Record<string, any>) || null
  const analiseForn = (extra.analise_fornecedores as Record<string, any>) || null

  const moduloAtivo = (id: IdModuloPasso0) => e.modulos.includes(id)

  const secoes: SecaoRelatorio[] = []
  const pendencias: string[] = []

  // ---------- 01 PERFIL DA EMPRESA
  // Perfil aceita o shape do cadastro (DadosEmpresaPerfil: nomeEmpresa/regimeAtual/
  // faturamentoMensal/folhaPagamentoMensal) e o snake_case de registros antigos.
  const p = e.perfilEmpresa || {}
  const rbt12Perfil =
    num(p.rbt12) ?? (num(p.faturamentoMensal) !== null ? num(p.faturamentoMensal)! * 12 : null)
  const folha12Perfil =
    num(p.folha12) ??
    (num(p.folhaPagamentoMensal) !== null ? num(p.folhaPagamentoMensal)! * 12 : null)

  // Composição de faturamento por NCM/NBS (fonte mestra): lista vazia => o
  // relatório fica EXATAMENTE como antes (nenhuma linha nova é adicionada).
  const itensComposicao: ItemComposicaoNcmNbs[] = Array.isArray(p.composicaoNcmNbs)
    ? p.composicaoNcmNbs.filter(
        (i: any) => i && (texto(i.codigo) !== null || texto(i.descricao) !== null),
      )
    : []
  const anoComposicao = (num(p.anoBaseTransicao) ?? 2026) as any
  const resumoComposicao =
    itensComposicao.length > 0
      ? calcularResumoComposicaoNcm(
          itensComposicao.map((it) => {
            const classif = it.tratamentoManual
              ? null
              : classificarNcmParaCalculadora(it.codigo || '')
            return {
              id: it.id,
              descricao: it.descricao,
              ncm: it.codigo,
              valor: it.valorMensal,
              tratamentoTributario:
                it.tratamentoManual || classif?.tratamento || ('geral' as const),
              reducaoPercentual: classif?.reducaoPercentual ?? 0,
              origem: 'manual' as const,
            }
          }),
          anoComposicao,
        )
      : null
  const rotuloTratamento = (id: string) =>
    OPCOES_TRATAMENTO_NCM.find((o) => o.id === id)?.rotulo ?? id
  const itensComposicaoRelatorio: string[] = resumoComposicao
    ? [
        `Faturamento na composição: ${moeda(resumoComposicao.totalFaturamento) ?? '—'} (${
          resumoComposicao.quantidadeItens
        } item(ns), ano-base ${anoComposicao})`,
        `Alíquota efetiva ponderada (IBS/CBS): ${resumoComposicao.aliquotaMediaPonderada.toLocaleString(
          'pt-BR',
          { maximumFractionDigits: 2 },
        )}%`,
        ...Object.entries(resumoComposicao.distribuicaoPorTratamento)
          .filter(([, d]) => d.quantidade > 0)
          .map(
            ([k, d]) =>
              `${rotuloTratamento(k)}: ${pct(d.percentual) ?? '0%'} do faturamento (${d.quantidade} item(ns), ${moeda(d.valor) ?? '—'})`,
          ),
      ]
    : []

  const pLinhas: LinhaSecao[] = [
    {
      rotulo: 'Razão social / Nome',
      valor: texto(p.razao_social) ?? texto(p.nomeEmpresa) ?? texto(p.nome) ?? texto(e.clienteNome),
    },
    { rotulo: 'CNPJ', valor: e.cnpj ? e.cnpj : texto(p.cnpj) },
    { rotulo: 'Segmento', valor: texto(p.segmento) },
    {
      rotulo: 'Regime atual',
      valor: texto(p.regime_atual) ?? texto(p.regimeAtual) ?? texto(enf?.regime_atual),
    },
    { rotulo: 'RBT12', valor: moeda(rbt12Perfil ?? enf?.rbt12) },
    { rotulo: 'Folha 12m', valor: moeda(folha12Perfil ?? enf?.folha12) },
  ].filter((l) => l.valor !== null && l.valor !== undefined)
  if (itensComposicaoRelatorio.length > 0) {
    pLinhas.push({
      rotulo: 'Composição NCM/NBS',
      valor: `${itensComposicao.length} item(ns) — alíquota efetiva ponderada ${resumoComposicao!.aliquotaMediaPonderada.toLocaleString(
        'pt-BR',
        { maximumFractionDigits: 2 },
      )}%`,
    })
  }
  secoes.push({
    id: 'perfil',
    numero: '01',
    titulo: 'Perfil da Empresa',
    status: pLinhas.length > 0 ? 'ok' : 'pendente',
    avisoPendencia: 'Cadastro da empresa não preenchido — conclua a Etapa 1 (Dados da Empresa).',
    rotaCompletar: '/dados-empresa',
    rotuloCompletar: 'Completar Dados da Empresa',
    linhas: pLinhas,
    itens: itensComposicaoRelatorio.length > 0 ? itensComposicaoRelatorio : undefined,
  })
  if (pLinhas.length === 0) pendencias.push('Perfil da empresa')

  // ---------- 02 AUTOAVALIAÇÃO DAS 7 FRENTES
  const n7 = num(perfil7?.percentual_geral ?? perfil7?.percentualGeral ?? perfil7?.score)
  const semaforos = perfil7?.frentes ?? perfil7?.semaforo ?? null
  const itens7: string[] = []
  if (semaforos && typeof semaforos === 'object' && !Array.isArray(semaforos)) {
    Object.entries(semaforos as Record<string, any>).forEach(([k, v]: [string, any]) => {
      const cor = typeof v === 'string' ? v : (v?.cor ?? v?.nivel ?? null)
      if (cor) itens7.push(`${k}: ${String(cor)}`)
    })
  }
  const autoOk = Boolean(perfil7) && (n7 !== null || itens7.length > 0)
  const moduloAuto = moduloAtivo('autoavaliacao')
  secoes.push({
    id: 'autoavaliacao',
    numero: '02',
    titulo: 'Autoavaliação das 7 Frentes',
    status: moduloAuto ? (autoOk ? 'ok' : 'pendente') : 'pendente',
    avisoPendencia: !moduloAuto
      ? 'Módulo não incluído no diagnóstico (Passo 0).'
      : 'Autoavaliação 360° ainda não concluída para este cliente.',
    rotaCompletar: '/diagnostico-360',
    rotuloCompletar: 'Fazer Autoavaliação 360°',
    linhas: n7 !== null ? [{ rotulo: 'Percentual geral', valor: pct(n7) }] : [],
    itens: itens7.length > 0 ? itens7 : undefined,
  })
  if (moduloAuto && !autoOk) pendencias.push('Autoavaliação 360°')

  // ---------- 03 ENQUADRAMENTO COM RANKING
  const rankingItens: string[] = (ranking || [])
    .slice()
    .sort((a: any, b: any) => (num(a?.posicao) ?? 99) - (num(b?.posicao) ?? 99))
    .map((r: any) => {
      const carga = moeda(r?.cargaAnual) ?? '—'
      const aliq = pct(r?.aliquotaEfetiva) ?? '—'
      const dif = num(r?.diferencaPercent)
      const difTxt = dif !== null ? `${dif > 0 ? '+' : ''}${dif.toFixed(1)}%` : ''
      return `${r?.posicao ?? '—'}º ${r?.regime ?? 'Regime'} — carga ${carga}/ano • alíquota ${aliq} ${difTxt}${r?.elegivel === false ? ' (inelegível)' : ''}`.trim()
    })
  const enfOk =
    Boolean(enf) &&
    (rankingItens.length > 0 ||
      texto(enf?.regime_recomendado) !== null ||
      texto(enf?.sistema_recomendado_novo) !== null)
  secoes.push({
    id: 'enquadramento',
    numero: '03',
    titulo: 'Enquadramento com Ranking de Regimes',
    status: moduloAtivo('enquadramento') ? (enfOk ? 'ok' : 'pendente') : 'pendente',
    avisoPendencia: !moduloAtivo('enquadramento')
      ? 'Módulo não incluído no diagnóstico (Passo 0).'
      : 'Enquadramento ainda não executado — nenhum ranking de regimes calculado.',
    rotaCompletar: '/diagnostico',
    rotuloCompletar: 'Executar Enquadramento',
    linhas:
      (texto(enf?.sistema_recomendado_novo) ?? texto(enf?.regime_recomendado))
        ? [
            {
              rotulo: 'Regime recomendado',
              valor: texto(enf?.sistema_recomendado_novo) ?? texto(enf?.regime_recomendado),
            },
          ]
        : [],
    itens: rankingItens.length > 0 ? rankingItens : undefined,
  })
  if (!enfOk && moduloAtivo('enquadramento')) pendencias.push('Enquadramento (ranking)')

  // ---------- 04 COMPARAÇÃO DE REGIMES
  const compLinhas: LinhaSecao[] = compReg
    ? [
        {
          rotulo: 'Sistema atual',
          valor: texto(compReg.sistemaAtual) ?? texto(compReg.regimeAtual),
        },
        {
          rotulo: 'Sistema recomendado',
          valor: texto(compReg.sistemaRecomendado) ?? texto(compReg.regimeRecomendado),
        },
        { rotulo: 'Economia anual', valor: moeda(compReg.economiaAnual ?? compReg.economia) },
        { rotulo: 'Atualizado em', valor: texto(compReg.atualizado_em) },
      ].filter((l) => l.valor !== null)
    : []
  const moduloComp = moduloAtivo('comparacao_regimes')
  secoes.push({
    id: 'comparacao',
    numero: '04',
    titulo: 'Comparação de Regimes',
    status: moduloComp ? (compLinhas.length > 0 ? 'ok' : 'pendente') : 'pendente',
    avisoPendencia: !moduloComp
      ? 'Módulo não incluído no diagnóstico (Passo 0).'
      : 'Comparação de regimes ainda não concluída (Etapa 04 da trilha).',
    rotaCompletar: '/diagnostico',
    rotuloCompletar: 'Comparar Regimes',
    linhas: compLinhas,
  })
  if (moduloComp && compLinhas.length === 0) pendencias.push('Comparação de regimes')

  // ---------- 05 TRANSIÇÃO FISCAL
  const transLinhas: LinhaSecao[] = enf
    ? [
        {
          rotulo: 'Ano-base da transição',
          valor: num(enf.ano_base) ? String(num(enf.ano_base)) : null,
        },
        { rotulo: 'Carga Simples (novo sistema)', valor: pct(enf.carga_simples_novo) },
        { rotulo: 'Carga Presumido (novo sistema)', valor: pct(enf.carga_presumido_novo) },
        { rotulo: 'Carga Real (novo sistema)', valor: pct(enf.carga_real_novo) },
        { rotulo: 'Economia anual projetada', valor: moeda(enf.economia_anual_novo) },
      ].filter((l) => l.valor !== null)
    : []
  secoes.push({
    id: 'transicao',
    numero: '05',
    titulo: 'Transição Fiscal (2026–2033)',
    status: transLinhas.length > 0 ? 'ok' : 'pendente',
    avisoPendencia: 'Simulação de transição fiscal não encontrada para este cliente.',
    rotaCompletar: '/diagnostico',
    rotuloCompletar: 'Simular Transição',
    linhas: transLinhas,
  })
  if (transLinhas.length === 0) pendencias.push('Transição fiscal')

  // ---------- 06 CALCULADORA IBS/CBS
  const calc = normalizarCalculadoraEntrada(e.sinteseCalculadora)
  const calcLinhas: LinhaSecao[] = calc
    ? [
        { rotulo: 'Simulação', valor: texto(calc.nomeSimulacao) },
        { rotulo: 'Data', valor: texto(calc.data) },
        { rotulo: 'Alíquota efetiva', valor: pct(calc.aliquotaEfetiva) },
        { rotulo: 'IBS/CBS do período', valor: moeda(calc.impostoIbsCbs) },
        { rotulo: 'Economia anual', valor: moeda(calc.economiaAnual) },
        { rotulo: 'Ano-base', valor: calc.anoBase != null ? String(calc.anoBase) : null },
      ].filter((l) => l.valor !== null)
    : []
  secoes.push({
    id: 'calculadora',
    numero: '06',
    titulo: 'Calculadora IBS/CBS',
    status: moduloAtivo('calculadora') ? (calcLinhas.length > 0 ? 'ok' : 'pendente') : 'pendente',
    avisoPendencia: !moduloAtivo('calculadora')
      ? 'Módulo não incluído no diagnóstico (Passo 0).'
      : 'Nenhuma simulação de IBS/CBS salva para este cliente.',
    rotaCompletar: '/calculadora-ibs-cbs',
    rotuloCompletar: 'Abrir Calculadora IBS/CBS',
    linhas: calcLinhas,
  })
  if (moduloAtivo('calculadora') && calcLinhas.length === 0) pendencias.push('Calculadora IBS/CBS')

  // ---------- 07 RECUPERADOR DE CRÉDITOS
  const rec = normalizarRecuperadorEntrada(e.sinteseRecuperador)
  const recLinhas: LinhaSecao[] = rec
    ? [
        { rotulo: 'Simulação', valor: texto(rec.nomeSimulacao) },
        { rotulo: 'Data', valor: texto(rec.data) },
        { rotulo: 'Total recuperável (integral)', valor: moeda(rec.totalIntegral) },
        { rotulo: 'Total recuperável (conservador)', valor: moeda(rec.totalConservador) },
        { rotulo: 'PIS/COFINS', valor: moeda(rec.totalPisCofins) },
        { rotulo: 'Folha/previdenciário', valor: moeda(rec.totalFolha) },
      ].filter((l) => l.valor !== null)
    : []
  secoes.push({
    id: 'recuperador',
    numero: '07',
    titulo: 'Recuperador de Créditos (Integral/Conservador)',
    status: moduloAtivo('recuperador') ? (recLinhas.length > 0 ? 'ok' : 'pendente') : 'pendente',
    avisoPendencia: !moduloAtivo('recuperador')
      ? 'Módulo não incluído no diagnóstico (Passo 0).'
      : 'Nenhuma simulação do Recuperador salva para este cliente.',
    rotaCompletar: '/recuperador-creditos',
    rotuloCompletar: 'Abrir Recuperador',
    linhas: recLinhas,
  })
  if (moduloAtivo('recuperador') && recLinhas.length === 0)
    pendencias.push('Recuperador de créditos')

  // ---------- 08 FORNECEDORES + CONCLUSÃO DE RISCO
  const risco = (analiseForn?.conclusaoRisco ??
    analiseForn?.risco ??
    null) as ConclusaoRiscoFornecedores | null
  const fornLinhas: LinhaSecao[] = analiseForn
    ? [
        {
          rotulo: 'Fornecedores analisados',
          valor:
            num(analiseForn.totalFornecedores ?? risco?.metricas?.totalFornecedores) != null
              ? String(num(analiseForn.totalFornecedores ?? risco?.metricas?.totalFornecedores))
              : null,
        },
        { rotulo: 'Atualizado em', valor: texto(analiseForn.atualizado_em) },
      ].filter((l) => l.valor !== null)
    : []
  const moduloForn = moduloAtivo('fornecedores')
  secoes.push({
    id: 'fornecedores',
    numero: '08',
    titulo: 'Análise de Fornecedores com Conclusão de Risco',
    status: moduloForn ? (analiseForn || risco ? 'ok' : 'pendente') : 'pendente',
    avisoPendencia: !moduloForn
      ? 'Módulo não incluído no diagnóstico (Passo 0).'
      : 'Análise de fornecedores não concluída (Etapa 06 da trilha).',
    rotaCompletar: '/diagnostico-fornecedores',
    rotuloCompletar: 'Analisar Fornecedores',
    linhas: fornLinhas,
    risco: risco && risco.nivel ? risco : null,
  })
  if (moduloForn && !analiseForn && !risco) pendencias.push('Análise de fornecedores')

  // ---------- 09 LEGISLAÇÃO + CHECKLIST
  const checklistOk = moduloAtivo('checklist')
  secoes.push({
    id: 'legislacao',
    numero: '09',
    titulo: 'Legislação Aplicável + Checklist com Pendências',
    status: checklistOk ? 'ok' : 'pendente',
    avisoPendencia: 'Módulo não incluído no diagnóstico (Passo 0).',
    rotaCompletar: '/checklist-adequacao',
    rotuloCompletar: 'Abrir Checklist de Adequação',
    linhas: checklistOk
      ? [
          {
            rotulo: 'Fontes consultadas',
            valor: 'Consulta Artigo a Artigo (Matriz) e Radar Tributário deste cliente',
          },
          {
            rotulo: 'Pendências',
            valor: 'Acompanhe os itens em aberto no Checklist de Adequação',
          },
        ]
      : [],
  })

  // ---------- 10 PLANO DE AÇÃO (derivado das pendências reais)
  const planoItens: string[] = []
  secoes.forEach((s) => {
    if (s.status === 'pendente' && s.rotaCompletar) {
      planoItens.push(`${s.titulo}: ${s.avisoPendencia}`)
    }
  })
  if (risco && risco.nivel !== 'baixo') {
    ;(risco.recomendacoes || []).forEach((r) => planoItens.push(`Fornecedores: ${r}`))
  }
  secoes.push({
    id: 'plano',
    numero: '10',
    titulo: 'Plano de Ação',
    status: planoItens.length > 0 ? 'ok' : 'ok',
    avisoPendencia: 'Nenhuma pendência registrada — diagnóstico completo.',
    linhas: [],
    itens:
      planoItens.length > 0
        ? planoItens
        : ['Diagnóstico completo: nenhuma ação pendente registrada nas seções acima.'],
  })

  // ---------- CAPA / NÚMEROS-DESTAQUE
  const economia =
    moeda(calc?.economiaAnual) ??
    moeda(enf?.economia_anual_novo) ??
    moeda(enf?.economia_anual) ??
    moeda(compReg?.economiaAnual)
  const creditos = moeda(rec?.totalConservador) ?? moeda(rec?.totalIntegral)
  const riscoNum = risco?.metricas?.pctComprasSemCredito
  const numeros: NumeroDestaque[] = [
    { rotulo: 'Economia anual projetada na reforma', valor: economia ?? '— pendente' },
    { rotulo: 'Créditos recuperáveis (cenário conservador)', valor: creditos ?? '— pendente' },
    {
      rotulo: 'Compras sem crédito (risco de fornecedores)',
      valor: riscoNum != null ? (pct(riscoNum) ?? '— pendente') : '— pendente',
    },
  ]

  // FRASE-SÍNTESE — mesma lógica da Síntese 360° quando a página não passa uma pronta.
  const fraseInterna = (() => {
    const regime =
      texto(enf?.sistema_recomendado_novo) ??
      texto(enf?.regime_recomendado) ??
      calc?.regimeRecomendado ??
      null
    const nome = texto(e.clienteNome) || 'O cliente'
    const sujeito = regime ? `${nome} no regime ${regime}` : nome
    const partes: string[] = []
    const economiaN =
      num(calc?.economiaAnual) ?? num(enf?.economia_anual_novo) ?? num(enf?.economia_anual)
    if (economiaN !== null && economiaN > 0) {
      partes.push(`economia projetada de ${moeda(economiaN)} na reforma`)
    }
    const creditosN = num(rec?.totalConservador) ?? num(rec?.totalIntegral)
    if (creditosN !== null && creditosN > 0) {
      partes.push(`${moeda(creditosN)} em créditos não aproveitados hoje (cenário conservador)`)
    }
    if (partes.length === 0) return null
    return partes.length === 1
      ? `${sujeito}: ${partes[0]}.`
      : `${sujeito}: ${partes[0]} + ${partes.slice(1).join(' + ')}.`
  })()

  return {
    clienteNome: texto(e.clienteNome) || 'Cliente',
    cnpj: texto(e.cnpj),
    geradoEm: new Date().toLocaleString('pt-BR'),
    fraseSintese: texto(e.fraseSintese) ?? fraseInterna,
    numerosDestaque: numeros,
    secoes,
    pendencias,
  }
}
