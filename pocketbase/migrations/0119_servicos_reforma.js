/**
 * Serviços na Reforma Tributária — 0119 (Fatia 1): 4 coleções de referência
 * + seeds. Fonte: aba do usuário "Serviços na Reforma Tributária 2027"
 * (tabela ITC IT 2025.002 v1.71 / LC 116 × NBS × cClassTrib / Reduções LC 214 /
 * alíquotas 2026–2033). Onde a origem é parcial, grava-se o visível e o resto
 * entra por carga no painel (mesmo padrão da 0116/0117: catálogo editável sem
 * nova versão do app).
 *
 * Coleções:
 *  - cclass_trib_nfse          ~90 códigos da tabela oficial (seed: os códigos
 *                              confirmados; restante via painel)
 *  - itens_lc116_nbs           matriz item LC 116 × subitem NBS × cClassTrib
 *  - reducoes_servicos_lc214   as 25+ reduções da LC 214 aplicáveis a serviços
 *  - parametros_servicos_reforma  alíquotas 2026–2033 (CBS/IBS/ICMS-ISS)
 *
 * GOTCHA DO PROJETO: campo JSON required rejeita {} e [] — aqui os campos json
 * não são required e os seeds usam texto/listas simples.
 *
 * Idempotente: cria cada coleção somente se não existir; seed só grava quando
 * a coleção está vazia (no-op em banco já migrado).
 */
migrate(
  (app) => {
    const REGRA_GERENCIAR =
      "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"
    const REGRA_LER = "@request.auth.id != ''"
    const CAMPOS_AUDITORIA = [
      { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
      { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
    ]

    function garantirColecao(nome, definicao) {
      let col = null
      try {
        col = app.findCollectionByNameOrId(nome)
      } catch (_) {}
      if (!col) {
        col = new Collection({ name: nome, type: 'base', ...definicao })
        app.save(col)
        col = app.findCollectionByNameOrId(nome)
      }
      return col
    }

    // ---------------------------------------------------------- 1. cclass_trib_nfse
    const colCclass = garantirColecao('cclass_trib_nfse', {
      listRule: REGRA_LER,
      viewRule: REGRA_LER,
      createRule: REGRA_GERENCIAR,
      updateRule: REGRA_GERENCIAR,
      deleteRule: REGRA_GERENCIAR,
      fields: [
        { name: 'cst_pai', type: 'text', required: true },
        { name: 'cst_descricao', type: 'text', required: true },
        { name: 'codigo', type: 'text', required: true },
        { name: 'nome_resumido', type: 'text', required: true },
        { name: 'descricao_completa', type: 'text', required: true },
        // Reduções SEPARADAS em % (valores divergem por código — ex. 200025: 60/100).
        // NÃO required: 0 é valor legítimo (regra geral 000001) e o PocketBase
        // rejeita 0 em number required ("cannot be blank").
        { name: 'reducao_ibs', type: 'number', required: false },
        { name: 'reducao_cbs', type: 'number', required: false },
        { name: 'base_legal', type: 'text', required: true },
        { name: 'doc_nfe', type: 'bool', required: false },
        { name: 'doc_nfce', type: 'bool', required: false },
        { name: 'doc_nfse', type: 'bool', required: false },
        { name: 'doc_cte', type: 'bool', required: false },
        // Códigos suspensos têm data de término
        { name: 'vigente_ate', type: 'text', required: false },
        { name: 'link_norma', type: 'url', required: true },
        {
          name: 'marca',
          type: 'select',
          required: true,
          values: ['CONFIRMADO', 'VALIDAR', 'SECUNDÁRIO'],
          maxSelect: 1,
        },
        ...CAMPOS_AUDITORIA,
      ],
      indexes: ['CREATE UNIQUE INDEX idx_cclass_trib_nfse_codigo ON cclass_trib_nfse (codigo)'],
    })

    if (app.countRecords('cclass_trib_nfse') === 0) {
      const LC214 = 'https://planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm'
      const cclass = [
        {
          cst_pai: '000',
          cst_descricao: 'Alíquota padrão (sem redução)',
          codigo: '000001',
          nome_resumido: 'Regra geral',
          descricao_completa:
            'Classificação tributária padrão de IBS e CBS: operações sem redução, isenção ou suspensão específica. Regra geral do Leia-me: eleger 000001 sempre que possível.',
          reducao_ibs: 0,
          reducao_cbs: 0,
          base_legal: 'LC 214/2025, arts. 122 e 127 (alíquotas de referência e reduções)',
          doc_nfe: true,
          doc_nfce: true,
          doc_nfse: true,
          doc_cte: true,
          link_norma: LC214 + '#art122',
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota zero',
          codigo: '200001',
          nome_resumido: 'Transporte até ZPE e bens exportados',
          descricao_completa:
            'Serviços de transporte de bens até as zonas de processamento de exportação e bens exportados a partir das zonas de processamento de exportação.',
          reducao_ibs: 100,
          reducao_cbs: 100,
          base_legal: 'LC 214/2025, art. 103',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: true,
          link_norma: LC214 + '#art103',
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota zero',
          codigo: '200002',
          nome_resumido: 'Produtor rural não contribuinte ou TAC',
          descricao_completa:
            'Fornecimento ou importação para produtor rural não contribuinte ou TAC (Transportadora Autônoma de Cargas).',
          reducao_ibs: 100,
          reducao_cbs: 100,
          base_legal: 'LC 214/2025, art. 110',
          doc_nfe: true,
          doc_nfce: true,
          doc_nfse: false,
          doc_cte: false,
          link_norma: LC214 + '#art110',
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota zero',
          codigo: '200003',
          nome_resumido: 'Vendas de alimentos (Anexo I)',
          descricao_completa:
            'Vendas de produtos destinados à alimentação humana previstos no Anexo I da LC 214/2025.',
          reducao_ibs: 100,
          reducao_cbs: 100,
          base_legal: 'LC 214/2025, art. 125',
          doc_nfe: true,
          doc_nfce: true,
          doc_nfse: false,
          doc_cte: false,
          link_norma: LC214 + '#art125',
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota reduzida — IBS 60% / CBS 100%',
          codigo: '200025',
          nome_resumido: 'Pronun',
          descricao_completa:
            'Operações vinculadas ao Programa Nacional de Urbanização (Pronun). Redução DIVERGENTE: 60% no IBS e 100% na CBS (fonte: aba da planilha do usuário — tabela ITC IT 2025.002 v1.71).',
          reducao_ibs: 60,
          reducao_cbs: 100,
          base_legal:
            'LC 214/2025 (redução específica; conferir artigo na tabela ITC IT 2025.002 v1.71)',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: false,
          link_norma: LC214,
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota reduzida em 80%',
          codigo: '200026',
          nome_resumido: 'Revitalização urbana (zonas reabilitadas)',
          descricao_completa:
            'Locação de imóveis localizados nas zonas reabilitadas (revitalização de áreas urbanas históricas).',
          reducao_ibs: 80,
          reducao_cbs: 80,
          base_legal: 'LC 214/2025, art. 158, parágrafo único',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: false,
          link_norma: LC214 + '#art158',
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota reduzida em 70%',
          codigo: '200027',
          nome_resumido: 'Locação e cessão de bens imóveis',
          descricao_completa:
            'Operações de locação, cessão onerosa e arrendamento de bens imóveis.',
          reducao_ibs: 70,
          reducao_cbs: 70,
          base_legal: 'LC 214/2025, art. 261, parágrafo único',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: false,
          link_norma: LC214 + '#art261',
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota reduzida em 60%',
          codigo: '200028',
          nome_resumido: 'Educação (Anexo II)',
          descricao_completa:
            'Fornecimento dos serviços de educação previstos no Anexo II da LC 214/2025.',
          reducao_ibs: 60,
          reducao_cbs: 60,
          base_legal: 'LC 214/2025, art. 129',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: false,
          link_norma: LC214 + '#art129',
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota reduzida em 40%',
          codigo: '200048',
          nome_resumido: 'Hotelaria, parques de diversão e temáticos',
          descricao_completa:
            'Hotelaria, parques de diversão e parques temáticos, observado o art. 281 da LC 214/2025.',
          reducao_ibs: 40,
          reducao_cbs: 40,
          base_legal: 'LC 214/2025, art. 281',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: false,
          link_norma: LC214 + '#art281',
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota reduzida em 40%',
          codigo: '200051',
          nome_resumido: 'Turismo (agências e meios de hospedagem)',
          descricao_completa:
            'Serviços de turismo com redução de 40% (fonte: aba da planilha do usuário — conferir código irmão 200052 e o desdobramento na tabela ITC IT 2025.002 v1.71).',
          reducao_ibs: 40,
          reducao_cbs: 40,
          base_legal: 'LC 214/2025 (turismo; conferir artigo na tabela ITC IT 2025.002 v1.71)',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: false,
          link_norma: LC214,
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota reduzida em 40%',
          codigo: '200052',
          nome_resumido: 'Turismo (eventos e equipamentos)',
          descricao_completa:
            'Segundo código do bloco de turismo com redução de 40% (fonte: aba da planilha do usuário).',
          reducao_ibs: 40,
          reducao_cbs: 40,
          base_legal: 'LC 214/2025 (turismo; conferir artigo na tabela ITC IT 2025.002 v1.71)',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: false,
          link_norma: LC214,
          marca: 'CONFIRMADO',
        },
        {
          cst_pai: '200',
          cst_descricao: 'Alíquota reduzida em 30%',
          codigo: '200056',
          nome_resumido: 'Autônomo',
          descricao_completa:
            'Serviços prestados por profissional autônomo com redução de 30% (fonte: aba da planilha do usuário).',
          reducao_ibs: 30,
          reducao_cbs: 30,
          base_legal: 'LC 214/2025 (conferir artigo na tabela ITC IT 2025.002 v1.71)',
          doc_nfe: false,
          doc_nfce: false,
          doc_nfse: true,
          doc_cte: false,
          link_norma: LC214,
          marca: 'CONFIRMADO',
        },
      ]
      for (const c of cclass) {
        const rec = new Record(colCclass)
        rec.set('cst_pai', c.cst_pai)
        rec.set('cst_descricao', c.cst_descricao)
        rec.set('codigo', c.codigo)
        rec.set('nome_resumido', c.nome_resumido)
        rec.set('descricao_completa', c.descricao_completa)
        rec.set('reducao_ibs', c.reducao_ibs)
        rec.set('reducao_cbs', c.reducao_cbs)
        rec.set('base_legal', c.base_legal)
        rec.set('doc_nfe', c.doc_nfe)
        rec.set('doc_nfce', c.doc_nfce)
        rec.set('doc_nfse', c.doc_nfse)
        rec.set('doc_cte', c.doc_cte)
        rec.set('link_norma', c.link_norma)
        rec.set('marca', c.marca)
        app.save(rec)
      }
      console.log('[0119] cclass_trib_nfse semeada com ' + cclass.length + ' códigos')
    }

    // ---------------------------------------------------------- 2. itens_lc116_nbs
    const colItens = garantirColecao('itens_lc116_nbs', {
      listRule: REGRA_LER,
      viewRule: REGRA_LER,
      createRule: REGRA_GERENCIAR,
      updateRule: REGRA_GERENCIAR,
      deleteRule: REGRA_GERENCIAR,
      fields: [
        { name: 'item_lc116', type: 'text', required: true },
        { name: 'subitem_nbs', type: 'text', required: true },
        { name: 'descricao', type: 'text', required: true },
        { name: 'cclass_trib', type: 'text', required: true },
        { name: 'tratamento', type: 'text', required: true },
        // NÃO required: 0 é valor legítimo (regra geral) — PocketBase rejeita 0 em number required
        { name: 'reducao_ibs', type: 'number', required: false },
        { name: 'reducao_cbs', type: 'number', required: false },
        { name: 'ibs_efetivo_2026', type: 'number', required: false },
        { name: 'cbs_efetivo_2027', type: 'number', required: false },
        {
          name: 'seguranca',
          type: 'select',
          required: true,
          values: ['lista_oficial', 'conferir_condicao', 'validar_contador', 'regra_geral'],
          maxSelect: 1,
        },
        { name: 'condicao', type: 'text', required: true },
        { name: 'outros_cclass_possiveis', type: 'text', required: false },
        { name: 'local_incidencia_ibs', type: 'text', required: true },
        { name: 'varia_por_nbs', type: 'bool', required: false },
        { name: 'base_legal', type: 'text', required: true },
        // CNAE + item, para busca no painel
        { name: 'chaves_busca', type: 'text', required: false },
        ...CAMPOS_AUDITORIA,
      ],
      indexes: [
        'CREATE INDEX idx_itens_lc116_nbs_item ON itens_lc116_nbs (item_lc116)',
        'CREATE INDEX idx_itens_lc116_nbs_subitem ON itens_lc116_nbs (subitem_nbs)',
      ],
    })

    if (app.countRecords('itens_lc116_nbs') === 0) {
      const itens = [
        {
          item_lc116: '1.03',
          subitem_nbs: '010303110000',
          descricao:
            'Serviços de hospedagem em quartos ou unidades de hospedagem para visitantes, com serviços diários de faxina',
          cclass_trib: '200048',
          tratamento: 'Redução de 40% (hotelaria)',
          reducao_ibs: 40,
          reducao_cbs: 40,
          ibs_efetivo_2026: 0.06,
          cbs_efetivo_2027: 6.24,
          seguranca: 'lista_oficial',
          condicao:
            'Correlação oficial LC 116 × NBS (Anexo VIII da LC 214/2025): hospedagem com serviços diários de faxina no bloco do item 1.03 da LC 116.',
          outros_cclass_possiveis: '000001',
          local_incidencia_ibs:
            '100302 — estabelecimento do prestador (hospedagem: local da prestação no estabelecimento do fornecedor)',
          varia_por_nbs: false,
          base_legal: 'LC 214/2025, art. 281; correlação Anexo VIII',
          chaves_busca: '5510-1/01; 1.03; hospedagem; hotel; 200048',
        },
        {
          item_lc116: '1.08',
          subitem_nbs: '010801110000',
          descricao: 'Locação, cessão onerosa e arrendamento de bens imóveis',
          cclass_trib: '200027',
          tratamento: 'Redução de 70% (locação de imóveis)',
          reducao_ibs: 70,
          reducao_cbs: 70,
          ibs_efetivo_2026: 0.03,
          cbs_efetivo_2027: 3.12,
          seguranca: 'lista_oficial',
          condicao:
            'Locação de imóvel por pessoa jurídica: redução de 70% (LC 214/2025, art. 261, parágrafo único). Para imóveis em zonas reabilitadas usar 200026 (80%).',
          outros_cclass_possiveis: '200026, 000001',
          local_incidencia_ibs: '020201 — local do imóvel (locação: onde o imóvel estiver situado)',
          varia_por_nbs: false,
          base_legal: 'LC 214/2025, art. 261, parágrafo único; correlação Anexo VIII',
          chaves_busca: '6810-1/00; 1.08; locacao; imovel; 200027',
        },
        {
          item_lc116: '1.15',
          subitem_nbs: '015111523000',
          descricao:
            'Subitem 015111523000 da NBS (divisão 1.15 da NBS) — ficha a completar pela carga verbatim da planilha do usuário no painel',
          cclass_trib: '000001',
          tratamento: 'Regra geral (sem redução) — provisório',
          reducao_ibs: 0,
          reducao_cbs: 0,
          seguranca: 'validar_contador',
          condicao:
            'Leia-me: regra de desempate usa 000001 (regra geral) quando possível; senão o primeiro código do Anexo VIII para o NBS. Este subitem não estava completo no print — confirmar o cClassTrib eleito na tabela completa.',
          outros_cclass_possiveis: '',
          local_incidencia_ibs:
            '100301 — domicílio do adquirente (regra geral de incidência do IBS)',
          varia_por_nbs: false,
          base_legal: 'LC 214/2025, art. 11 (local de realização da operação)',
          chaves_busca: '015111523000; 1.15; 000001',
        },
        {
          item_lc116: '1.60',
          subitem_nbs: '016001010000',
          descricao:
            'Item 1.60 da LC 116 (serviços de assessoria/consultoria — bloco com variação por subitem da NBS)',
          cclass_trib: '000001',
          tratamento: 'Regra geral (sem redução)',
          reducao_ibs: 0,
          reducao_cbs: 0,
          seguranca: 'regra_geral',
          condicao:
            'Leia-me: regra de desempate usa 000001 (regra geral) quando possível; este item VARIA POR NBS — o código eleito pode mudar conforme o subitem.',
          outros_cclass_possiveis: '',
          local_incidencia_ibs:
            '100301 — domicílio do adquirente (regra geral de incidência do IBS)',
          varia_por_nbs: true,
          base_legal: 'LC 214/2025, art. 11 (local de realização da operação)',
          chaves_busca: '1.60; consultoria; assessoria; 000001',
        },
      ]
      for (const i of itens) {
        const rec = new Record(colItens)
        rec.set('item_lc116', i.item_lc116)
        rec.set('subitem_nbs', i.subitem_nbs)
        rec.set('descricao', i.descricao)
        rec.set('cclass_trib', i.cclass_trib)
        rec.set('tratamento', i.tratamento)
        rec.set('reducao_ibs', i.reducao_ibs)
        rec.set('reducao_cbs', i.reducao_cbs)
        if (i.ibs_efetivo_2026 != null) rec.set('ibs_efetivo_2026', i.ibs_efetivo_2026)
        if (i.cbs_efetivo_2027 != null) rec.set('cbs_efetivo_2027', i.cbs_efetivo_2027)
        rec.set('seguranca', i.seguranca)
        rec.set('condicao', i.condicao)
        rec.set('outros_cclass_possiveis', i.outros_cclass_possiveis)
        rec.set('local_incidencia_ibs', i.local_incidencia_ibs)
        rec.set('varia_por_nbs', i.varia_por_nbs)
        rec.set('base_legal', i.base_legal)
        rec.set('chaves_busca', i.chaves_busca)
        app.save(rec)
      }
      console.log('[0119] itens_lc116_nbs semeada com ' + itens.length + ' itens')
    }

    // ------------------------------------------------ 3. reducoes_servicos_lc214
    const colRed = garantirColecao('reducoes_servicos_lc214', {
      listRule: REGRA_LER,
      viewRule: REGRA_LER,
      createRule: REGRA_GERENCIAR,
      updateRule: REGRA_GERENCIAR,
      deleteRule: REGRA_GERENCIAR,
      fields: [
        // 30 / 60 / 70 / 80 / 100 / 0 (isento). NÃO required: 0 é válido (isento)
        { name: 'reducao', type: 'number', required: false },
        { name: 'descricao_servico', type: 'text', required: true },
        { name: 'cclass_trib_vinculados', type: 'text', required: true },
        { name: 'condicao', type: 'text', required: true },
        { name: 'artigo', type: 'text', required: true },
        {
          name: 'seguranca',
          type: 'select',
          required: true,
          values: ['lista_oficial', 'conferir_condicao', 'validar_contador', 'regra_geral'],
          maxSelect: 1,
        },
        { name: 'qtd_servicos_tabela', type: 'number', required: false },
        {
          name: 'marca',
          type: 'select',
          required: true,
          values: ['CONFIRMADO', 'VALIDAR'],
          maxSelect: 1,
        },
        ...CAMPOS_AUDITORIA,
      ],
      indexes: [
        'CREATE INDEX idx_reducoes_servicos_lc214_artigo ON reducoes_servicos_lc214 (artigo)',
      ],
    })

    if (app.countRecords('reducoes_servicos_lc214') === 0) {
      const reducoes = [
        {
          reducao: 30,
          descricao_servico:
            'Profissões regulamentadas de nível superior com conselho de fiscalização (18 categorias)',
          cclass_trib_vinculados: '000001 (conferir cClassTrib do bloco no Anexo VIII)',
          condicao:
            'Art. 127: 18 profissões com conselho + § 2º sem sócios de habilitação diversa. Conferir a lista de profissões e a composição societária.',
          artigo: 'Art. 127',
          seguranca: 'conferir_condicao',
          qtd_servicos_tabela: 60,
          marca: 'CONFIRMADO',
        },
        {
          reducao: 80,
          descricao_servico: 'Revitalização de áreas urbanas (zonas reabilitadas)',
          cclass_trib_vinculados: '200026',
          condicao:
            'Imóvel localizado em zona reabilitada (art. 158, parágrafo único). 93 serviços da tabela caiam neste bloco.',
          artigo: 'Art. 158, parágrafo único',
          seguranca: 'lista_oficial',
          qtd_servicos_tabela: 93,
          marca: 'CONFIRMADO',
        },
        {
          reducao: 60,
          descricao_servico:
            'Serviços financeiros — A PLANILHA NÃO CALCULA: validar com o contador antes de precificar',
          cclass_trib_vinculados: 'a vincular (bloco financeiro)',
          condicao:
            'Bloco dos serviços financeiros (arts. 181 e 233 da LC 214/2025): 90 serviços. Caso marcado na planilha como não calculado — VALIDAR.',
          artigo: 'Arts. 181 e 233',
          seguranca: 'validar_contador',
          qtd_servicos_tabela: 90,
          marca: 'VALIDAR',
        },
        {
          reducao: 60,
          descricao_servico:
            'Planos de saúde — A PLANILHA NÃO CALCULA: validar com o contador antes de precificar',
          cclass_trib_vinculados: 'a vincular (bloco saúde/saneamento)',
          condicao:
            'Bloco dos planos de saúde (arts. 234 a 243 da LC 214/2025). Caso marcado na planilha como não calculado — VALIDAR.',
          artigo: 'Arts. 234 a 243',
          seguranca: 'validar_contador',
          qtd_servicos_tabela: 10,
          marca: 'VALIDAR',
        },
        {
          reducao: 0,
          descricao_servico:
            'Opção por tributação sobre a receita bruta (em vez de valor da operação) — A PLANILHA NÃO CALCULA',
          cclass_trib_vinculados: 'a vincular',
          condicao:
            'Serviço 487: opção por base de receita bruta. Caso marcado na planilha como não calculado — VALIDAR.',
          artigo: 'Art. 487',
          seguranca: 'validar_contador',
          qtd_servicos_tabela: 1,
          marca: 'VALIDAR',
        },
      ]
      for (const r of reducoes) {
        const rec = new Record(colRed)
        rec.set('reducao', r.reducao)
        rec.set('descricao_servico', r.descricao_servico)
        rec.set('cclass_trib_vinculados', r.cclass_trib_vinculados)
        rec.set('condicao', r.condicao)
        rec.set('artigo', r.artigo)
        rec.set('seguranca', r.seguranca)
        if (r.qtd_servicos_tabela != null) rec.set('qtd_servicos_tabela', r.qtd_servicos_tabela)
        rec.set('marca', r.marca)
        app.save(rec)
      }
      console.log('[0119] reducoes_servicos_lc214 semeada com ' + reducoes.length + ' reduções')
    }

    // ------------------------------------------- 4. parametros_servicos_reforma
    const colPar = garantirColecao('parametros_servicos_reforma', {
      listRule: REGRA_LER,
      viewRule: REGRA_LER,
      createRule: REGRA_GERENCIAR,
      updateRule: REGRA_GERENCIAR,
      deleteRule: REGRA_GERENCIAR,
      fields: [
        // NÃO required: 0 é válido (IBS 0,1 em 2026-2027; CBS a fixar em 2028+) — PocketBase rejeita 0 em number required
        { name: 'ano', type: 'number', required: true, onlyInt: true },
        { name: 'cbs', type: 'number', required: false },
        { name: 'ibs', type: 'number', required: false },
        // 100 → 0: fatia do ISS/ICMS que permanece na transição (0 em 2033 — não required)
        { name: 'icms_iss_pct', type: 'number', required: false },
        {
          name: 'marca',
          type: 'select',
          required: true,
          values: ['CONFIRMADO', 'VALIDAR'],
          maxSelect: 1,
        },
        { name: 'observacao', type: 'text', required: false },
        ...CAMPOS_AUDITORIA,
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_parametros_servicos_reforma_ano ON parametros_servicos_reforma (ano)',
      ],
    })

    if (app.countRecords('parametros_servicos_reforma') === 0) {
      const parametros = [
        {
          ano: 2026,
          cbs: 0.9,
          ibs: 0.1,
          icms_iss_pct: 100,
          marca: 'CONFIRMADO',
          observacao:
            'Fase de teste (Res. Senado 61/2026): CBS 0,9% + IBS 0,1%. ICMS/ISS permanecem 100%.',
        },
        {
          ano: 2027,
          cbs: 10.4,
          ibs: 0.1,
          icms_iss_pct: 100,
          marca: 'CONFIRMADO',
          observacao:
            'Res. Senado 61/2026: alíquota de referência 10,5% − 0,1 pt do art. 347 da LC 214/2025 = CBS 10,4%. IBS 0,1%. ICMS/ISS permanecem 100%.',
        },
        {
          ano: 2028,
          cbs: 0,
          ibs: 0.1,
          icms_iss_pct: 100,
          marca: 'VALIDAR',
          observacao: 'CBS de 2028 ainda não fixada pelo Senado. IBS mantém 0,1%.',
        },
        {
          ano: 2029,
          cbs: 0,
          ibs: 10,
          icms_iss_pct: 90,
          marca: 'VALIDAR',
          observacao:
            'Transição do IBS: 10% da alíquota cheia (a cheia será fixada pelo Senado). ICMS/ISS retêm 90%.',
        },
        {
          ano: 2030,
          cbs: 0,
          ibs: 20,
          icms_iss_pct: 80,
          marca: 'VALIDAR',
          observacao: 'Transição do IBS: 20% da alíquota cheia. ICMS/ISS retêm 80%.',
        },
        {
          ano: 2031,
          cbs: 0,
          ibs: 30,
          icms_iss_pct: 70,
          marca: 'VALIDAR',
          observacao: 'Transição do IBS: 30% da alíquota cheia. ICMS/ISS retêm 70%.',
        },
        {
          ano: 2032,
          cbs: 0,
          ibs: 40,
          icms_iss_pct: 60,
          marca: 'VALIDAR',
          observacao: 'Transição do IBS: 40% da alíquota cheia. ICMS/ISS retêm 60%.',
        },
        {
          ano: 2033,
          cbs: 0,
          ibs: 100,
          icms_iss_pct: 0,
          marca: 'VALIDAR',
          observacao:
            'Alíquotas cheias a fixar pelo Senado; ICMS/ISS extintos (0%). VALIDAR quando publicada a lei.',
        },
      ]
      for (const p of parametros) {
        const rec = new Record(colPar)
        rec.set('ano', p.ano)
        rec.set('cbs', p.cbs)
        rec.set('ibs', p.ibs)
        rec.set('icms_iss_pct', p.icms_iss_pct)
        rec.set('marca', p.marca)
        rec.set('observacao', p.observacao)
        app.save(rec)
      }
      console.log('[0119] parametros_servicos_reforma semeada com ' + parametros.length + ' anos')
    }
  },
  (app) => {
    const nomes = [
      'cclass_trib_nfse',
      'itens_lc116_nbs',
      'reducoes_servicos_lc214',
      'parametros_servicos_reforma',
    ]
    for (const nome of nomes) {
      try {
        app.delete(app.findCollectionByNameOrId(nome))
      } catch (_) {}
    }
  },
)
