/**
 * Simples na Reforma 2027 — 0117: coleção `prazos_simples_reforma` (Fatia 1
 * dos prazos) — a tabela autoral de 14 prazos da transição (2026 a 2028),
 * com data/"o que vale"/base legal/marca de confiança/link da fonte, VIVA no
 * banco no lugar dos cards hardcoded (mesmo padrão da 0116: catálogo editável
 * no painel sem nova versão do app — o CGSN pode publicar novos prazos).
 *
 * Campos (contrato da fatia): ordem, titulo, tipo ('janela'|'evento'),
 * quando_inicio/quando_fim (date, opcionais — evento pode ter só fim),
 * quando_texto (exibição literal), o_que_vale, base_legal,
 * marca ('confirmado'|'validar'|'secundario'), fonte_url, fonte_url_extra
 * (opcional), fonte_descricao.
 *
 * Dados VERBATIM da tabela do usuário (evidência; NÃO é asset do app).
 *
 * Idempotente: cria a coleção somente se não existir; o seed só grava quando
 * a coleção está vazia (no-op em banco já migrado; em banco vazio vira seed).
 */
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('prazos_simples_reforma')
    } catch (_) {}

    if (!col) {
      const REGRA_GERENCIAR =
        "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"
      col = new Collection({
        name: 'prazos_simples_reforma',
        type: 'base',
        // Catálogo de leitura: consulta exige sessão (padrão do projeto —
        // listagem sem token devolve 200 vazio); escrita só master/analista.
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: REGRA_GERENCIAR,
        updateRule: REGRA_GERENCIAR,
        deleteRule: REGRA_GERENCIAR,
        fields: [
          { name: 'ordem', type: 'number', required: true, onlyInt: true },
          { name: 'titulo', type: 'text', required: true },
          {
            name: 'tipo',
            type: 'select',
            required: true,
            values: ['janela', 'evento'],
            maxSelect: 1,
          },
          // Opcionais: evento pode ter só quando_fim (ou nenhum, caso 8)
          { name: 'quando_inicio', type: 'date', required: false },
          { name: 'quando_fim', type: 'date', required: false },
          { name: 'quando_texto', type: 'text', required: true },
          { name: 'o_que_vale', type: 'text', required: true },
          { name: 'base_legal', type: 'text', required: true },
          {
            name: 'marca',
            type: 'select',
            required: true,
            values: ['confirmado', 'validar', 'secundario'],
            maxSelect: 1,
          },
          { name: 'fonte_url', type: 'url', required: true },
          { name: 'fonte_url_extra', type: 'url', required: false },
          { name: 'fonte_descricao', type: 'text', required: true },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_prazos_simples_reforma_ordem ON prazos_simples_reforma (ordem)',
        ],
      })
      app.save(col)
      col = app.findCollectionByNameOrId('prazos_simples_reforma')
    }

    // ---------------------------------------------------------------- seed (14 linhas)
    if (app.countRecords('prazos_simples_reforma') > 0) return

    const prazos = [
      {
        ordem: 1,
        titulo: 'Opção pelo regime regular de CBS e IBS — semestre incluído em janeiro',
        tipo: 'janela',
        quando_inicio: '2026-09-01 00:00:00.000Z',
        quando_fim: '2026-09-30 00:00:00.000Z',
        quando_texto: '01/09 a 30/09 de cada ano (2026: encerrado)',
        o_que_vale:
          'Efeitos a partir de 1º de janeiro do ano seguinte. A opção é irretratável, salvo cancelamento nas datas abaixo.',
        base_legal: 'Res. CGSN 140, art. 40-D, I (redação da Res. CGSN 196/2026)',
        marca: 'confirmado',
        fonte_url:
          'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/agosto/cgsn-atualiza-regras-do-simples-nacional-para-adequacao-a-reforma-tributaria-do-consumo',
        fonte_url_extra: 'https://www.normaslegais.com.br/legislacao/Resolucao-cgsn-190-2026.htm',
        fonte_descricao: 'Receita Federal + normaslegais',
      },
      {
        ordem: 2,
        titulo: 'Cancelamento da opção feita em setembro',
        tipo: 'janela',
        quando_inicio: '2026-11-01 00:00:00.000Z',
        quando_fim: '2026-11-30 00:00:00.000Z',
        quando_texto: '01/11 a 30/11 do ano da opção (2026: encerrado)',
        o_que_vale: 'Cancelamento irretratável da opção ou renúncia pedida em setembro.',
        base_legal: 'Res. CGSN 140, art. 40-D, § 2º, I (redação da Res. CGSN 196/2026)',
        marca: 'confirmado',
        fonte_url:
          'https://www.in.gov.br/web/dou/-/resolucao-cgsn-n-196-de-16-de-novembro-de-2026-745832719',
        fonte_url_extra:
          'https://www.contadores.cnt.br/legislacao/resolucoes/cgsn-n-196-de-16-11-2026.html',
        fonte_descricao: 'DOU + Contadores CNT',
      },
      {
        ordem: 3,
        titulo: 'Divergência sobre o prazo de desistência de 2026',
        tipo: 'evento',
        quando_inicio: '',
        quando_fim: '2026-12-20 00:00:00.000Z',
        quando_texto: 'Secom cita 20/12/2026; Res. 196 fixa 01 a 30/11',
        o_que_vale:
          'A Secom noticiou prorrogação até 20/12/2026. Não achei o ato da prorrogação. Quem precisa desse prazo deve confirmar no Portal do Simples Nacional.',
        base_legal: 'Notícia da Secom, 28/11/2026',
        marca: 'validar',
        fonte_url:
          'https://www.gov.br/secom/pt-br/acompanhe-a-secom/noticias/2026/11/reforma-tributaria-entenda-as-regras-que-passam-a-valer-a-partir-de-2027-3',
        fonte_url_extra: '',
        fonte_descricao: 'Secom',
      },
      {
        ordem: 4,
        titulo: 'Janela de março de 2027 — opção pelo regime regular',
        tipo: 'janela',
        quando_inicio: '2027-03-01 00:00:00.000Z',
        quando_fim: '2027-03-31 00:00:00.000Z',
        quando_texto: '01/03/2027 a 31/03/2027',
        o_que_vale:
          'Efeitos de 01/07/2027 a 31/12/2027. Sem renúncia nos períodos seguintes, a opção se mantém.',
        base_legal: 'Res. CGSN 140, art. 40-D, II e § 1º',
        marca: 'confirmado',
        fonte_url:
          'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/agosto/cgsn-atualiza-regras-do-simples-nacional-para-adequacao-a-reforma-tributaria-do-consumo',
        fonte_url_extra: '',
        fonte_descricao: 'Receita Federal',
      },
      {
        ordem: 5,
        titulo: 'Cancelamento da opção feita em março de 2027',
        tipo: 'janela',
        quando_inicio: '2027-05-01 00:00:00.000Z',
        quando_fim: '2027-05-31 00:00:00.000Z',
        quando_texto: '01/05/2027 a 31/05/2027',
        o_que_vale:
          'Cancelamento irretratável. A Receita informou que o CGSN poderia alterar esse prazo por causa da data de publicação da alíquota de referência da CBS: acompanhar.',
        base_legal: 'Res. CGSN 140, art. 40-D, § 2º, II (Res. 196 diz "até 31 de maio")',
        marca: 'confirmado',
        fonte_url: 'https://www.normaslegais.com.br/legislacao/Resolucao-cgsn-190-2026.htm',
        fonte_url_extra:
          'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/agosto/cgsn-atualiza-regras-do-simples-nacional-para-adequacao-a-reforma-tributaria-do-consumo',
        fonte_descricao: 'normaslegais + Receita',
      },
      {
        ordem: 6,
        titulo: 'Janela de setembro de 2027 — opção para 2028',
        tipo: 'janela',
        quando_inicio: '2027-09-01 00:00:00.000Z',
        quando_fim: '2027-09-30 00:00:00.000Z',
        quando_texto: '01/09/2027 a 30/09/2027',
        o_que_vale:
          'Efeitos a partir de 01/01/2028. É a regra permanente do art. 40-D, I, aplicada ao ano de 2027.',
        base_legal: 'Res. CGSN 140, art. 40-D, I',
        marca: 'confirmado',
        fonte_url: 'https://www.normaslegais.com.br/legislacao/Resolucao-cgsn-190-2026.htm',
        fonte_url_extra: '',
        fonte_descricao: 'normaslegais',
      },
      {
        ordem: 7,
        titulo: 'Cancelamento da opção feita em setembro de 2027',
        tipo: 'janela',
        quando_inicio: '2027-11-01 00:00:00.000Z',
        quando_fim: '2027-11-30 00:00:00.000Z',
        quando_texto: '01/11/2027 a 30/11/2027',
        o_que_vale: 'Mesma regra do cancelamento de 2026, aplicada a 2027.',
        base_legal: 'Res. CGSN 140, art. 40-D, § 2º, I',
        marca: 'confirmado',
        fonte_url:
          'https://www.in.gov.br/web/dou/-/resolucao-cgsn-n-196-de-16-de-novembro-de-2026-745832719',
        fonte_url_extra: '',
        fonte_descricao: 'DOU',
      },
      {
        ordem: 8,
        titulo: 'Empresa em início de atividade',
        tipo: 'evento',
        quando_inicio: '',
        quando_fim: '',
        quando_texto: 'Junto com a opção pelo Simples',
        o_que_vale:
          'A opção pelo regime regular é feita junto com a opção pelo Simples e vale desde a inscrição no CNPJ (regras próprias para inscrições em abr–jun e out–dez).',
        base_legal: 'Res. CGSN 140, art. 40-D, §§ 3º e 4º',
        marca: 'confirmado',
        fonte_url: 'https://www.normaslegais.com.br/legislacao/Resolucao-cgsn-190-2026.htm',
        fonte_url_extra: '',
        fonte_descricao: 'normaslegais',
      },
      {
        ordem: 9,
        titulo: 'Opção pelo Simples Nacional para 2028',
        tipo: 'janela',
        quando_inicio: '2027-09-01 00:00:00.000Z',
        quando_fim: '2027-09-30 00:00:00.000Z',
        quando_texto: '01/09/2027 a 30/09/2027',
        o_que_vale: 'Efeitos em 1º de janeiro de 2028. Cancelamento de 01/11 a 30/11/2027.',
        base_legal: 'Res. CGSN 140, art. 6º, §§ 1º e 1º-B',
        marca: 'confirmado',
        fonte_url: 'https://www.normaslegais.com.br/legislacao/Resolucao-cgsn-190-2026.htm',
        fonte_url_extra:
          'https://www.in.gov.br/web/dou/-/resolucao-cgsn-n-196-de-16-de-novembro-de-2026-745832719',
        fonte_descricao: 'normaslegais + DOU',
      },
      {
        ordem: 10,
        titulo: 'CBS e IBS passam a valer; PIS e Cofins deixam de existir',
        tipo: 'evento',
        quando_inicio: '',
        quando_fim: '2027-01-01 00:00:00.000Z',
        quando_texto: '01/01/2027',
        o_que_vale:
          'Em 2027 a CBS tem alíquota de referência de 10,5% (10,4% efetiva) e o IBS 0,1%. As mudanças da Res. 196 produzem efeitos, em regra, a partir dessa data.',
        base_legal: 'Res. CGSN 190/2026, art. 9º; Secom',
        marca: 'confirmado',
        fonte_url:
          'https://www.gov.br/secom/pt-br/acompanhe-a-secom/noticias/2026/11/reforma-tributaria-entenda-as-regras-que-passam-a-valer-a-partir-de-2027-3',
        fonte_url_extra: '',
        fonte_descricao: 'Secom',
      },
      {
        ordem: 11,
        titulo: 'Confirmar receita e folha dos períodos anteriores (novos optantes de 2027)',
        tipo: 'evento',
        quando_inicio: '',
        quando_fim: '2026-12-20 00:00:00.000Z',
        quando_texto:
          'Competências dez/2025 a nov/2026: até 20/12/2026. Dezembro/2026: até 20/01/2027',
        o_que_vale:
          'Para quem passou a ser optante em 01/01/2027 (ou saiu do Simei em 2026) informar receita e folha para formar RBT12 e FS12. Sem manifestação, valem os dados pré-preenchidos.',
        base_legal: 'Res. CGSN 140, arts. 144-D e 144-E (Res. 190/2026)',
        marca: 'confirmado',
        fonte_url: 'https://www.normaslegais.com.br/legislacao/Resolucao-cgsn-190-2026.htm',
        fonte_url_extra: '',
        fonte_descricao: 'normaslegais',
      },
      {
        ordem: 12,
        titulo: 'Defis do ano de 2026',
        tipo: 'evento',
        quando_inicio: '',
        quando_fim: '2027-03-31 00:00:00.000Z',
        quando_texto: 'Até 31/03/2027',
        o_que_vale: 'ME e EPP optantes em 2026 entregam o Defis dos fatos de 2026 pelo PGDAS-D.',
        base_legal: 'Res. CGSN 140, art. 144-F (Res. 196/2026)',
        marca: 'confirmado',
        fonte_url:
          'https://www.in.gov.br/web/dou/-/resolucao-cgsn-n-196-de-16-de-novembro-de-2026-745832719',
        fonte_url_extra: '',
        fonte_descricao: 'DOU',
      },
      {
        ordem: 13,
        titulo: 'Regime de caixa em 2026',
        tipo: 'evento',
        quando_inicio: '',
        quando_fim: '2026-12-31 00:00:00.000Z',
        quando_texto: 'Mês de dezembro de 2026',
        o_que_vale:
          'Valores não recebidos em 31/12/2026 de operações já realizadas entram na base de cálculo de dezembro/2026.',
        base_legal: 'Res. CGSN 140, art. 144-C (Res. 196/2026)',
        marca: 'confirmado',
        fonte_url:
          'https://www.in.gov.br/web/dou/-/resolucao-cgsn-n-196-de-16-de-novembro-de-2026-745832719',
        fonte_url_extra: '',
        fonte_descricao: 'DOU',
      },
      {
        ordem: 14,
        titulo: 'NFS-e nacional obrigatória para ME e EPP do Simples',
        tipo: 'evento',
        quando_inicio: '',
        quando_fim: '2026-11-01 00:00:00.000Z',
        quando_texto: 'A partir de 01/11/2026',
        o_que_vale:
          'Só li o resumo da busca da notícia da Receita: conferir a página antes de usar.',
        base_legal: 'Notícia da Receita (agosto/2026)',
        marca: 'secundario',
        fonte_url:
          'https://www.gov.br/receitafederal/pt-br/assuntos/noticias/2026/agosto/simples-nacional-nf-s-e-nacional-sera-obrigatoria-para-me-e-epp-a-partir-de-1o-de-novembro-de-2026',
        fonte_url_extra: '',
        fonte_descricao: 'Receita Federal',
      },
    ]

    for (const p of prazos) {
      const rec = new Record(col)
      rec.set('ordem', p.ordem)
      rec.set('titulo', p.titulo)
      rec.set('tipo', p.tipo)
      if (p.quando_inicio) rec.set('quando_inicio', p.quando_inicio)
      if (p.quando_fim) rec.set('quando_fim', p.quando_fim)
      rec.set('quando_texto', p.quando_texto)
      rec.set('o_que_vale', p.o_que_vale)
      rec.set('base_legal', p.base_legal)
      rec.set('marca', p.marca)
      rec.set('fonte_url', p.fonte_url)
      if (p.fonte_url_extra) rec.set('fonte_url_extra', p.fonte_url_extra)
      rec.set('fonte_descricao', p.fonte_descricao)
      app.save(rec)
    }
    console.log('[0117] prazos_simples_reforma criada e semeada com ' + prazos.length + ' prazos')
  },
  (app) => {
    const col = app.findCollectionByNameOrId('prazos_simples_reforma')
    app.delete(col)
  },
)
