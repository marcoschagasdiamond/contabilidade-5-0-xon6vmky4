/**
 * Validação ponta a ponta do Relatório 360° — resumo das 7 etapas auditadas
 * (banner home → /dados-empresa → /diagnostico-360 → /diagnostico-relatorio →
 * 'Fazer Outro Diagnóstico'), para consulta futura.
 *
 * Resultado (auditoria v1): nenhuma quebra pontual no fluxo do 360 —
 * persistência grava user_id/cliente_id, consolidação nunca lança (fallbacks
 * por CNPJ/nome) e o botão de reinício navega limpo a /diagnostico-360.
 *
 * NOTA v0.0.589: o 404 tabelas_anexos_simples dos logs veio de um build antigo
 * (assinatura perPage=50 + filter anexo/faixa que não existe mais no código).
 * O código atual lê as coleções corretas simples_reforma_anexos /
 * simples_reforma_faixas (migração 0116, serviço src/services/simplesReforma.ts),
 * degrada com estado vazio elegante e não gera mais esse 404.
 */

export type StatusEtapa = 'OK' | 'COM_RESSALVA' | 'QUEBRADO'

export interface EtapaValidacao360 {
  etapa: string
  status: StatusEtapa
  evidencia: string
}

export const VALIDACAO_360: EtapaValidacao360[] = [
  {
    etapa: '1. Entrada: banner home → cadastro/login → /dados-empresa',
    status: 'OK',
    evidencia:
      'SecaoBannerDiagnosticoHome leva a /cadastro deslogado e ao fluxo logado; rotas do diagnóstico sob RotaAutenticada (App.tsx).',
  },
  {
    etapa: '2. /diagnostico-360: 5 pilares + persistência',
    status: 'COM_RESSALVA',
    evidencia:
      'createDiagnostico grava user_id/cliente_id (registro 4k89oeiyz55ju6z no banco); ressalva: zero linhas tipo_diagnostico=360 hoje.',
  },
  {
    etapa: '3. /diagnostico-relatorio: consolidação',
    status: 'OK',
    evidencia:
      'relatorioCompleto360 + buscarDiagnosticosPorEmpresa nunca lançam (devolvem []) — não quebra com respostas parciais/ausentes.',
  },
  {
    etapa: "4. Botão 'Fazer Outro Diagnóstico'",
    status: 'OK',
    evidencia:
      'Navega limpo a /diagnostico-360; respostas vivem em registros por tipo; exclusão por tipo sem vazamento. Visual pendente (QA não renderiza).',
  },
  {
    etapa: '5. /carteira (% por cliente) + botão no /diagnostico-360',
    status: 'OK',
    evidencia:
      'Carteira usa a mesma getDiagnosticosPorCliente do fluxo — % coerente com o relatório.',
  },
  {
    etapa: '6. Regras de acesso (empresário/analista/master)',
    status: 'OK',
    evidencia:
      'user_id gravado sempre com sessão; empresário filtra o próprio; Master (Marco) vê tudo (v0.0.369); gotcha "lista sem token = 200 vazio" respeitado.',
  },
  {
    etapa: '7. Logs de runtime',
    status: 'COM_RESSALVA',
    evidencia:
      'Nenhum 4xx/5xx em /diagnostico*. O 404 tabelas_anexos_simples era de build antigo — o código atual usa simples_reforma_anexos/faixas (0116), sem esse 404. 400 POST simulacoes_calculadora: tratado à parte (v0.0.588).',
  },
]

export function resumoValidacao360(): string {
  const contagem = VALIDACAO_360.reduce<Record<string, number>>((acc, e) => {
    acc[e.status] = (acc[e.status] ?? 0) + 1
    return acc
  }, {})
  return `Relatório 360°: ${contagem.OK ?? 0} OK, ${contagem.COM_RESSALVA ?? 0} com ressalva, ${contagem.QUEBRADO ?? 0} quebrado.`
}
