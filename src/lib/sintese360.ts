import type { DiagnosticoRecord } from '@/services/diagnosticos'
import type { SimulacaoCalculadora } from '@/types/simulacaoCalculadora'
import type { SimulacaoRecuperador } from '@/types/recuperadorCreditos'

/**
 * SÍNTESE 360° — derivada das TRÊS fontes do cliente:
 *  1. Diagnóstico (coleção `diagnosticos`)   → perfil e regime
 *  2. Última Calculadora (`simulacoes_calculadora`) → transição IBS/CBS
 *  3. Último Recuperador (`simulacoes_recuperador`) → créditos à vista
 *
 * Campos lidos conforme existem HOJE no banco (conferido por db_query em
 * 2026-12-15): simulacoes_calculadora tem aliquota_efetiva / economia_anual /
 * regime_recomendado / ano_base no topo do registro e resultados_json com
 * resultadoComparativo.ibsCbs; simulacoes_recuperador tem total_recuperavel_
 * integral / total_recuperavel_conservador / total_pis_cofins / total_folha no
 * topo. Todo acesso é defensivo: os JSON podem ter estrutura variável (versões
 * antigas), então o parse mostra o que houver sem quebrar a página/PDF.
 */

export interface Sintese360Perfil {
  regimeRecomendado: string | null
  regimeAtual: string | null
  cargaSimples: number | null
  cargaPresumido: number | null
  cargaReal: number | null
  economiaAnual: number | null
}

export interface Sintese360Calculadora {
  nomeSimulacao: string | null
  data: string | null
  aliquotaEfetiva: number | null
  aliquotaIbs: number | null
  aliquotaCbs: number | null
  impostoIbsCbs: number | null
  economiaAnual: number | null
  anoBase: number | null
  regimeRecomendado: string | null
}

export interface Sintese360Recuperador {
  nomeSimulacao: string | null
  data: string | null
  totalIntegral: number | null
  totalConservador: number | null
  totalPisCofins: number | null
  totalFolha: number | null
}

export interface Sintese360Dados {
  perfil: Sintese360Perfil | null
  calculadora: Sintese360Calculadora | null
  recuperador: Sintese360Recuperador | null
  frase: string | null
  clienteNome: string | null
}

/** Coage qualquer coisa em número finito ou null (JSON antigo pode vir como string). */
function num(v: unknown): number | null {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v.replace(/\./g, '').replace(',', '.'))
    return Number.isFinite(n) ? n : null
  }
  return null
}

function texto(v: unknown): string | null {
  return typeof v === 'string' && v.trim() !== '' ? v.trim() : null
}

function primeiroNumero(...valores: unknown[]): number | null {
  for (const v of valores) {
    const n = num(v)
    if (n !== null) return n
  }
  return null
}

// ---------------------------------------------------------------- 1. PERFIL
function extrairPerfil(diag: DiagnosticoRecord | null | undefined): Sintese360Perfil | null {
  if (!diag) return null
  const out: Sintese360Perfil = {
    regimeRecomendado:
      texto(diag.sistema_recomendado_novo) ?? texto(diag.regime_recomendado) ?? null,
    regimeAtual:
      texto(diag.regime_atual) ?? texto(diag.configuracoes_diagnostico_json?.regime_atual) ?? null,
    cargaSimples: primeiroNumero(diag.carga_simples_novo, diag.carga_simples),
    cargaPresumido: primeiroNumero(diag.carga_presumido_novo, diag.carga_presumido),
    cargaReal: primeiroNumero(diag.carga_real_novo, diag.carga_real),
    economiaAnual: primeiroNumero(diag.economia_anual_novo, diag.economia_anual),
  }
  // Regime válido = pelo menos o recomendado ou alguma carga calculada
  const temAlgo =
    out.regimeRecomendado !== null ||
    [out.cargaSimples, out.cargaPresumido, out.cargaReal, out.economiaAnual].some((v) => v !== null)
  return temAlgo ? out : null
}

// ---------------------------------------------------- 2. CALCULADORA IBS/CBS
function extrairCalculadora(
  sim: SimulacaoCalculadora | null | undefined,
): Sintese360Calculadora | null {
  if (!sim) return null
  const res = (sim.resultados ?? {}) as Record<string, any>
  const comparativo = (res.resultadoComparativo ?? {}) as Record<string, any>
  const ibsCbs = (comparativo.ibsCbs ?? {}) as Record<string, any>
  const dashboard = (res.resultadoDashboard ?? {}) as Record<string, any>
  const simples = (res.resultadoSimples ?? {}) as Record<string, any>

  const out: Sintese360Calculadora = {
    nomeSimulacao: texto(sim.nome),
    data: texto(sim.created),
    aliquotaEfetiva: primeiroNumero(
      sim.aliquota_efetiva,
      ibsCbs.aliquotaEfetiva,
      dashboard.aliquotaEfetivaNova,
      simples.aliquotaEfetiva,
    ),
    // IBS/CBS só entra quando o resultado guarda a alíquota/valor — se não
    // houver, o campo fica null e a UI simplesmente não mostra a linha.
    aliquotaIbs: primeiroNumero(simples.aliquotaIbsAplicada),
    aliquotaCbs: primeiroNumero(simples.aliquotaCbsAplicada),
    impostoIbsCbs: primeiroNumero(ibsCbs.totalNominal, simples.totalDebito),
    economiaAnual: primeiroNumero(
      sim.economia_anual,
      dashboard.economiaAnualProjetada,
      comparativo.economiaVersusPior,
    ),
    anoBase: primeiroNumero(sim.ano_base, sim.parametros?.anoOperacao),
    regimeRecomendado: texto(sim.regime_recomendado) ?? texto(dashboard.regimeRecomendado) ?? null,
  }

  const temAlgo = Object.values(out).some((v) => v !== null)
  return temAlgo ? out : null
}

// ------------------------------------------------------ 3. RECUPERADOR
function extrairRecuperador(
  sim: SimulacaoRecuperador | null | undefined,
): Sintese360Recuperador | null {
  if (!sim) return null
  const res = (sim.resultados ?? {}) as Record<string, any>

  const out: Sintese360Recuperador = {
    nomeSimulacao: texto(sim.nome),
    data: texto(sim.created),
    totalIntegral: primeiroNumero(sim.total_recuperavel_integral, res.totalIntegralCorrigido),
    totalConservador: primeiroNumero(
      sim.total_recuperavel_conservador,
      res.totalConservadorCorrigido,
    ),
    totalPisCofins: primeiroNumero(sim.total_pis_cofins, res.totalPisCofinsCorrigido),
    totalFolha: primeiroNumero(sim.total_folha, res.totalFolhaCorrigido),
  }

  const temAlgo = Object.values(out).some((v) => v !== null)
  return temAlgo ? out : null
}

// --------------------------------------------------- FRASE-SÍNTESE
function montarFrase(
  clienteNome: string | null,
  perfil: Sintese360Perfil | null,
  calc: Sintese360Calculadora | null,
  rec: Sintese360Recuperador | null,
): string | null {
  const nome = clienteNome || 'O cliente'
  const regime = perfil?.regimeRecomendado || calc?.regimeRecomendado || null
  const sujeito = regime ? `${nome} no regime ${regime}` : `${nome}`

  const fmt = (v: number) =>
    'R$ ' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

  const partes: string[] = []

  // Economia da reforma: soma o que cada fonte projetou de economia anual
  const economias = [calc?.economiaAnual, perfil?.economiaAnual].filter(
    (v): v is number => v !== null && v !== undefined,
  )
  const economiaReforma = economias.length > 0 ? Math.max(...economias) : null
  if (economiaReforma !== null && economiaReforma > 0) {
    partes.push(`economia projetada de ${fmt(economiaReforma)} na reforma`)
  }

  // Créditos: apresentar o CONSERVADOR como o número honesto
  if (rec?.totalConservador && rec.totalConservador > 0) {
    partes.push(
      `${fmt(rec.totalConservador)} em créditos não aproveitados hoje (cenário conservador)`,
    )
  } else if (rec?.totalIntegral && rec.totalIntegral > 0) {
    partes.push(`${fmt(rec.totalIntegral)} em créditos a revisar (estimativa integral)`)
  }

  if (partes.length === 0) {
    const temQualquer = Boolean(perfil || calc || rec)
    return temQualquer
      ? `${sujeito}: ainda não há economia projetada ou créditos recuperáveis apurados nas ferramentas — rode os simuladores abaixo para completar a síntese.`
      : null
  }

  return partes.length === 1
    ? `${sujeito}: ${partes[0]}.`
    : `${sujeito}: ${partes[0]} + ${partes.slice(1).join(' + ')}.`
}

/** Monta a síntese completa a partir dos três registros brutos (parse defensivo). */
export function montarSintese360(entrada: {
  clienteNome?: string | null
  diagnostico?: DiagnosticoRecord | null
  calculadora?: SimulacaoCalculadora | null
  recuperador?: SimulacaoRecuperador | null
}): Sintese360Dados {
  const perfil = extrairPerfil(entrada.diagnostico ?? null)
  const calculadora = extrairCalculadora(entrada.calculadora ?? null)
  const recuperador = extrairRecuperador(entrada.recuperador ?? null)
  const clienteNome = (entrada.clienteNome || '').trim() || null

  return {
    perfil,
    calculadora,
    recuperador,
    frase: montarFrase(clienteNome, perfil, calculadora, recuperador),
    clienteNome,
  }
}

/** Formata moeda pt-BR tolerante a null/NaN (para tela e PDF). */
export function moedaSintese(v: number | null | undefined): string | null {
  const n = num(v)
  if (n === null) return null
  return 'R$ ' + n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

/** Formata percentual pt-BR tolerante a null (alíquotas). */
export function percentualSintese(v: number | null | undefined): string | null {
  const n = num(v)
  if (n === null) return null
  return `${n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`
}

/** "07/11/2026" a partir do created do registro (string ISO do PocketBase). */
export function dataSintese(v: string | null | undefined): string | null {
  if (!v) return null
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('pt-BR')
}
