/**
 * Consulta Artigo a Artigo (Fase 1) — 0095: seed da LC 227/2026 + regulamentações
 * (Decreto 12.955/2026, Decreto 13.194/2026, Resolução CGIBS 23/2026 e CGSN 196)
 * na coleção matriz_artigos criada pela 0094.
 *
 * Mesma estrutura da 0094 (chave de unicidade + 5 campos do pedido). Chaves de
 * norma_relacionada conferidas no banco (radar_normas_fichas):
 *  - cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026
 *  - cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026
 *  - ibs-resolucao-cgibs-n-23-2026-altera-o-regulamento-do-ibs-cgibs-6-2026-2026
 */
const ARTIGOS_REGULAMENTACAO = [
  {
    chave: 'lc227-art1-gravacao-nf',
    lei: 'LC 227/2026',
    numero_artigo: 'Art. 1º',
    livro: 'LC 227/2026',
    bloco: 'Alterações na LC 214',
    tema: 'Gravação do IBS/CBS na nota fiscal eletrônica',
    titulo: 'Como o imposto aparece na NFe',
    explicacao_simples:
      'A LC 227 ajustou como o IBS/CBS deve aparecer na nota fiscal eletrônica: o valor do imposto passa a ser gravado em campos próprios da NFe, separado do preço do produto, para permitir o split payment e a apuração pelo sistema do fisco.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Conferir com o fornecedor do ERP se a emissão já grava os campos do IBS/CBS na NFe conforme a LC 227, e testar uma nota de cada tipo (venda, devolução, complementar) antes da virada de 2027.',
    exemplo_numerico:
      'Venda de R$ 1.000,00 com IBS/CBS de 26,5%: a NFe mostra preço R$ 1.000,00 e campo de imposto R$ 265,00 gravados separadamente — o total financeiro segue R$ 1.265,00, mas o sistema do fisco lê o imposto direto do campo próprio.',
    pontos_atencao:
      'Nota emitida sem o preenchimento correto dos campos pode atrasar a extinção do débito e travar o crédito do comprador — o sistema de apuração lê a recepção do documento. Layout e leiaute de campos dependem de regulamentação/NT do fisco.',
    norma_relacionada: '',
  },
  {
    chave: 'lc227-aliquotas-referencia',
    lei: 'LC 227/2026',
    numero_artigo: 'Alíquotas de referência',
    livro: 'LC 227/2026',
    bloco: 'Alterações na LC 214',
    tema: 'Alíquotas de referência e periodos-teste',
    titulo: 'As alíquotas da transição',
    explicacao_simples:
      'A LC 227 fixou e ajustou as alíquotas de referência usadas nos anos de transição — inclusive o teste de 2026 (CBS 0,9%) e a CBS de 2027 (referência TCU de 11,3468%, a ser fixada pelo Senado até 15/12/2026) — e detalhou o tratamento de setores específicos.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Atualizar a régua de alíquotas usada nas simulações (Calculadora, Recuperador) a cada deliberação do Senado/CGIBS e rever contratos e propostas com cláusula de reajuste fiscal para 2027.',
    exemplo_numerico:
      'Venda de R$ 100.000,00: em 2026, CBS-teste de 0,9% = R$ 900,00 (crédito do comprador). Em 2027, com CBS de referência de 11,3468% aprovada pelo TCU (a fixar pelo Senado), a CBS seria R$ 11.346,80 — diferença que muda o preço e o fluxo de caixa.',
    pontos_atencao:
      'As alíquotas de referência podem mudar por deliberação até a data-limite (Senado até 15/12/2026 para a CBS) — não fixar valor em contrato sem cláusula de atualização. Setores com tratamento diferenciado têm alíquota própria, conferir o enquadramento.',
    norma_relacionada: '',
  },
  {
    chave: 'lc227-setores-especificos',
    lei: 'LC 227/2026',
    numero_artigo: 'Disposições setoriais',
    livro: 'LC 227/2026',
    bloco: 'Alterações na LC 214',
    tema: 'Tratamento de setores específicos',
    titulo: 'Setores com regra própria',
    explicacao_simples:
      'A LC 227 detalhou o tratamento de setores que a LC 214 deixou para depois: serviços financeiros, agronegócio, saúde, educação, transporte e outros — cada um com regra própria de incidência, crédito ou redução de base.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['agro', 'servicos', 'saude', 'educacao', 'transporte'],
    },
    na_pratica:
      'Para cada cliente, identificar o setor no CNAE e cruzar com a lista da LC 227 para saber se há regra especial — antes de fechar a parametrização fiscal e a precificação de 2027.',
    exemplo_numerico:
      'Clínica médica (saúde): conforme o serviço e o regime, pode ter redução de base ou imunidade parcial — um atendimento de R$ 1.000,00 com base reduzida a 60% e alíquota de 26,5% pagaria R$ 159,00 de IBS/CBS, não R$ 265,00 (exemplo ilustrativo; o percentual exato depende do enquadramento).',
    pontos_atencao:
      'O enquadramento setorial depende do CNAE, do serviço prestado e da regulamentação — não assumir redução sem conferir a lista. Setores beneficiados podem ter crédito do adquirente reduzido (efeito cascata para o comprador).',
    norma_relacionada: '',
  },
  {
    chave: 'dec12955-split-payment',
    lei: 'Decreto 12.955/2026',
    numero_artigo: 'Disposições de split payment',
    livro: 'Decreto 12.955/2026',
    bloco: 'Regulamento da CBS',
    tema: 'Split payment regulamentado',
    titulo: 'Como o split funciona na prática',
    explicacao_simples:
      'O regulamento da CBS (Decreto 12.955/2026) detalhou o mecanismo de split payment: quem paga a nota separa a parte do IBS/CBS e envia direto ao fisco, e a extinção do débito ocorre na recepção do documento pelo sistema de apuração — não na autorização da nota.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Ajustar a conciliação bancária (chega o líquido, não o total da nota) e o fechamento de apuração: o sistema precisa reconhecer a extinção do débito na recepção do documento, não na autorização da nota.',
    exemplo_numerico:
      'Nota de R$ 10.000,00 com 26,5% (R$ 2.650,00) recebida via split: chegam R$ 7.350,00 e os R$ 2.650,00 vão direto ao fisco. Se a empresa já tinha recolhido o imposto na apuração, o valor fica como saldo credor para o mês seguinte.',
    pontos_atencao:
      'Fluxo de caixa muda: parte do imposto sai no dia do recebimento, não no fechamento. Exceções por operador e cronograma ainda dependem de regulamentação — planejar com cenários. Simples tem regra própria (ver CGSN 196).',
    norma_relacionada: 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec12955-credito-presumido-estoque',
    lei: 'Decreto 12.955/2026',
    numero_artigo: 'Crédito presumido de estoque',
    livro: 'Decreto 12.955/2026',
    bloco: 'Regulamento da CBS',
    tema: 'Crédito presumido de 9,25% sobre o estoque',
    titulo: 'Crédito do estoque em 12 parcelas',
    explicacao_simples:
      'Quem tinha mercadoria em estoque em 31/12/2026 ganha um crédito presumido de 9,25% sobre o valor desse estoque, apropriável em até 12 parcelas mensais, com prazo final de 30/06/2027 — é o "dinheiro de volta" dos impostos antigos embutidos no inventário.',
    vigencia_anos: [2026, 2027],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'agro'],
    },
    na_pratica:
      'Agendar inventário físico contábil em 31/12/2026 com laudo documentado (quantidades, valores, notas de origem) — é a base do crédito. Programar a apropriação em até 12 parcelas dentro da janela até 30/06/2027.',
    exemplo_numerico:
      'Estoque inventariado em 31/12/2026 de R$ 400.000,00: crédito presumido = 400.000 × 9,25% = R$ 37.000,00. Em 12 parcelas mensais de R$ 3.083,33 (aprox.), todas dentro da janela que encerra em 30/06/2027.',
    pontos_atencao:
      'Sem inventário documentado, não há crédito — guardar laudo, fotos e notas. O crédito é presumido: não depende de imposto destacado na nota de origem, mas a base é o valor do estoque na data certa. Regras de refinamento vieram no Decreto 13.194/2026.',
    norma_relacionada: 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec12955-pagamento-antecipado',
    lei: 'Decreto 12.955/2026',
    numero_artigo: 'Pagamento antecipado',
    livro: 'Decreto 12.955/2026',
    bloco: 'Regulamento da CBS',
    tema: 'Pagamento antecipado: documento fiscal em 5 dias',
    titulo: 'Recebeu antes, emita em 5 dias',
    explicacao_simples:
      'Quando o cliente paga antes da entrega (pagamento antecipado), a empresa tem até 5 dias para emitir o documento fiscal correspondente — o regulamento dispensa a emissão no ato do pagamento se a nota definitiva sair nesse prazo.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Padronizar rotina de pagamento antecipado: registrar o recebimento, disparar alerta de 5 dias e emitir a nota definitiva em até 5 dias — sem isso, o imposto pode ser devido duas vezes ou o crédito do comprador travar.',
    exemplo_numerico:
      'Cliente paga R$ 10.000,00 em 10/01 como sinal de um pedido entregue em 20/01: a empresa pode emitir a nota definitiva até 15/01 (5 dias) sem gerar documento intermediário — o imposto incide na nota definitiva, não no recebimento.',
    pontos_atencao:
      'Passou de 5 dias sem nota, a operação pode ser tratada como fato gerador autônomo no pagamento — imposto duas vezes. A substituição de documento por erro segue o art. 61-A (regulamento CBS). Contar dias úteis ou corridos conforme o texto do regulamento.',
    norma_relacionada: 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec12955-art602-pis-cofins',
    lei: 'Decreto 12.955/2026',
    numero_artigo: 'Art. 602',
    livro: 'Decreto 12.955/2026',
    bloco: 'Regulamento da CBS',
    tema: 'Créditos PIS/Cofins sobrevivem e são compensáveis com CBS',
    titulo: 'Crédito antigo não morre',
    explicacao_simples:
      'Os créditos de PIS/Cofins que sobrarem quando esses tributos acabarem (2027) continuam existindo: podem ser compensados com a CBS que a empresa passar a apurar — o regulamento garantiu essa ponte entre o regime antigo e o novo.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Inventar os saldos de créditos PIS/Cofins em 31/12/2026 (fechamento do último período) e mapear a compensação com a CBS a partir de 2027 — sem isso, o saldo pode ficar "congelado" sem uso.',
    exemplo_numerico:
      'Empresa com saldo de R$ 80.000,00 de créditos PIS/Cofins em 31/12/2026 e CBS a pagar de R$ 22.000,00/mês em 2027: compensa R$ 22.000,00 em cada um dos ~3 primeiros meses e zera o saldo no 4º mês — sem pagar CBS nesse período.',
    pontos_atencao:
      'A compensação tem forma e prazo próprios — acompanhar a regulamentação da compensação (PER/DCOMP equivalente ou mecanismo do regulamento). Saldos de ICMS/ISS NÃO têm essa ponte garantida — cada estado/município pode criar regra própria.',
    norma_relacionada: 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec13194-refino-credito-presumido',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Refino do crédito presumido',
    livro: 'Decreto 13.194/2026',
    bloco: 'Alterações no Regulamento da CBS',
    tema: 'Crédito presumido refinado',
    titulo: 'Ajustes no crédito de estoque',
    explicacao_simples:
      'O Decreto 13.194/2026 ajustou o regulamento da CBS: refinou as regras do crédito presumido de estoque (9,25%, inventário 31/12/2026, apropriação até 30/06/2027), a ordem de extinção de débitos e a substituição de documentos por erro.',
    vigencia_anos: [2026, 2027],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'agro'],
    },
    na_pratica:
      'Revisar a parametrização do ERP com o texto alterado antes de 31/12/2026 (base do crédito presumido) e confirmar que o sistema de apuração reconhece a extinção do débito na recepção do documento.',
    exemplo_numerico:
      'Mesmo exemplo do crédito presumido: estoque de R$ 400.000,00 → crédito de R$ 37.000,00 em 12 parcelas até 30/06/2027 — o Decreto 13.194 confirma o calendário e refina a documentação exigida do inventário, sem mudar a alíquota de 9,25%.',
    pontos_atencao:
      'O texto é de 02/12/2026 — parametrização fechada antes dessa data pode estar desatualizada. Refinamento de documentação do inventário pode exigir laudo mais detalhado; conferir o texto antes do fechamento de dezembro.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec13194-ordem-extincao-debitos',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Ordem de extinção de débitos',
    livro: 'Decreto 13.194/2026',
    bloco: 'Alterações no Regulamento da CBS',
    tema: 'Extinção do débito na recepção pelo sistema',
    titulo: 'Quando o imposto é considerado pago',
    explicacao_simples:
      'A ordem de extinção do débito de CBS passou a ocorrer na recepção do documento fiscal pelo sistema de apuração — não mais na autorização da nota. Na prática, o sistema do fisco "lê" a nota e encerra o débito naquele momento.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Testar a rotina de emissão: emitir nota de teste e verificar se o sistema de apuração registra a extinção do débito na recepção — sem isso, a apuração do mês fecha com saldo errado.',
    exemplo_numerico:
      'Nota autorizada às 22h do último dia do mês e recebida pelo sistema de apuração às 01h do dia seguinte: o débito é extinto no dia seguinte — a apuração do mês ainda mostra o imposto, que cai no mês/ano seguinte. A data de recepção é que conta.',
    pontos_atencao:
      'Conciliação diária entre emissão e apuração é obrigatória na prática — notas emitidas no fim do mês podem cair no período seguinte. Erros de transmissão atrasam a extinção; usar o art. 61-A para substituição por erro.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec13194-art61a-substituicao',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Art. 61-A',
    livro: 'Decreto 13.194/2026',
    bloco: 'Alterações no Regulamento da CBS',
    tema: 'Substituição de documento fiscal por erro',
    titulo: 'Errou a nota, como corrigir',
    explicacao_simples:
      'O art. 61-A do regulamento da CBS criou o procedimento de substituição de documento fiscal emitido com erro: em vez de cancelar e emitir de novo, a empresa substitui o documento — a apuração acompanha a substituição sem gerar imposto duplicado.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Mapear no ERP o fluxo de substituição por erro (art. 61-A) e treinar o time fiscal: erros de valor, alíquota ou campo do IBS/CBS na NFe passam pela substituição, não pelo cancelamento.',
    exemplo_numerico:
      'Nota emitida com IBS/CBS de R$ 2.650,00 quando o correto era R$ 2.000,00: em vez de cancelar (que já foi recebida pelo sistema de apuração), a empresa substitui o documento pelo art. 61-A — a apuração ajusta a diferença de R$ 650,00 sem duplicar débito.',
    pontos_atencao:
      'A substituição tem prazo e forma próprios — conferir se o erro é retificável ou exige cancelamento. Documento já com split payment executado pode complicar a correção (dinheiro já saiu). Regras de prazo ainda podem ser detalhadas.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
  {
    chave: 'cgibs23-ajustes-regulamento-ibs',
    lei: 'Resolução CGIBS 23/2026',
    numero_artigo: 'Resolução CGIBS nº 23/2026',
    livro: 'Resolução CGIBS 23/2026',
    bloco: 'Regulamento do IBS',
    tema: 'Ajustes no regulamento do IBS',
    titulo: 'IBS alinhado ao regulamento da CBS',
    explicacao_simples:
      'A Resolução CGIBS 23/2026 ajustou o regulamento do IBS (editado pelo Comitê Gestor — CGIBS 6/2026) para alinhar as regras do IBS às mudanças do regulamento da CBS de dezembro/2026: crédito presumido, extinção de débitos, documento fiscal em 5 dias e substituição por erro.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Para clientes que apuram IBS (a partir de 2027/2029 conforme o cronograma), conferir se a parametrização considera o texto alinhado — regra de IBS que divergir da CBS geralmente é sinal de regulamento desatualizado.',
    exemplo_numerico:
      'Empresa apurando IBS em 2029 (fase de redução de ICMS/ISS): a apuração segue o mesmo fluxo da CBS — extinção na recepção do documento, crédito presumido conforme regulamento — a diferença é só o gestor do imposto (CGIBS) e a alíquota definida por lei complementar.',
    pontos_atencao:
      'O IBS tem gestor próprio (CGIBS) e pode divergir da CBS em detalhes operacionais — sempre conferir os dois regulamentos. A resolução altera regulamento, não a LC: alíquota e regra-mãe seguem na lei complementar.',
    norma_relacionada:
      'ibs-resolucao-cgibs-n-23-2026-altera-o-regulamento-do-ibs-cgibs-6-2026-2026',
  },
  {
    chave: 'cgsn196-tabelas-das-2027-2033',
    lei: 'CGSN 196',
    numero_artigo: 'Tabelas do DAS 2027-2033',
    livro: 'CGSN 196',
    bloco: 'Simples Nacional',
    tema: 'Repartição IBS/CBS crescente no DAS',
    titulo: 'Simples: a partilha que cresce',
    explicacao_simples:
      'A Resolução CGSN 196 trouxe as tabelas do DAS do Simples Nacional para 2027-2033: a fatia do imposto pago no DAS que corresponde a IBS/CBS cresce ano a ano, conforme o cronograma de transição — o valor total do DAS segue pela tabela do Simples, mas a partilha interna muda.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['simples', 'mei', 'pj'],
      regimes: ['simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Para clientes do Simples, atualizar a tabela de repartição a cada ano e conferir a nota de fornecedor do Simples (percentual creditável para o adquirente). MEI segue regra própria de pagamento mensal fixo.',
    exemplo_numerico:
      'DAS de R$ 1.000,00 em 2027 (faixa 3, comércio): a partilha interna destina uma fatia a IBS/CBS conforme tabela da CGSN 196 — a fatia cresce nos anos seguintes (2028, 2029...) até absorver a parte que era de PIS/Cofins/ICMS/ISS em 2033. O valor total do DAS segue a tabela do Simples.',
    pontos_atencao:
      'A partilha muda por ano E por anexo/faixa — tabela vencida = repartição errada no livro fiscal. Simples que recebeu ressarcimento na transição não pode sair do regime regular no período (regra do regulamento CBS). MEI não apura IBS/CBS separadamente enquanto o regime fixo valer.',
    norma_relacionada: '',
  },
  {
    chave: 'cgsn196-credito-simples-2027',
    lei: 'CGSN 196',
    numero_artigo: 'Crédito do adquirente 2027',
    livro: 'CGSN 196',
    bloco: 'Simples Nacional',
    tema: 'Percentual creditável nas compras de Simples em 2027',
    titulo: 'Quanto dá crédito em 2027',
    explicacao_simples:
      'A CGSN 196 também fixou os percentuais de crédito que o comprador pode tomar nas compras de fornecedor do Simples em cada ano da transição — em 2027 começa com percentuais menores e sobe até 2033, variando por faixa de faturamento do fornecedor.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Na compra de fornecedor do Simples, exigir a nota com o destaque do percentual creditável do ano e registrar o crédito na apuração — sem destaque correto na nota, o adquirente não credita.',
    exemplo_numerico:
      'Compra de R$ 10.000,00 de fornecedor do Simples em 2027, faixa que dá crédito de X%: crédito do adquirente = 10.000 × X% (percentual da tabela CGSN 196 do ano). Em 2033 o percentual é maior — a diferença entre os anos pesa na escolha do fornecedor.',
    pontos_atencao:
      'Percentual muda por ano e faixa — usar a tabela do ano da operação, não a anterior. Fornecedor do Simples que destacar errado impede o crédito do comprador. MEI e faixas iniciais têm percentuais menores ou zero.',
    norma_relacionada: '',
  },
]

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('matriz_artigos')

    for (const a of ARTIGOS_REGULAMENTACAO) {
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
    const col = app.findCollectionByNameOrId('matriz_artigos')
    for (const a of ARTIGOS_REGULAMENTACAO) {
      try {
        const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
        if (rec) app.delete(rec)
      } catch (_) {}
    }
  },
)
