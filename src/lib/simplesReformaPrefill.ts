/**
 * Pré-preenchimento da /simples-reforma a partir da Calculadora IBS/CBS.
 *
 * Padrão de chave do onboarding (contabilidade50_*): a Calculadora grava o
 * rascunho da sessão (faturamento 12m, folha 12m, regime e tipo de atividade)
 * e a página /simples-reforma lê na montagem para preencher os inputs. Sem
 * rascunho (acesso direto pela URL), a página usa os valores padrão.
 *
 * Só entrada de dados: NÃO altera o motor de cálculo de nenhum dos dois lados.
 * No logout o rascunho é apagado junto dos demais (AuthContext limpa chaves
 * com os prefixos usados pelo app: contabilidade5… e c50_).
 */

export const CHAVE_PREFILL_SIMPLES_REFORMA = 'contabilidade50_simples_reforma_prefill'

export interface DadosPrefillSimplesReforma {
  /** Faturamento dos últimos 12 meses (RBT12), em R$. */
  faturamento12m: number
  /** Folha de pagamento dos últimos 12 meses, em R$. */
  folha12m: number
  /** Regime atual da empresa na sessão da Calculadora. */
  regime: string
  /** Tipo de atividade da sessão (para sugerir o segmento/anexo). */
  tipoAtividade?: string
  origem: 'calculadora_ibs_cbs'
  geradoEm: string
}

export function gravarPrefillSimplesReforma(
  dados: Omit<DadosPrefillSimplesReforma, 'origem' | 'geradoEm'>,
): void {
  try {
    localStorage.setItem(
      CHAVE_PREFILL_SIMPLES_REFORMA,
      JSON.stringify({
        ...dados,
        origem: 'calculadora_ibs_cbs',
        geradoEm: new Date().toISOString(),
      } satisfies DadosPrefillSimplesReforma),
    )
  } catch {
    // localStorage indisponível — segue sem rascunho
  }
}

export function lerPrefillSimplesReforma(): DadosPrefillSimplesReforma | null {
  try {
    const raw = localStorage.getItem(CHAVE_PREFILL_SIMPLES_REFORMA)
    if (!raw) return null
    const r = JSON.parse(raw) as DadosPrefillSimplesReforma
    if (!r || r.origem !== 'calculadora_ibs_cbs') return null
    if (!Number.isFinite(r.faturamento12m) && !Number.isFinite(r.folha12m)) return null
    return r
  } catch {
    return null
  }
}

/** Mapeia o tipo de atividade da sessão para o segmento da calculadora DAS. */
export function segmentoDoTipoAtividade(tipoAtividade?: string): string | undefined {
  if (tipoAtividade === 'servico') return 'servicos-fator-r'
  if (tipoAtividade === 'industria') return 'industria'
  if (tipoAtividade === 'comercio' || tipoAtividade === 'misto') return 'comercio'
  return undefined
}
