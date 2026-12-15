/**
 * Conclusão de risco da Análise de Fornecedores (Etapa 06).
 *
 * Gera um diagnóstico de risco (Baixo/Médio/Alto) a partir dos DADOS REAIS da
 * carteira calculada: % das compras sem crédito, R$/ano em risco, concentração
 * de fornecedor e recomendações de renegociação/substituição. Nada de texto
 * fixo — muda conforme os dados.
 */

export type NivelRiscoFornecedores = 'baixo' | 'medio' | 'alto'

export interface ConclusaoRiscoFornecedores {
  nivel: NivelRiscoFornecedores
  rotuloNivel: 'BAIXO' | 'MÉDIO' | 'ALTO'
  /** Frase principal no formato aprovado pelo usuário. */
  frase: string
  /** Dados brutos usados no cálculo (para auditoria/relatório futuro). */
  metricas: {
    totalFornecedores: number
    fornecedoresSemCredito: number
    pctComprasSemCredito: number
    valorAnualEmRisco: number
    creditoPerdidoAno: number
    fornecedoresMistos: number
    /** Concentração: maior fornecedor e % das compras que ele responde. */
    maiorFornecedorNome: string
    maiorFornecedorPct: number
    concentracaoAlta: boolean
    /** Crédito potencial recuperável renegociando os 2 maiores sem crédito. */
    economiaPotencialTop2: number
  }
  recomendacoes: string[]
}

interface ItemDetalhado {
  fornecedor: {
    nome: string
    regime?: string
    classificacao_credito?: string
    percentual_credito_parcial?: number
  }
  volumeCompras: number
  creditoAproveitavel: number
  creditoPerdido: number
}

const fmtBrl = (v: number) =>
  v >= 1000000
    ? `R$ ${(v / 1000000).toFixed(1).replace('.', ',')} mi`
    : v >= 1000
      ? `R$ ${Math.round(v / 1000)} mil`
      : `R$ ${v.toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`

/** Crédito efetivamente gerado por um item, em fração (0..1). */
const fracaoCredito = (f: ItemDetalhado['fornecedor']): number => {
  const classificacao = f.classificacao_credito || 'integral'
  if (classificacao === 'integral') {
    // Lucro Real/Presumido geram crédito; Simples tradicional não gera na entrada.
    return f.regime === 'simples_nacional' ? 0 : 1
  }
  if (classificacao === 'parcial')
    return Math.min(1, Math.max(0, (f.percentual_credito_parcial || 50) / 100))
  return 0 // nao_gera
}

/**
 * Calcula a conclusão de risco a partir do detalhamento da carteira
 * (mesma saída de calcularResumoCarteiraFornecedores().detalhamentoPorFornecedor).
 */
export function calcularConclusaoRiscoFornecedores(
  detalhamento: ItemDetalhado[],
  anoTransicao: number,
): ConclusaoRiscoFornecedores | null {
  if (detalhamento.length === 0) return null

  const volumeTotal = detalhamento.reduce((acc, i) => acc + (Number(i.volumeCompras) || 0), 0)
  if (volumeTotal <= 0) return null

  // "Sem crédito" = gera zero crédito na entrada (Simples tradicional ou itens não geradores).
  const semCredito = detalhamento.filter((i) => fracaoCredito(i.fornecedor) === 0)
  const mistos = detalhamento.filter(
    (i) => i.fornecedor.regime === 'misto' || i.fornecedor.classificacao_credito === 'parcial',
  )

  const volumeSemCredito = semCredito.reduce((acc, i) => acc + (Number(i.volumeCompras) || 0), 0)
  const pctComprasSemCredito = (volumeSemCredito / volumeTotal) * 100
  const creditoPerdidoAno = detalhamento.reduce(
    (acc, i) => acc + (Number(i.creditoPerdido) || 0),
    0,
  )

  // Concentração: maior fornecedor em volume.
  const ordenados = [...detalhamento].sort(
    (a, b) => (Number(b.volumeCompras) || 0) - (Number(a.volumeCompras) || 0),
  )
  const maior = ordenados[0]
  const maiorPct = ((Number(maior.volumeCompras) || 0) / volumeTotal) * 100
  const concentracaoAlta = maiorPct >= 30 && ordenados.length >= 2

  // Economia potencial: créditos perdidos nos 2 maiores fornecedores sem crédito.
  const top2SemCredito = [...semCredito]
    .sort((a, b) => (Number(b.creditoPerdido) || 0) - (Number(a.creditoPerdido) || 0))
    .slice(0, 2)
  const economiaPotencialTop2 = top2SemCredito.reduce(
    (acc, i) => acc + (Number(i.creditoPerdido) || 0),
    0,
  )

  // Nível de risco: combinado % de compras sem crédito + crédito perdido.
  let nivel: NivelRiscoFornecedores
  if (pctComprasSemCredito >= 25 || creditoPerdidoAno >= 100000) {
    nivel = 'alto'
  } else if (pctComprasSemCredito >= 10 || creditoPerdidoAno >= 25000) {
    nivel = 'medio'
  } else {
    nivel = 'baixo'
  }

  const rotuloNivel = nivel === 'alto' ? 'ALTO' : nivel === 'medio' ? 'MÉDIO' : 'BAIXO'

  // Frase principal — gerada dos dados, no formato aprovado.
  const partes: string[] = []
  if (semCredito.length > 0) {
    partes.push(
      `Dos ${detalhamento.length} fornecedores analisados, ${semCredito.length} (${pctComprasSemCredito.toFixed(0)}% das compras, ${fmtBrl(volumeSemCredito)}/ano) não geram crédito na reforma em ${anoTransicao} — risco ${rotuloNivel}`,
    )
  } else {
    partes.push(
      `Dos ${detalhamento.length} fornecedores analisados, nenhum está integralmente sem crédito em ${anoTransicao} — risco ${rotuloNivel}`,
    )
  }
  if (mistos.length > 0) {
    partes.push(`${mistos.length} fornecedor(es) misto(s)/parcial(is) geram crédito parcial`)
  }
  if (concentracaoAlta) {
    partes.push(
      `concentrado em 1 fornecedor (${maior.fornecedor.nome}, ${maiorPct.toFixed(0)}% das compras) — diversificar`,
    )
  }

  const recomendacoes: string[] = []
  if (top2SemCredito.length > 0 && economiaPotencialTop2 > 0) {
    const nomes = top2SemCredito.map((i) => i.fornecedor.nome).join(' e ')
    recomendacoes.push(
      `Renegociar ou substituir ${top2SemCredito.length > 1 ? 'os' : 'o'} maior(es) fornecedor(es) sem crédito (${nomes}) — economia potencial de ${fmtBrl(economiaPotencialTop2)} em créditos`,
    )
  }
  recomendacoes.push('Priorizar fornecedores do Lucro Real nas próximas cotações')
  if (concentracaoAlta) {
    recomendacoes.push(
      `Diversificar a base: 1 fornecedor responde por ${maiorPct.toFixed(0)}% das compras`,
    )
  }
  if (nivel === 'baixo') {
    recomendacoes.push('Manter monitoramento anual da carteira durante a transição (2026–2033)')
  }

  return {
    nivel,
    rotuloNivel,
    frase: `${partes.join('. ')}.`,
    metricas: {
      totalFornecedores: detalhamento.length,
      fornecedoresSemCredito: semCredito.length,
      pctComprasSemCredito: Math.round(pctComprasSemCredito * 10) / 10,
      valorAnualEmRisco: Math.round(volumeSemCredito * 100) / 100,
      creditoPerdidoAno: Math.round(creditoPerdidoAno * 100) / 100,
      fornecedoresMistos: mistos.length,
      maiorFornecedorNome: maior.fornecedor.nome,
      maiorFornecedorPct: Math.round(maiorPct * 10) / 10,
      concentracaoAlta,
      economiaPotencialTop2: Math.round(economiaPotencialTop2 * 100) / 100,
    },
    recomendacoes,
  }
}
