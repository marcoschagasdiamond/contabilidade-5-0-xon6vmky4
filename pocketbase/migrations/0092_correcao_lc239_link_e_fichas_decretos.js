/**
 * Correção de dados — 0092 (idempotente, padrão de backfill do projeto):
 *
 * 1) notificacoes_tributarias: a ocorrência da LC 239/2026 gravou link_acao = '/legislacao'
 *    (rota interna do app, não é URL oficial). Troca pela URL absoluta do DOU.
 *
 * 2) radar_normas_fichas: a migração 0091 gravou o MESMO conteúdo (comentário/comparativo
 *    da Resolução CGIBS 23/2026) nas três fichas — a das fichas do Decreto 12.955/2026 e
 *    do Decreto 13.194/2026 deve conter a análise própria de cada decreto. Reescreve o
 *    conteúdo das duas (as chaves já existem, índice único de 0090).
 */
const URL_DOU_LC239 =
  'https://www.in.gov.br/web/dou/-/lei-complementar-n-239-de-24-de-novembro-de-2026-745996277'

function derivarChaveNorma(item) {
  const base = `${item.tributo || 'geral'}-${item.titulo}-${item.ano || ''}`
  return base
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100)
}

migrate(
  (db) => {
    const agora = new Date().toISOString().replace('T', ' ').slice(0, 19) + '.000Z'

    // ---- 1) LC 239/2026: link_acao interno -> URL oficial do DOU ----
    const lc239 = db
      .collection('notificacoes_tributarias')
      .getFirstListItem("titulo ~ '239' && link_acao = '/legislacao'")
    if (lc239) {
      db.collection('notificacoes_tributarias').update(lc239.id, {
        link_acao: URL_DOU_LC239,
      })
    }

    // ---- 2) Fichas dos decretos: conteúdo correto por norma ----
    const COMENTARIO_12955 = `O QUE MUDOU — Decreto 12.955/2026 (regulamento da CBS, DOU 30/04/2026):
Regulamenta a CBS instituída pela LC 214/2025: fato gerador, base de cálculo, não cumulatividade plena, regimes especiais e obrigações acessórias. Pontos centrais: (a) confirma a alíquota de referência de 8,8% para 2027 e o tratamento do período-teste de 2026 (CBS 0,9% compensável); (b) dispensa a emissão de documento fiscal no pagamento antecipado quando a nota definitiva for emitida em até 5 dias; (c) a extinção do débito de CBS deixa de depender da autorização da nota e passa a ocorrer na recepção do documento pelo sistema de apuração; (d) cria o art. 61-A para substituição de documento fiscal emitido com erro; (e) institui crédito presumido de estoque de 9,25% sobre o inventário de 31/12/2026, apropriável até 30/06/2027; (f) garante que créditos PIS/Cofins remanescentes sobrevivem à extinção dos tributos e são compensáveis com a CBS (art. 602); (g) reduz o requisito de exportação agropecuária de 50% para 30% da receita; (h) regra do Simples Nacional: quem recebeu ressarcimento na transição não pode sair do regime regular no período.

IMPACTO POR SETOR:
• Comércio: crédito presumido de estoque injeta caixa imediato — mapear inventário 31/12/2026 e documentar quantidades e valores; prazo de apropriação até 30/06/2027.
• Indústria: crédito presumido sobre matéria-prima e produto acabado em estoque; revisar contagem de inventário e conciliar com o saldo de créditos PIS/Cofins (art. 602) para compensação com CBS.
• Serviços: menor efeito do crédito de estoque; foco na substituição de documento por erro (art. 61-A) e na nova ordem de extinção de débitos — apuração precisa conciliar recepção x autorização.
• Agro: requisito de exportação reduzido de 50% para 30% da receita amplia o acesso ao tratamento favorecido; revisar apuração da receita de exportação.

ORIENTAÇÕES DE AJUSTE:
1. Agendar inventário físico contábil em 31/12/2026 com laudo documentado (base do crédito presumido de 9,25%).
2. Ajustar o processo de emissão: pagamento antecipado com documento fiscal em até 5 dias; regra de estorno/substituição pelo art. 61-A.
3. Revisar a conciliação do sistema de apuração: a extinção do débito ocorre na recepção do documento, não na autorização da nota.
4. Inventariar os créditos PIS/Cofins remanescentes e programar a compensação com a CBS (art. 602) antes da extinção.
5. Clientes do Simples Nacional que receberam ressarcimento: alertar sobre a vedação de saída do regime regular no período.`

    const COMENTARIO_13194 = `O QUE MUDOU — Decreto 13.194/2026 (altera o regulamento da CBS, DOU 02/12/2026):
Ajusta o Regulamento da CBS (Decreto 12.955/2026) aprovado em 2026: refina regras de crédito presumido de estoque, ordem de extinção de débitos, substituição de documentos por erro e o tratamento do pagamento antecipado com documento fiscal em 5 dias. Mantém o crédito presumido de 9,25% sobre o inventário de 31/12/2026 (apropriação até 30/06/2027), a compensação dos créditos PIS/Cofins com a CBS (art. 602) e o requisito de exportação agro de 30% da receita.

IMPACTO POR SETOR:
• Comércio: confirma o calendário do crédito presumido — inventário 31/12/2026, apropriação até 30/06/2027; ajustar parametrização fiscal antes do fechamento do ano.
• Indústria: regras de substituição de documento por erro (art. 61-A) reduzem risco de descasamento entre nota autorizada e apuração; revisar rotina de retificação.
• Serviços: nova ordem de extinção de débitos (recepção pelo sistema de apuração) exige conciliação diária entre emissão e apuração.
• Agro: mantido o requisito reduzido de 30% da receita de exportação — conferir apuração da receita no período.

ORIENTAÇÕES DE AJUSTE:
1. Revisar a parametrização do ERP com o texto alterado antes de 31/12/2026 (base do crédito presumido).
2. Testar a rotina de pagamento antecipado com documento fiscal em 5 dias.
3. Verificar se o sistema de apuração registra a extinção do débito na recepção do documento.
4. Confirmar o mapeamento dos créditos PIS/Cofins para compensação com a CBS (art. 602).`

    const COMPARATIVO_12955 = {
      regra_antiga: `ANTES (sem regulamento / LC 214 crua):
• Ordem de extinção do débito: dependia da autorização da nota fiscal.
• Pagamento antecipado: sem disciplina específica de documento fiscal.
• Substituição de documento por erro: sem procedimento padronizado.
• Crédito presumido de estoque: não existia.
• Créditos PIS/Cofins remanescentes: sem regra clara de destino.
• Exportação agro: requisito de 50% da receita.
• Simples Nacional: sem regra de saída após ressarcimento.`,
      regra_nova: `DEPOIS (Decreto 12.955/2026 — regulamento da CBS):
• Ordem de extinção: ocorre na recepção do documento pelo sistema de apuração.
• Pagamento antecipado: documento fiscal emitido em até 5 dias.
• Substituição por erro: art. 61-A, procedimento regulamentado.
• Crédito presumido: 9,25% sobre o estoque inventariado em 31/12/2026, apropriável até 30/06/2027.
• Créditos PIS/Cofins: sobrevivem e são compensáveis com a CBS (art. 602).
• Exportação agro: requisito reduzido para 30% da receita.
• Simples Nacional: quem recebeu ressarcimento não pode sair do regime regular no período.`,
    }

    const COMPARATIVO_13194 = {
      regra_antiga: `ANTES (Decreto 12.955/2026, texto original de 30/04/2026):
• Regulamento da CBS recém-editado, com regras iniciais de crédito presumido, extinção de débitos e substituição de documentos ainda sem refinamento operacional.
• Parametrização fiscal orientada pelo texto de abril/2026.`,
      regra_nova: `DEPOIS (Decreto 13.194/2026 — alteração de 02/12/2026):
• Refina crédito presumido de estoque (9,25%, inventário 31/12/2026, apropriação até 30/06/2027).
• Confirma extinção do débito na recepção pelo sistema de apuração (não na autorização da nota).
• Mantém substituição de documento por erro (art. 61-A) e pagamento antecipado com documento fiscal em 5 dias.
• Confirma compensação dos créditos PIS/Cofins com a CBS (art. 602) e requisito agro de 30%.`,
    }

    const fichas = db.collection('radar_normas_fichas')
    const correcoes = [
      {
        chave: derivarChaveNorma({
          titulo: 'Decreto nº 12.955/2026 — Regulamento da CBS',
          numero: '12.955/2026',
          ano: 2026,
          tributo: 'CBS',
        }),
        comentario: COMENTARIO_12955,
        comparativo: COMPARATIVO_12955,
      },
      {
        chave: derivarChaveNorma({
          titulo: 'Decreto nº 13.194/2026 — Altera o Regulamento da CBS',
          numero: '13.194/2026',
          ano: 2026,
          tributo: 'CBS',
        }),
        comentario: COMENTARIO_13194,
        comparativo: COMPARATIVO_13194,
      },
    ]

    for (const c of correcoes) {
      try {
        const ficha = fichas.getFirstListItem(`chave_norma = "${c.chave}"`)
        fichas.update(ficha.id, {
          comentario: c.comentario,
          regra_antiga: c.comparativo.regra_antiga,
          regra_nova: c.comparativo.regra_nova,
          updated: agora,
        })
      } catch (_) {
        // Ficha não existe (ou já corrigida por outra via) — nada a fazer, idempotente.
      }
    }
  },
  (db) => {
    // Down: rollback da correção da LC 239 de volta à rota interna original
    try {
      const lc239 = db
        .collection('notificacoes_tributarias')
        .getFirstListItem(`link_acao = "${URL_DOU_LC239}"`)
      if (lc239) {
        db.collection('notificacoes_tributarias').update(lc239.id, {
          link_acao: '/legislacao',
        })
      }
    } catch (_) {
      /* registro inexistente — nada a reverter */
    }
  },
)
