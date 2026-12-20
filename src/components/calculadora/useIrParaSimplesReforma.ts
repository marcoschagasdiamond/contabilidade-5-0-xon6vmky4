import { useNavigate } from 'react-router-dom'
import { useCalculadoraIbsCbs } from '@/context/CalculadoraIbsCbsContext'
import { gravarPrefillSimplesReforma } from '@/lib/simplesReformaPrefill'

/**
 * Atalho "Simples na Reforma 2027" da Calculadora IBS/CBS: grava o rascunho
 * da sessão (faturamento 12m, folha 12m, regime, tipo de atividade) em
 * localStorage — mesmo padrão de chave do pré-preenchimento do onboarding —
 * e navega para /simples-reforma, que lê o rascunho na montagem.
 *
 * Extraído de Modulo1Configuracoes (v0.0.573) sem mudança de comportamento,
 * para reuso na barra lateral de módulos (CalculadoraIbsCbs.tsx). Só entrada
 * de dados: não altera nenhum cálculo.
 */
export function useIrParaSimplesReforma() {
  const navigate = useNavigate()
  const { config, folhaPagamentoMensal } = useCalculadoraIbsCbs()

  return () => {
    gravarPrefillSimplesReforma({
      faturamento12m: Math.max(0, config.faturamentoMensal ?? 0) * 12,
      folha12m: Math.max(0, folhaPagamentoMensal ?? 0) * 12,
      regime: config.regimeAtualEmpresa || '',
      tipoAtividade: config.tipoAtividade,
    })
    navigate('/simples-reforma')
  }
}
