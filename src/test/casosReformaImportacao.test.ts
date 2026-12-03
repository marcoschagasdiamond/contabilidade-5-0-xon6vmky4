import { describe, it, expect } from 'vitest'
import {
  parseCsv,
  linhaParaCaso,
  calcularPrioridade,
  derivarTipoImpacto,
  normalizarCabecalho,
} from '@/lib/casosReformaImportacao'
import { notaAtualizacaoCaso } from '@/types/casoReforma'

const CSV_EXEMPLO = [
  'id_caso;bloco_tematico;tributos_afetados;tipo_operacao;regime_contribuinte;setor;titulo;situacao;questao_central;tratamento_entendimento;fundamentacao_normativa;impacto;risco;esforco;prioridade;acao_necessaria;area_responsavel;prazo;observacoes_lacunas',
  'RT-001;Transição;IBS/CBS;Venda de mercadorias;Lucro Real;Indústria;Crédito presumido;;;;;Alto;Alto;; ;Revisar contratos;Fiscal;2027;',
  'RT-002;Split Payment;IBS;Venda de serviços;Simples Nacional;Serviços;Retenção no split;;;;;Baixo;Médio;;;Tributário;2026;',
  'RT-018;PERSE;CBS;Venda;Lucro Presumido;Saúde;Benefício PERSE encerrado;;;;;Alto;Alto;;;Jurídico;2025;',
  'RT-006;DIFAL;ICMS;Venda interestadual;Simples Nacional;Comércio;DIFAL do Simples;;;;;Alto;Alto;;;Fiscal;2022;',
  'RT-013;DIFAL;ICMS;Venda interestadual;Simples Nacional;Comércio;DIFAL Simples - crédito;;;;;Alto;Alto;;;Fiscal;2022;',
  ';Sem id;IBS;Venda;Lucro Real;Indústria;sem id;;;;;Alto;Alto;;;Fiscal;;',
  'RT-004;Transição;IBS;Venda;Lucro Real;Indústria;;sem titulo;;;;;Alto;Alto;;;Fiscal;;',
].join('\n')

describe('casosReformaImportacao', () => {
  it('normaliza cabeçalho (acento, espaço, maiúsculas)', () => {
    expect(normalizarCabecalho('ID_Caso ')).toBe('id_caso')
    expect(normalizarCabecalho('Observações / Lacunas')).toBe('observacoes_lacunas')
  })

  it('faz parse CSV separado por ; com campos entre aspas', () => {
    const csv = 'a;b\n"1";"x;y"\n2;z'
    const linhas = parseCsv(csv)
    expect(linhas).toHaveLength(2)
    expect(linhas[0].a).toBe('1')
    expect(linhas[0].b).toBe('x;y')
    expect(linhas[1].a).toBe('2')
  })

  it('calcula prioridade P1/P2/P3 pela fórmula', () => {
    expect(calcularPrioridade('Alto', 'Alto')).toBe('P1')
    expect(calcularPrioridade('Alto', 'Médio')).toBe('P2')
    expect(calcularPrioridade('Alto', 'Baixo')).toBe('P3')
    expect(calcularPrioridade('Baixo', 'Alto')).toBe('P3')
  })

  it('deriva tipo de impacto do texto', () => {
    expect(
      derivarTipoImpacto({
        impacto: 'Alto',
        titulo: 'Redução de carga com créditos',
        situacao: '',
        tratamento_entendimento: '',
      }),
    ).toBe('reducao')
    expect(
      derivarTipoImpacto({
        impacto: 'Alto',
        titulo: 'Aumento de carga com autuação',
        situacao: '',
        tratamento_entendimento: '',
      }),
    ).toBe('aumento')
    expect(
      derivarTipoImpacto({
        impacto: 'Alto',
        titulo: 'Redução de carga, mas aumento de obrigação',
        situacao: '',
        tratamento_entendimento: '',
      }),
    ).toBe('misto')
  })

  it('linhaParaCaso valida id_caso e titulo obrigatórios', () => {
    const linhas = parseCsv(CSV_EXEMPLO)
    const ok = linhaParaCaso(linhas[0], 2)
    expect(ok.caso).toBeDefined()
    expect(ok.caso!.id_caso).toBe('RT-001')
    expect(ok.caso!.prioridade).toBe('P1')
    expect(ok.caso!.setor).toBe('Indústria')

    const semId = linhaParaCaso(linhas[5], 7)
    expect(semId.caso).toBeUndefined()
    expect(semId.motivo).toContain('id_caso')

    const semTitulo = linhaParaCaso(linhas[6], 8)
    expect(semTitulo.caso).toBeUndefined()
    expect(semTitulo.motivo).toContain('titulo')
  })

  it('prioridade vazia é calculada, preenchida é mantida', () => {
    const linhas = parseCsv(CSV_EXEMPLO)
    const c = linhaParaCaso(linhas[0], 2).caso!
    expect(c.prioridade).toBe('P1')
    // RT-002: impacto Baixo, risco Médio → P3
    const c2 = linhaParaCaso(linhas[1], 3).caso!
    expect(c2.prioridade).toBe('P3')
  })

  it('notas de atualização existem para RT-018, RT-006 e RT-013', () => {
    expect(notaAtualizacaoCaso('RT-018')).not.toBeNull()
    expect(notaAtualizacaoCaso('RT-018')!.texto).toContain('PERSE')
    expect(notaAtualizacaoCaso('rt-006')).not.toBeNull()
    expect(notaAtualizacaoCaso('rt-006')!.texto).toContain('DIFAL')
    expect(notaAtualizacaoCaso('RT-013')).not.toBeNull()
    expect(notaAtualizacaoCaso('RT-013')!.texto).toContain('ADI 5469')
    expect(notaAtualizacaoCaso('RT-999')).toBeNull()
  })
})
