// 0101 — LOTE 3 (exportação e não incidência, LC 214/2025) — continuação da matriz artigo a artigo.
// Arts. 31 a 36: não incidência sobre exportação de bens e serviços (inclusive ZFM/ALC),
// manutenção dos créditos nas exportações, exportação de serviços (art. 33) e
// comercial exportadora/trading (art. 34). Arts. 169 (frete), 170 (resíduos), 381
// (crédito presumido agro) e 273 JÁ existem de lotes anteriores — não recriar.
// Sobre drawback: a LC 214 não traz regime próprio (apenas remissão genérica a regimes
// aduaneiros especiais no regulamento) — não inventar artigo.
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é client SDK — NÃO existe aqui).
// Idempotente: pula a chave existente; nunca sobrescreve conteúdo editado pelo usuário.

const ANOS_REGIME_REGULAR = [2027, 2028, 2029, 2030, 2031, 2032, 2033]

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const ARTIGOS_LOTE3_EXPORTACAO = [
  {
    chave: 'lc214-art31-exportacao-nao-incidencia',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 31',
    livro: 'LC 214/2025',
    bloco: 'Exportação e Não Incidência',
    tema: 'Não incidência do IBS/CBS sobre exportação de bens ou serviços',
    titulo: 'Exportação sai com zero de IBS/CBS',
    explicacao_simples:
      'Exportar é vender para fora do país — e a regra central é: não incide IBS nem CBS. A mercadoria ou o serviço que se destina ao exterior sai sem o imposto embutido, como já acontece hoje com PIS/Cofins. Isso vale inclusive para as vendas destinadas à Zona Franca de Manaus e às Áreas de Livre Comércio, tratadas como operações de exportação para esse fim. O objetivo é simples: o produto brasileiro chega ao mercado internacional com preço limpo, sem tributo nacional embutido, e tudo o que a empresa pagou comprando insumos volta como crédito.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio', 'agro', 'servicos'],
    },
    na_pratica:
      'Emitir a nota fiscal de exportação com a destinação correta ao exterior (ou a ZFM/ALC) e NÃO destacar IBS/CBS — a operação é desonerada. Manter a documentação do embarque/destino arquivada: é ela que comprova a não incidência na fiscalização e na apuração.',
    exemplo_numerico:
      'Indústria exporta mercadorias de US$ 100.000,00 (R$ 540.000,00): IBS/CBS = R$ 0,00 (não incide). A mesma fatura no mercado interno carregaria 26,5% ≈ R$ 143.100,00 de imposto embutido. É essa diferença que sustenta a competitividade do exportador na reforma.',
    pontos_atencao:
      'A operação com ZFM/ALC depende de destinatário e finalidade qualificados — venda interna à ZFM não é automaticamente exportação. Requisitos de comprovação do embarque/destino ao exterior e o tratamento exato das remessas por commercio eletrônico dependem de regulamentação (Decreto 12.955/2026 e refinos).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art32-exportacao-manutencao-creditos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 32',
    livro: 'LC 214/2025',
    bloco: 'Exportação e Não Incidência',
    tema: 'Manutenção dos créditos nas exportações: o exportador credita tudo o que comprou',
    titulo: 'Exportou? O crédito das compras é seu, sem estorno',
    explicacao_simples:
      'Como a exportação não incide, ela não gera débito — e a regra complementar é essencial: os créditos das compras vinculadas à exportação são MANTIDOS integralmente. A empresa não estorna nada: o IBS/CBS pago nos insumos, na energia, na embalagem, no frete volta integralmente como crédito a compensar ou reembolsar. É o chamado regime de alíquota zero com manutenção de créditos — o exportador sai da operação com zero de imposto na saída e devolução integral do imposto pago na entrada. Fundamento: arts. 46 a 50 da LC 214 (créditos em operações sem débito).',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio', 'agro'],
    },
    na_pratica:
      'No fechamento, segregar o crédito vinculado à exportação (com o rateio quando a compra serve ao mercado interno e externo ao mesmo tempo) e marcar esse crédito como "mantido em operação sem débito" — ele não se compensa com débito da venda, ele é o próprio resultado do mês.',
    exemplo_numerico:
      'Agroexportador compra insumos de R$ 200.000,00 e exporta tudo: crédito = 200.000 × 26,5% = R$ 53.000,00 (mantido integralmente), débito = R$ 0,00. Resultado do período: crédito de R$ 53.000,00 a compensar/reembolsar — o imposto das compras volta 100%.',
    pontos_atencao:
      'O mecanismo de fruição (compensação com débitos de outras operações, compensação com outros tributos, pedido de reembolso) e os prazos dependem de regulamentação — o Decreto 12.955/2026 e atos do Comitê Gestor detalham. Rateio de compras comuns entre exportação e mercado interno segue as regras dos arts. 171–175.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art33-exportacao-servicos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 33',
    livro: 'LC 214/2025',
    bloco: 'Exportação e Não Incidência',
    tema: 'Exportação de serviços: requisitos, resultado em moeda estrangeira e vínculo empregatício',
    titulo: 'Serviço prestado para o exterior também não paga IBS/CBS',
    explicacao_simples:
      'A exportação de serviços recebe o mesmo tratamento: não incide IBS/CBS e os créditos são mantidos. Os requisitos típicos são que o serviço se destine ao exterior, o pagamento ingresse do exterior e o resultado (se houver) se verifique no exterior — o padrão já conhecido do PIS/Cofins. Detalhe humanizado da lei: o fato de o profissional que executa o serviço ter vínculo empregatício com a empresa NÃO descaracteriza a exportação — desenvolvimento de software, consultoria e engenharia prestados por equipe CLT seguem sendo exportação.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos', 'industria'],
    },
    na_pratica:
      'Guardar o contrato internacional, o comprovante de ingresso de divisas e a documentação de destinação do serviço: o trio prova a exportação. Registrar no contrato a moeda de pagamento e o resultado esperado — é o que sustenta o enquadramento como não incidência.',
    exemplo_numerico:
      'Software house fatura US$ 50.000,00 (R$ 270.000,00) de um projeto para cliente nos EUA, pago por equipe CLT: IBS/CBS = R$ 0,00; crédito dos servidores, licenças e escritório de R$ 40.000,00 → 40.000 × 26,5% = R$ 10.600,00 mantido integralmente. Interior: a mesma nota tributada geraria débito de R$ 71.550,00.',
    pontos_atencao:
      'A lista exata de serviços que se enquadram (e os casos de resultado no exterior) tem detalhamento no regulamento. Serviço destinado ao exterior mas aproveitado no Brasil pode ser questionado. Alíquota reduzida de 60% aplicável a serviços de comunicação NÃO se confunde com exportação — serviço exportado é não incidência integral.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art34-comercial-exportadora-trading',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 34',
    livro: 'LC 214/2025',
    bloco: 'Exportação e Não Incidência',
    tema: 'Comercial exportadora / trading: tratamento de exportação para a operação de venda ao exterior',
    titulo: 'Vender pela trading vale como exportação',
    explicacao_simples:
      'Muita indústria vende primeiro para uma comercial exportadora (trading), que é quem embarca para fora. A lei garante que essa operação INTERMEDIÁRIA de venda da indústria para a trading é tratada como exportação: não incide IBS/CBS e os créditos são mantidos — a condição é que a carga seja efetivamente destinada ao exterior, com responsabilidade da trading no desembaraço/destino. Assim a cadeia inteira sai desonerada e não há imposto "quebrando" o fluxo no meio.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio', 'agro'],
    },
    na_pratica:
      'Formalizar o contrato da trading, garantir que a nota da indústria para a trading trate a operação como exportação (sem destaque) e manter o registro de que a carga embarcou para fora — o encadeamento de notas + embarque é o que prova o tratamento em fiscalização.',
    exemplo_numerico:
      'Indústria vende R$ 1.000.000,00 para sua comercial exportadora, que embarca o produto: IBS/CBS na venda = R$ 0,00 (tratada como exportação); crédito de insumos de R$ 250.000,00 mantido. Sem a regra, a venda intermediária traria débito de 1.000.000 × 26,5% = R$ 265.000,00 e travaria o capital de giro.',
    pontos_atencao:
      'A responsabilidade da trading (destinação ao exterior, desembaraço aduaneiro) e os requisitos do vínculo contratual dependem de regulamentação. Se a carga embarcada a trading não vai para o exterior, a desoneração cai — com estorno de créditos e multa. Estruturas de trading com mesmo grupo econômico merecem cuidado redobrado de documentação.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art31-36-checklist-exportacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 31 a 36',
    livro: 'LC 214/2025',
    bloco: 'Exportação e Não Incidência',
    tema: 'Checklist do exportador na reforma: nota sem destaque, crédito mantido, prova de destino',
    titulo: 'Checklist mensal das operações de exportação',
    explicacao_simples:
      'Fechar o bloco com a leitura prática: a operação de exportação tem três pilares que a empresa precisa provar todo mês — (1) DESTINO: bem/serviço efetivamente destinado ao exterior (ou ZFM/ALC, ou trading com embarque); (2) NOTA: emissão sem destaque de IBS/CBS; (3) CRÉDITO: as compras vinculadas à operação exportada creditam integralmente (manutenção). Quando a compra serve ao mercado interno e à exportação, o rateio divide o crédito entre os dois destinos. Sem prova do destino, a desoneração cai.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio', 'agro', 'servicos'],
    },
    na_pratica:
      'Implantar planilha mensal do exportador: cada nota de saída com destino externo/ZFM/ALC/trading, valor sem destaque e crédito vinculado. Cruzar com as notas de entrada para alimentar o pedido de reembolso/compensação — e arquivar o embarque/contrato de cada operação como evidência.',
    exemplo_numerico:
      'No mês: exportação de R$ 800.000,00 (débito = R$ 0,00), mercado interno de R$ 200.000,00 (débito = 200.000 × 26,5% = R$ 53.000,00), crédito de compras comuns de R$ 106.000,00 → rateio 80/20: aproveita 106.000 × 80% = R$ 84.800,00. Crédito excedente de R$ 31.800,00 segue para reembolso/compensação conforme regulamento.',
    pontos_atencao:
      'Este artigo é guia prático do bloco, não norma nova: as regras são as dos arts. 31 a 36. Drawback NÃO tem regime próprio na LC 214 — regimes aduaneiros especiais seguem nas normas próprias, conferir antes de estender benefício. Mecanismo e prazo de fruição do crédito excedente dependem de regulamentação.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
]

migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('matriz_artigos')
    } catch (_) {}
    if (!col) return // coleção criada na 0094; sem coleção não há o que semear

    for (const a of ARTIGOS_LOTE3_EXPORTACAO) {
      let existente = null
      try {
        existente = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
      } catch (_) {}
      if (existente) continue // idempotente — nunca sobrescreve conteúdo editado pelo usuário

      const rec = new Record(col)
      rec.set('chave', a.chave)
      rec.set('lei', a.lei)
      rec.set('numero_artigo', a.numero_artigo)
      rec.set('livro', a.livro)
      rec.set('bloco', a.bloco)
      rec.set('tema', a.tema)
      rec.set('titulo', a.titulo)
      rec.set('explicacao_simples', a.explicacao_simples)
      rec.set('vigencia_anos', a.vigencia_anos)
      rec.set('selos', a.selos)
      rec.set('na_pratica', a.na_pratica)
      rec.set('exemplo_numerico', a.exemplo_numerico)
      rec.set('pontos_atencao', a.pontos_atencao)
      rec.set('norma_relacionada', a.norma_relacionada)
      app.save(rec)
    }
  },
  (app) => {
    try {
      const col = app.findCollectionByNameOrId('matriz_artigos')
      for (const a of ARTIGOS_LOTE3_EXPORTACAO) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
