/**
 * Fichas da norma do Radar — 0091: seed idempotente dos comentários de análise das
 * normas regulamentadoras da CBS/IBS (Decreto 12.955/2026, Decreto 13.194/2026 e
 * Resolução CGIBS 23/2026) na coleção radar_normas_fichas (0090).
 *
 * Cada ficha é gravada com user_id = 'seed-c50' (autor institucional "Contabilidade 5.0")
 * e chave_norma derivada de derivarChaveNorma({titulo, numero, ano, tributo}) — a MESMA
 * função usada na /legislacao ao abrir a ficha (dossiê v0.0.497+). Idempotente: pula a
 * chave que já existe (índice único de 0090).
 */
const MASTER_EMAIL = 'marcoschagasdiamond@icloud.com'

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

const FICHAS = [
  {
    titulo: 'Decreto nº 12.955/2026 — Regulamento da CBS',
    numero: '12.955/2026',
    ano: 2026,
    tributo: 'CBS',
  },
  {
    titulo: 'Decreto nº 13.194/2026 — Altera o Regulamento da CBS',
    numero: '13.194/2026',
    ano: 2026,
    tributo: 'CBS',
  },
  {
    titulo: 'Resolução CGIBS nº 23/2026 — Altera o Regulamento do IBS (CGIBS 6/2026)',
    numero: '23/2026',
    ano: 2026,
    tributo: 'IBS',
  },
]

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

const COMENTARIO_CGIBS23 = `O QUE MUDOU — Resolução CGIBS nº 23/2026 (altera o Regulamento do IBS — CGIBS 6/2026, DOU 02/12/2026):
Altera o regulamento do IBS editado pelo Comitê Gestor (Resolução CGIBS 6/2026): ajusta regras de apuração e compensação do IBS de competência compartilhada, alinhando o tratamento do imposto estadual/municipal às mudanças simultâneas do regulamento da CBS (Decreto 13.194/2026). Pontos de atenção: crédito presumido de estoque na parte do IBS, ordem de extinção de débitos na recepção pelo sistema de apuração e requisitos de documento fiscal no pagamento antecipado (5 dias).

IMPACTO POR SETOR:
• Comércio: crédito presumido de estoque também na parcela do IBS — somar ao benefício da CBS na projeção de caixa do inventário 31/12/2026.
• Indústria: alinhamento das regras CBS/IBS reduz risco de divergência de apuração entre os dois tributos; revisar parametrização segregada por ente.
• Serviços: prestadores sujeitos ao IBS municipal devem conferir os prazos de documento fiscal no pagamento antecipado (5 dias).
• Agro: requisito de exportação reduzido (30% da receita) vale para o conjunto do IBS/CBS — revisar enquadramento nos regimes específicos.

ORIENTAÇÕES DE AJUSTE:
1. Ler a Resolução em conjunto com o Decreto 13.194/2026 — as regras foram ajustadas em paralelo.
2. Atualizar a parametrização de apuração segregada por ente (União, Estado, Município).
3. Conferir se o sistema de apuração trata a extinção do débito na recepção do documento também para o IBS.
4. Reforçar o treinamento da equipe fiscal sobre as mudanças coordenadas CBS/IBS de dezembro/2026.`

const COMPARATIVOS = {
  12955: {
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
  },
  13194: {
    regra_antiga: `ANTES (Decreto 12.955/2026, texto original de 30/04/2026):
• Regulamento da CBS recém-editado, com regras iniciais de crédito presumido, extinção de débitos e substituição de documentos ainda sem refinamento operacional.
• Parametrização fiscal orientada pelo texto de abril/2026.`,
    regra_nova: `DEPOIS (Decreto 13.194/2026 — alteração de 02/12/2026):
• Refina crédito presumido de estoque (9,25%, inventário 31/12/2026, apropriação até 30/06/2027).
• Confirma extinção do débito na recepção pelo sistema de apuração (não na autorização da nota).
• Mantém substituição de documento por erro (art. 61-A) e pagamento antecipado com documento fiscal em 5 dias.
• Confirma compensação dos créditos PIS/Cofins com a CBS (art. 602) e requisito agro de 30%.`,
  },
  cgibs23: {
    regra_antiga: `ANTES (Regulamento do IBS — Resolução CGIBS 6/2026):
• Apuração e compensação do IBS sem alinhamento às mudanças do regulamento da CBS de dezembro/2026.
• Regras de crédito presumido e extinção de débitos diferentes das da CBS.`,
    regra_nova: `DEPOIS (Resolução CGIBS 23/2026 — alteração de 02/12/2026):
• Apuração e compensação do IBS alinhadas ao Decreto 13.194/2026 (recepção pelo sistema de apuração, crédito presumido, documento fiscal em 5 dias).
• Tratamento coordenado CBS/IBS na transição — reduz risco de divergência entre os dois tributos.`,
  },
}

migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('radar_normas_fichas')
    } catch (_) {
      throw new Error('radar_normas_fichas não existe — aplique a migração 0090 primeiro')
    }
    if (!col) throw new Error('radar_normas_fichas não existe — aplique a migração 0090 primeiro')

    for (const f of FICHAS) {
      const chave = derivarChaveNorma(f)
      let existente = null
      try {
        existente = app.findFirstRecordByFilter(col, 'chave_norma = {:chave}', { chave })
      } catch (_) {}
      if (existente) continue // idempotente — não sobrescreve comentário do usuário

      const comp = chave.includes('12955')
        ? COMPARATIVOS['12955']
        : chave.includes('13194')
          ? COMPARATIVOS['13194']
          : COMPARATIVOS['cgibs23']
      const comentario = chave.includes('12955')
        ? COMENTARIO_12955
        : chave.includes('13194')
          ? COMENTARIO_13194
          : COMENTARIO_CGIBS23

      const rec = new Record(col)
      rec.set('chave_norma', chave)
      rec.set('user_id', 'seed-c50')
      rec.set('autor_nome', 'Contabilidade 5.0 — Análise Técnica')
      rec.set('comentario', comentario)
      rec.set('regra_antiga', comp.regra_antiga)
      rec.set('regra_nova', comp.regra_nova)
      app.save(rec)
    }
  },
  (app) => {
    // Down: remove apenas as fichas seedadas por esta migração
    try {
      const col = app.findCollectionByNameOrId('radar_normas_fichas')
      const chaves = FICHAS.map((f) => derivarChaveNorma(f))
      for (const chave of chaves) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave_norma = {:chave}', { chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
