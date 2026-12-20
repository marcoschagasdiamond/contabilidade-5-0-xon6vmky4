/**
 * Simples na Reforma 2027 — 0116: coleções para as tabelas dos anexos (planilha
 * "Simples Nacional na Reforma Tributária 2027", vigência 2027–2028 conforme
 * Res. CGSN 196/2026 e art. 36 da LC 214/2025).
 *
 * Duas coleções:
 *  - simples_reforma_anexos: 1 registro por anexo (I–V + MEI) com rótulo,
 *    descrição, vigência e flags de teto de ISS/Fator R;
 *  - simples_reforma_faixas: 1 registro por faixa de RBT12 de cada anexo, com
 *    alíquota nominal, parcela a deduzir e partilha do DAS por tributo em %
 *    (CBS, IBS, IRPJ, CSLL, COFINS, PIS/Pasep, CPP) — tudo editável no painel
 *    sem nova versão do app (o CGSN pode publicar novos valores).
 *
 * Dados extraídos da planilha enviada pelo usuário (evidência; NÃO é asset):
 *  - CBS 15,33% e IBS 0,17% (soma 15,50%) em todas as faixas tributadas;
 *  - Anexos III e IV, 5ª faixa: ISS limitado a 5% (partilha: ISS 5,00 +
 *    CBS 15,33 + IBS 0,17 + IRPJ 6,84 + CSLL 5,88 + COFINS 12,74 +
 *    PIS/Pasep 2,76 + CPP 43,80 → 92,52%... não fecha 100 porque o excedente
 *    do ISS acima do teto deixa de compor o DAS — os percentuais de partilha
 *    representam a fatia EFETIVA de cada tributo dentro do DAS);
 *  - MEI: DAS fixo R$ 7,00 = CBS R$ 0,994 + IBS R$ 0,006.
 *
 * Idempotente: cria cada coleção somente se não existir; o seed das faixas só
 * grava quando a coleção está vazia (no-op em banco já migrado).
 */
migrate(
  (app) => {
    // ---------------------------------------------------------------- coleção anexos
    let colAnexos = null
    try {
      colAnexos = app.findCollectionByNameOrId('simples_reforma_anexos')
    } catch (_) {}

    if (!colAnexos) {
      colAnexos = new Collection({
        name: 'simples_reforma_anexos',
        type: 'base',
        // Catálogo de leitura: consulta exige sessão (padrão do projeto —
        // listagem sem token devolve 200 vazio); escrita só master/analista.
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule:
          "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')",
        updateRule:
          "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')",
        deleteRule:
          "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')",
        fields: [
          { name: 'anexo', type: 'text', required: true },
          { name: 'rotulo', type: 'text', required: true },
          { name: 'descricao', type: 'text', required: false },
          { name: 'atividade_exemplo', type: 'text', required: false },
          { name: 'vigencia', type: 'text', required: false },
          { name: 'fator_r', type: 'bool', required: false },
          { name: 'teto_iss_5_faixa', type: 'bool', required: false },
          { name: 'mei', type: 'bool', required: false },
          { name: 'das_fixo', type: 'number', required: false },
          { name: 'cbs_fixa', type: 'number', required: false },
          { name: 'ibs_fixa', type: 'number', required: false },
          { name: 'ordem', type: 'number', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_simples_reforma_anexos_anexo ON simples_reforma_anexos (anexo)',
        ],
      })
      app.save(colAnexos)
      colAnexos = app.findCollectionByNameOrId('simples_reforma_anexos')
    }

    // ---------------------------------------------------------------- coleção faixas
    let colFaixas = null
    try {
      colFaixas = app.findCollectionByNameOrId('simples_reforma_faixas')
    } catch (_) {}

    if (!colFaixas) {
      const REGRA_GERENCIAR =
        "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"
      colFaixas = new Collection({
        name: 'simples_reforma_faixas',
        type: 'base',
        listRule: "@request.auth.id != ''",
        viewRule: "@request.auth.id != ''",
        createRule: REGRA_GERENCIAR,
        updateRule: REGRA_GERENCIAR,
        deleteRule: REGRA_GERENCIAR,
        fields: [
          // anexo: texto (chave 'anexo' da coleção de anexos — sem relation,
          // mesmo padrão das fichas de normas que usam chave textual)
          { name: 'anexo', type: 'text', required: true },
          { name: 'faixa', type: 'number', required: false, onlyInt: true },
          // 0 é valor válido (1ª faixa: rbt12_inicial 0, dedução 0) — por isso
          // sem required (required em number rejeita 0 no PocketBase)
          { name: 'rbt12_inicial', type: 'number', required: false },
          { name: 'rbt12_final', type: 'number', required: true },
          { name: 'aliquota_nominal', type: 'number', required: true },
          { name: 'parcela_a_deduzir', type: 'number', required: false },
          { name: 'pct_cbs', type: 'number', required: false },
          { name: 'pct_ibs', type: 'number', required: false },
          { name: 'pct_iss', type: 'number', required: false },
          { name: 'pct_icms', type: 'number', required: false },
          { name: 'pct_ipi', type: 'number', required: false },
          { name: 'pct_irpj', type: 'number', required: false },
          { name: 'pct_csll', type: 'number', required: false },
          { name: 'pct_cofins', type: 'number', required: false },
          { name: 'pct_pis_pasep', type: 'number', required: false },
          { name: 'pct_cpp', type: 'number', required: false },
          { name: 'pct_iss_fixado', type: 'number', required: false },
          { name: 'obs', type: 'text', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_simples_reforma_faixas_anexo_faixa ON simples_reforma_faixas (anexo, faixa)',
          'CREATE INDEX idx_simples_reforma_faixas_anexo ON simples_reforma_faixas (anexo)',
        ],
      })
      app.save(colFaixas)
      colFaixas = app.findCollectionByNameOrId('simples_reforma_faixas')
    }

    // ---------------------------------------------------------------- seed
    if (app.countRecords('simples_reforma_anexos') > 0) return

    const anexos = [
      {
        anexo: 'I',
        rotulo: 'Anexo I — Comércio',
        descricao: 'Comércio varejista e atacadista (lojas, distribuidoras, e-commerce).',
        atividade_exemplo: 'Loja de roupas, mercado, depósito de revenda',
        vigencia: '2027–2028 (Res. CGSN 196/2026)',
        fator_r: false,
        teto_iss_5_faixa: false,
        mei: false,
        das_fixo: 0,
        cbs_fixa: 0,
        ibs_fixa: 0,
        ordem: 1,
      },
      {
        anexo: 'II',
        rotulo: 'Anexo II — Indústria',
        descricao: 'Indústria e atividades industriais (fabricação, transformação).',
        atividade_exemplo: 'Fábrica de móveis, confecção industrial',
        vigencia: '2027–2028 (Res. CGSN 196/2026)',
        fator_r: false,
        teto_iss_5_faixa: false,
        mei: false,
        das_fixo: 0,
        cbs_fixa: 0,
        ibs_fixa: 0,
        ordem: 2,
      },
      {
        anexo: 'III',
        rotulo: 'Anexo III — Serviços (Fator R ≥ 28%)',
        descricao:
          'Serviços em geral, saúde, educação, transporte, escritórios. Com Fator R ≥ 28%, a CPP (INSS patronal) entra no DAS e as faixas superiores podem ter o ISS limitado a 5%.',
        atividade_exemplo: 'Clínica, escola, transporte de cargas, TI',
        vigencia: '2027–2028 (Res. CGSN 196/2026)',
        fator_r: true,
        teto_iss_5_faixa: true,
        mei: false,
        das_fixo: 0,
        cbs_fixa: 0,
        ibs_fixa: 0,
        ordem: 3,
      },
      {
        anexo: 'IV',
        rotulo: 'Anexo IV — Serviços (CPP fora do DAS)',
        descricao:
          'Construção civil, obras, limpeza, vigilância e advocacia: a CPP (INSS patronal) é paga em guia separada (DCTFWeb) e o ISS das faixas superiores é limitado a 5%.',
        atividade_exemplo: 'Construtora, empresa de limpeza, vigilância, escritório de advocacia',
        vigencia: '2027–2028 (Res. CGSN 196/2026)',
        fator_r: false,
        teto_iss_5_faixa: true,
        mei: false,
        das_fixo: 0,
        cbs_fixa: 0,
        ibs_fixa: 0,
        ordem: 4,
      },
      {
        anexo: 'V',
        rotulo: 'Anexo V — Serviços (Fator R < 28%)',
        descricao:
          'Serviços intelectuais com Fator R < 28%: a folha é leve, a CPP sai do DAS e a alíquota nominal sobe.',
        atividade_exemplo: 'Consultoria, agência, engenharia consultiva',
        vigencia: '2027–2028 (Res. CGSN 196/2026)',
        fator_r: true,
        teto_iss_5_faixa: false,
        mei: false,
        das_fixo: 0,
        cbs_fixa: 0,
        ibs_fixa: 0,
        ordem: 5,
      },
      {
        anexo: 'MEI',
        rotulo: 'MEI — Microempreendedor Individual',
        descricao:
          'Na Reforma de 2027 o MEI continua optante do Simples com DAS fixo de R$ 7,00/mês (INSS R$ 6,00 mantido pela regra atual + parcela da Reforma: CBS R$ 0,994 + IBS R$ 0,006).',
        atividade_exemplo: 'Autônomo com CNPJ MEI',
        vigencia: '2027–2028 (Res. CGSN 196/2026)',
        fator_r: false,
        teto_iss_5_faixa: false,
        mei: true,
        das_fixo: 7.0,
        cbs_fixa: 0.994,
        ibs_fixa: 0.006,
        ordem: 6,
      },
    ]
    for (const a of anexos) {
      const rec = new Record(colAnexos)
      rec.set('anexo', a.anexo)
      rec.set('rotulo', a.rotulo)
      rec.set('descricao', a.descricao)
      rec.set('atividade_exemplo', a.atividade_exemplo)
      rec.set('vigencia', a.vigencia)
      rec.set('fator_r', a.fator_r)
      rec.set('teto_iss_5_faixa', a.teto_iss_5_faixa)
      rec.set('mei', a.mei)
      rec.set('das_fixo', a.das_fixo)
      rec.set('cbs_fixa', a.cbs_fixa)
      rec.set('ibs_fixa', a.ibs_fixa)
      rec.set('ordem', a.ordem)
      app.save(rec)
    }

    // Partilha padrão 2027–2028 da planilha (percentual de cada tributo dentro
    // do DAS, %. CBS 15,33 + IBS 0,17 = 15,50 em todas as faixas tributadas).
    const PARTILHA_PADRAO = {
      pct_cbs: 15.33,
      pct_ibs: 0.17,
      pct_icms: 0,
      pct_ipi: 0,
    }

    const faixasI = [
      // [faixa, rbt12_inicial, rbt12_final, aliqNom, dedução, irpj, csll, cofins, pis, cpp]
      [1, 0, 180000, 4.0, 0, 0.0, 0.0, 0.0, 0.0, 34.0],
      [2, 180000.01, 360000, 7.3, 4500, 0.0, 0.0, 0.0, 0.0, 34.0],
      [3, 360000.01, 720000, 9.5, 11700, 1.45, 1.15, 11.13, 2.29, 36.48],
      [4, 720000.01, 1800000, 10.7, 19950, 2.37, 1.87, 12.71, 2.62, 37.23],
      [5, 1800000.01, 3600000, 14.93, 58140, 3.12, 2.47, 13.67, 2.82, 38.17],
      [6, 3600000.01, 4800000, 19.0, 54000, 2.89, 2.29, 13.36, 2.75, 37.21],
    ]
    const faixasII = [
      [1, 0, 180000, 4.5, 0, 0.0, 0.0, 0.0, 0.0, 32.6],
      [2, 180000.01, 360000, 7.8, 4500, 0.0, 0.0, 0.0, 0.0, 32.6],
      [3, 360000.01, 720000, 10.0, 9900, 2.51, 1.98, 11.48, 2.36, 33.57],
      [4, 720000.01, 1800000, 11.2, 17400, 4.19, 3.31, 12.94, 2.66, 34.4],
      [5, 1800000.01, 3600000, 14.7, 35500, 5.51, 4.35, 14.02, 2.89, 35.13],
      [6, 3600000.01, 4800000, 19.0, 60000, 5.11, 4.03, 13.68, 2.82, 34.06],
    ]
    const faixasIII = [
      // 5ª faixa: ISS fixado em 5,00 (teto) — soma efetiva < 100
      [1, 0, 180000, 6.0, 0, 4.0, 3.5, 12.82, 2.78, 33.5],
      [2, 180000.01, 360000, 11.31, 9360, 4.27, 3.74, 13.68, 2.97, 32.03],
      [3, 360000.01, 720000, 13.5, 17640, 4.85, 4.24, 13.53, 2.93, 31.95],
      [4, 720000.01, 1800000, 16.0, 35640, 5.64, 4.93, 14.11, 3.06, 32.26],
      [5, 1800000.01, 3600000, 21.0, 125000, 6.84, 5.88, 12.74, 2.76, 43.8, 5.0],
      [6, 3600000.01, 4800000, 33.0, 648000, 9.22, 8.02, 12.41, 2.69, 28.66],
    ]
    const faixasIV = [
      // CPP fora do DAS (pct_cpp = 0) — paga em guia separada
      [1, 0, 180000, 4.5, 0, 18.8, 19.0, 0.0, 0.0, 0.0],
      [2, 180000.01, 360000, 9.0, 8100, 19.96, 20.2, 0.0, 0.0, 0.0],
      [3, 360000.01, 720000, 10.2, 12420, 20.55, 20.8, 0.0, 0.0, 0.0],
      [4, 720000.01, 1800000, 14.0, 39780, 21.16, 21.42, 0.0, 0.0, 0.0],
      [5, 1800000.01, 3600000, 22.0, 183780, 19.64, 19.89, 0.0, 0.0, 0.0, 5.0],
      [6, 3600000.01, 4800000, 33.0, 579780, 21.23, 21.5, 0.0, 0.0, 0.0],
    ]
    const faixasV = [
      [1, 0, 180000, 15.5, 0, 25.5, 14.3, 14.05, 3.05, 0.0],
      [2, 180000.01, 360000, 18.0, 4500, 21.68, 12.16, 11.95, 2.59, 0.0],
      [3, 360000.01, 720000, 19.5, 9900, 20.59, 11.55, 11.35, 2.46, 0.0],
      [4, 720000.01, 1800000, 20.5, 17100, 19.98, 11.22, 11.02, 2.39, 0.0],
      [5, 1800000.01, 3600000, 23.0, 62100, 17.87, 10.03, 9.85, 2.14, 0.0],
      [6, 3600000.01, 4800000, 30.5, 540000, 15.12, 8.49, 8.34, 1.81, 0.0],
    ]

    const seeds = [
      { anexo: 'I', linhas: faixasI },
      { anexo: 'II', linhas: faixasII },
      { anexo: 'III', linhas: faixasIII },
      { anexo: 'IV', linhas: faixasIV },
      { anexo: 'V', linhas: faixasV },
    ]
    for (const s of seeds) {
      for (const linha of s.linhas) {
        const [faixa, inicial, final, aliq, deducao, irpj, csll, cofins, pis, cpp, issFixado] =
          linha
        const rec = new Record(colFaixas)
        rec.set('anexo', s.anexo)
        rec.set('faixa', faixa)
        rec.set('rbt12_inicial', inicial)
        rec.set('rbt12_final', final)
        rec.set('aliquota_nominal', aliq)
        rec.set('parcela_a_deduzir', deducao)
        rec.set('pct_cbs', PARTILHA_PADRAO.pct_cbs)
        rec.set('pct_ibs', PARTILHA_PADRAO.pct_ibs)
        rec.set('pct_icms', 0)
        rec.set('pct_ipi', 0)
        rec.set('pct_irpj', irpj)
        rec.set('pct_csll', csll)
        rec.set('pct_cofins', cofins)
        rec.set('pct_pis_pasep', pis)
        rec.set('pct_cpp', cpp)
        rec.set('pct_iss_fixado', issFixado ?? 0)
        rec.set(
          'obs',
          faixa === 5 && issFixado
            ? 'Teto de ISS: 5,00% (art. 18, § 6º-I, LC 123/2006, com redação da LC 214/2025)'
            : '',
        )
        app.save(rec)
      }
    }
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('simples_reforma_faixas')
      app.delete(c)
    } catch (_) {}
    try {
      const c = app.findCollectionByNameOrId('simples_reforma_anexos')
      app.delete(c)
    } catch (_) {}
  },
)
