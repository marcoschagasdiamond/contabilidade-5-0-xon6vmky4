/**
 * Migração 0082 — SEED dos 67 casos práticos da Reforma Tributária
 * (RT-001 a RT-067) na coleção casos_reforma.
 *
 * Fonte dos dados: anexos do usuário (PDF "Reforma-Tributaria-65-Casos-Praticos"
 * + CSV "Reforma-Tributaria-65-Casos-Organizados") — extração manual caso a caso.
 * Revoga a regra anterior de "coleção nasce vazia": o usuário pediu explicitamente
 * que a base já venha populada.
 *
 * IDEMPOTÊNCIA (upsert seguro):
 *  - inserir APENAS quando não existir registro com o mesmo id_caso;
 *  - NUNCA sobrescrever registros existentes (preserva ajustes do usuário,
 *    seja do importador da tela ou de edições manuais no painel);
 *  - rodar de novo não duplica (índice unique em id_caso, migração 0081) nem zera.
 *
 * Prioridade: quando não informada, segue a fórmula P1 = Impacto Alto + Risco Alto,
 * P2 = Impacto Alto + Risco Médio, P3 = demais.
 *
 * Roda em qualquer cópia do projeto (histórico é replayado): se a coleção não
 * existir ainda, é criada aqui com o mesmo desenho da migração 0081.
 */

const REGRA_LEITURA = "@request.auth.id != ''"
const REGRA_ESCRITA =
  "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"

const CASOS = [
  {
    id_caso: 'RT-001',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Crédito presumido em contratos de longo prazo com cláusula de repasse',
    situacao:
      'Indústria do Lucro Real com contratos de fornecimento de longo prazo (12 a 36 meses) que preveem repasse de tributos. Com a transição do IBS/CBS, o fornecedor quer saber se o repasse da nova contribuição é automático ou depende de aditivo contratual, e como tratar os créditos remanescentes de PIS/Cofins sobre estoques.',
    questao_central:
      'O repasse do IBS/CBS em contratos assinados antes da vigência depende de aditivo ou é automático, e como tratar créditos de transição sobre estoques?',
    tratamento_entendimento:
      'O repasse do IBS/CBS não é automático: depende de previsão contratual expressa (art. 5º da LC 214/2025 permite a transferência do ônus). Recomenda-se aditivo contratual com cláusula de transição, mencionando a redução gradual do IPI e da contribuição previdenciária sobre a folha. Créditos de PIS/Cofins sobre estoques podem ser mantidos e apropriados normalmente até o fim do uso, e os novos créditos de IBS/CBS nascem sobre os insumos comprados a partir de 2027 (teste de 6 meses).',
    fundamentacao_normativa:
      'LC 214/2025, art. 5º (transferência do ônus), art. 45 e ss. (créditos); Emenda Constitucional 132/2023, art. 156-A e 195, V; cronograma do Anexo Único da LC 214/2025.',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Médio',
    prioridade: 'P1',
    acao_necessaria:
      'Revisar contratos de longo prazo e elaborar aditivos com cláusula de transição do IBS/CBS.',
    area_responsavel: 'Fiscal',
    prazo: '2026',
    observacoes_lacunas:
      'Aguardar regulamentação detalhada da RFB sobre repasse e créditos de transição.',
  },
  {
    id_caso: 'RT-002',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Aproveitamento integral de créditos de insumos com alíquota cheia',
    situacao:
      'Indústria do Lucro Real compra insumos específicos (matéria-prima, embalagens, energia elétrica das unidades fabris) com alíquota cheia de IBS/CBS e questiona quais despesas geram crédito integral e quais ficam oneradas pela regra da "alíquota reduzida de referência" do art. 48-A da LC 214/2025.',
    questao_central:
      'Quais aquisições geram crédito integral de IBS/CBS e quais sofrem a limitação da alíquota reduzida de referência?',
    tratamento_entendimento:
      'Geram crédito integral as aquisições essenciais à atividade: matéria-prima, produtos intermediários, embalagens, energia elétrica, serviços de limpeza/manutenção das áreas produtivas, aluguéis de máquinas e bens do ativo imobilizado (exceto os vedados). Sofrem a limitação do art. 48-A bens e serviços com alíquota reduzida de referência (energia elétrica residencial, água, esgoto, gás canalizado) e, dentre serviços, os listados na lei. Estruturar o cadastro de itens (NCM/CClassTrib) já em 2026 para classificar cada compra como crédito integral, parcial ou sem crédito.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 45 a 60 (créditos), art. 48-A (alíquota reduzida de referência); E.C. 132/2023, art. 156-A, § 1º, VIII.',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Alto',
    prioridade: 'P2',
    acao_necessaria:
      'Mapear todas as compras em NCM/CClassTrib e classificar crédito integral, parcial ou vedado.',
    area_responsavel: 'Fiscal',
    prazo: '2026',
    observacoes_lacunas:
      'Lista de serviços com alíquota reduzida de referência ainda depende de regulamentação do Comitê.',
  },
  {
    id_caso: 'RT-003',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Compra de bens do ativo imobilizado',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Crédito de IBS/CBS sobre ativo imobilizado e tratamento dos saldos de ICMS/IPI',
    situacao:
      'Indústria do Lucro Real adquiriu máquinas no último trimestre de 2025 com créditos de IPI, PIS/Cofins e ICMS em curso de apropriação e questiona o duplo aproveitamento no período de transição do IBS/CBS.',
    questao_central:
      'Como conciliar créditos de PIS/Cofins/ICMS/IPI em apropriação com o novo crédito de IBS/CBS sobre o mesmo imobilizado?',
    tratamento_entendimento:
      'Os créditos de PIS/Cofins e ICMS em curso de apropriação continuam sendo aproveitados normalmente em 2026 (regra de transição mantém os tributos antigos). A partir de 2027 (teste do IBS/CBS), a mesma aquisição gera crédito de IBS/CBS no mês da aquisição (não há apropriação fracionada como no ICMS), desde que o bem não integre as vedações (art. 49, VII da LC 214/2025 — bens imóveis e material de uso e consumo, salvo energia elétrica e aluguéis). Manter controle paralelo para evitar dupla contagem nos relatórios gerenciais.',
    fundamentacao_normativa:
      'LC 214/2025, art. 47 (momento do crédito), art. 49 (vedações); E.C. 132/2023, ADCT, art. 25 (transição).',
    impacto: 'Alto',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Controle paralelo de créditos em apropriação (PIS/Cofins/ICMS) e do novo crédito de IBS/CBS em 2027.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Confirmar se haverá régua fiscal (sped adaptado) para controle de duplo aproveitamento.',
  },
  {
    id_caso: 'RT-004',
    bloco_tematico: 'Split Payment',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Distribuição',
    titulo: 'Impacto do split payment no caixa de distribuidora com vendas a prazo',
    situacao:
      'Distribuidora do Lucro Real vende a prazo (30/60/90 dias) e a partir de 2027 o IBS/CBS passa a ser recolhido na liquidação financeira da nota fiscal, com destaque e ressarcimento separados. O fluxo de caixa sofre antecipação do recolhimento.',
    questao_central:
      'Como funciona o recolhimento antecipado (split payment) no regime regular e como administrar o descalote de caixa das vendas a prazo?',
    tratamento_entendimento:
      'No split payment o valor do IBS/CBS destacado na nota é retido no momento da liquidação financeira (pagamento/recebimento) e encaminhado direto ao Fisco pelo pagador, gerando apuração periódica posterior para regularização de diferenças. Para distribuidoras a prazo, o caixa sofre descapitalização equivalente à receita de imposto antecipada. Estratégias: renegociar prazos, usar crédito do regime (saldo credor a ressarcir em até 30 dias no regime regular, art. 31 da LC 214/2025) e reavaliar preços.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 30 a 34 (recolhimento e ressarcimento); E.C. 132/2023, ADCT, art. 27, § 2º (obrigatoriedade em 2027 para setores específicos).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Médio',
    prioridade: 'P1',
    acao_necessaria:
      'Simular fluxo de caixa com split payment e renegociar prazos com clientes estratégicos.',
    area_responsavel: 'Financeiro',
    prazo: '2027',
    observacoes_lacunas:
      'Aguardar regulamentação de quem é o responsável pela retenção nos distintos meios de pagamento.',
  },
  {
    id_caso: 'RT-005',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'PIS/Cofins, IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Comércio',
    titulo: 'Emissão de NF-e com destaque duplo (PIS/Cofins e IBS/CBS) em 2026',
    situacao:
      'Comerciante do Lucro Presumido começa a emitir NF-e em 2026 com destaque do CBS (teste) mantendo PIS/Cofins — como emitir corretamente a nota fiscal no período de convivência dos sistemas?',
    questao_central:
      'Como emitir NF-e no período de teste com destaque simultâneo de PIS/Cofins e CBS sem erro de validação?',
    tratamento_entendimento:
      'Em 2026 (período de teste) a NF-e deve ter o IBS/CBS destacado "a título informativo" (não recolhido), conforme o esquema fiscal NF-e 10.0. A validação não deve rejeitar notas com destaque do IBS/CBS ainda sem recolhimento. Manter o regime atual (PIS/Cofins não-cumulativo presumido) e não alterar a apuração até 2027. Erros comuns: usar versão de schema antiga (4.00 anterior), não configurar corretamente o indicador de convivência e esquecer do campo de retenção. Adotar o schema NF-e 10.0 assim que liberado pela SEFAZ.',
    fundamentacao_normativa:
      'LC 214/2025, art. 125 (obrigações acessórias); Ajuste SINIEF e NT 2025.001/2026.002 (divulgação do schema NF-e 10.0).',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P2',
    acao_necessaria:
      'Atualizar emissor de NF-e para o schema NF-e 10.0 e parametrizar destaque informativo do IBS/CBS.',
    area_responsavel: 'Fiscal',
    prazo: '2026',
    observacoes_lacunas: 'Schema NF-e 10.0 ainda em elaboração — monitorar NTs do ENCAT.',
  },
  {
    id_caso: 'RT-006',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'ICMS',
    tipo_operacao: 'Venda interestadual',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'DIFAL do Simples Nacional — questionamento judicial e créditos a recuperar',
    situacao:
      'Optante do Simples Nacional que vendia para consumidor final de outro Estado pagava DIFAL na condição de substituto tributário ou na venda interestadual para consumidor final. O contribuinte questiona a exigência e quer saber se pode recuperar valores pagos.',
    questao_central:
      'O DIFAL cobrado do optante do Simples Nacional é inconstitucional e o valor pago pode ser recuperado?',
    tratamento_entendimento:
      'O STF declarou a inconstitucionalidade progressiva do DIFAL do Simples (ADI 5469): a cobrança de 2016 a 2021 é nula (sem previsão constitucional); de 2022 em diante, a cláusula nona do Convênio ICMS 93/2015 foi afastada, mas o período seguinte pode ser cobrado se houver convênio/lei complementar que o autorize — o que até o julgamento não ocorreu de forma plena. Orientação: mapear o DIFAL pago por período, avaliar recuperação judicial (mandado de segurança / repetição de indébito) para 2016–2021 e monitorar a LC 214/2025 para o regime pós-2022. O tema segue em apreciação para as operações posteriores a 2022.',
    fundamentacao_normativa:
      'ADI 5469 (STF, julgamento em 2025); Convênio ICMS 93/2015, cláusula nona; Constituição Federal, art. 150, § 5º.',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Mapear DIFAL pago desde 2016 e avaliar recuperação judicial para 2016–2021 (ADI 5469).',
    area_responsavel: 'Jurídico',
    prazo: '2026',
    observacoes_lacunas:
      'O efeito ex nunc da ADI 5469 para o período 2022+ ainda depende de modulação/legislação.',
  },
  {
    id_caso: 'RT-007',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Optante do Simples com limite de R$ 4,8 mi — crédito de IBS/CBS nas vendas B2B',
    situacao:
      'Comerciante do Simples Nacional (faturamento R$ 3,5 mi) vende 70% para empresas do Lucro Real e 30% para consumidor final. O cliente B2B quer ver o IBS/CBS destacado para aproveitar crédito.',
    questao_central:
      'Como funciona o crédito de IBS/CBS nas vendas do optante do Simples Nacional e como tratar o destaque na nota para o cliente B2B?',
    tratamento_entendimento:
      'Optantes do Simples podem emitir NF-e com destaque do IBS/CBS para que o cliente B2B aproveite crédito integral (art. 141 da LC 214/2025). Quando destacado, o optante aproveita crédito sobre compras de até 50% (percentual aplicável conforme o RBT12 e o setor); se não destacar, aproveita 50% sobre compras (pessoa física e entes públicos). A decisão de destacar é por operação, e a regra é favorável ao cliente B2B (que pega crédito integral) e neutra ao optante (que transfere o ônus). Simular a economia do cliente antes de decidir.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 140 a 143 (Simples Nacional, crédito e destaque); E.C. 132/2023, art. 156-A, § 1º, VII.',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Parametrizar emissor para destaque opcional do IBS/CBS nas vendas B2B e simular efeito no caixa.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Percentuais finais do crédito do Simples podem ser ajustados por lei complementar futura.',
  },
  {
    id_caso: 'RT-008',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Serviços',
    titulo: 'Prestador de serviços do Simples e a exclusão da folha (IBS/CBS) e o ISS',
    situacao:
      'Prestador de serviços do Simples Nacional (atividade de consultoria) questiona se a manutenção do ISS e a entrada do IBS substituem a contribuição previdenciária patronal sobre a folha (CPP).',
    questao_central:
      'A entrada do IBS/CBS altera a CPP no Simples Nacional e o tratamento do ISS nas vendas de serviços?',
    tratamento_entendimento:
      'O Simples Nacional é preservado como regime: o ISS continua sendo recolhido no DAS pelo município durante a transição (com percentual gradual de desoneração municipal). A CPP continua existindo dentro do Anexo III (a alíquota do Simples já inclui a contribuição previdenciária patronal), mas há proposta de desoneração da folha no regime novo — monitorar LC 214/2025 e reformas subsequentes. O IBS substitui gradualmente o ISS no longo prazo; a CPP não é substituída pelo IBS/CBS.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 136 a 141 (Simples Nacional); E.C. 132/2023, art. 156-A, § 1º e ADCT art. 13 (transição do ISS).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Monitorar regulamentação da desoneração da folha no Simples e a transição do ISS municipal.',
    area_responsavel: 'Departamento Pessoal',
    prazo: '2027',
    observacoes_lacunas: 'Futuro da CPP no Simples ainda indefinido — acompanhar reforma da folha.',
  },
  {
    id_caso: 'RT-009',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'ICMS, ISS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Excesso do sublimite de ICMS/ISS do Simples com vendas interestaduais',
    situacao:
      'Empresa do Simples Nacional faturou R$ 4,2 mi (acima do sublimite de R$ 3,6 mi) com 40% de vendas interestaduais e questiona a recolhimento diferenciado de ICMS/ISS por fora do DAS.',
    questao_central:
      'Como funciona a perda do sublimite de ICMS/ISS no Simples quando o faturamento passa de R$ 3,6 mi?',
    tratamento_entendimento:
      'Acima do sublimite (R$ 3,6 mi), o contribuinte recolhe ICMS/ISS por fora do DAS (regime comum de apuração desses tributos), mantendo os demais no DAS. A proporção das operações interestaduais/exportação define o percentual a recolher por fora (em regra, a proporção que excedeu o sublimite). Em 2027, com o IBS/CBS em teste, o efeito é neutro até 2033 (o sublimite permanece até o fim da transição). Planejar o recolhimento por fora com livro fiscal próprio (EFD ICMS/IPI) e considerar migração para Lucro Presumido se a administração do regime comum ficar custosa.',
    fundamentacao_normativa:
      'LC 123/2006, art. 3º, §§ 9º a 11 (sublimite); LC 214/2025, art. 140 e ss. (transição do Simples).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Apurar proporção de vendas acima do sublimite e implantar apuração de ICMS/ISS por fora do DAS.',
    area_responsavel: 'Fiscal',
    prazo: '2026',
    observacoes_lacunas:
      'Confirmar se a proporção acima do sublimite vale para todo o ano-calendário ou mês a mês.',
  },
  {
    id_caso: 'RT-010',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Vedação de insumos do Simples — produtos monofásicos e alíquota reduzida',
    situacao:
      'Comerciante do Simples Nacional compra produtos com tributação monofásica (medicamentos, bebidas frias, combustíveis) e questiona se pode aproveitar crédito de IBS/CBS nas compras e o que fazer com o preço final.',
    questao_central:
      'Como tratar produtos monofásicos e de alíquota reduzida no Simples Nacional (crédito, preço e recolhimento)?',
    tratamento_entendimento:
      'Produtos monofásicos têm o imposto cobrado do fabricante/importador — o optante do Simples não recolhe IBS/CBS sobre a revenda e não aproveita crédito na compra (a carga já foi paga na origem). Produtos com alíquota reduzida de referência (cesta básica, medicamentos, etc.) seguem com tratamento próprio: a alíquota reduzida incide na origem e o optante do Simples se beneficia da redução na cadeia. Ajustar o cadastro de produtos (NCM/CClassTrib) para identificar monofásicos/reduzidos e evitar recolhimento duplicado na revenda.',
    fundamentacao_normativa:
      'LC 214/2025, art. 48-A (alíquota reduzida de referência), arts. 166/167 (monofásico); E.C. 132/2023, art. 156-A, § 1º, VIII.',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Cadastrar NCM/CClassTrib dos produtos monofásicos/reduzidos e ajustar precificação da revenda.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Listas de produtos monofásicos e de alíquota reduzida de referência ainda em regulamentação.',
  },
  {
    id_caso: 'RT-011',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Optante do Simples com vendas para entes públicos (crédito de 50%)',
    situacao:
      'Empresa do Simples Nacional vende para a administração pública e questiona o direito ao crédito de IBS/CBS sobre compras e a destaque na nota para o cliente público.',
    questao_central:
      'Como funciona o crédito de 50% das compras para o optante do Simples que vende para entes públicos?',
    tratamento_entendimento:
      'Quando o optante do Simples vende para pessoa jurídica ou ente público e NÃO destaca o IBS/CBS, ele pode aproveitar crédito correspondente a 50% do IBS/CBS pago nas compras (art. 141 da LC 214/2025). Quando destaca, o cliente aproveita crédito integral e o optante aproveita 50%. Se destacou a operação, o optante fica obrigado a recolher o valor destacado fora do DAS. Como a venda a entes públicos normalmente não gera crédito ao comprador (imunidade), vale a pena avaliar a não-destaque e usufruir do crédito de 50% das compras.',
    fundamentacao_normativa:
      'LC 214/2025, art. 141 (crédito do optante do Simples); E.C. 132/2023, art. 156-A, § 1º, VII.',
    impacto: 'Baixo',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Avaliar política de destaque/não-destaque do IBS/CBS nas vendas públicas e o crédito de 50% das compras.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Regras de destaque para entes públicos podem ser detalhadas pelo Comitê Gestor.',
  },
  {
    id_caso: 'RT-012',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Simples Nacional — migração para Lucro Presumido no fim da transição (2033)',
    situacao:
      'Empresa do Simples Nacional com margem líquida baixa questiona se vale a pena migrar para o Lucro Presumido no fim da transição (2033), quando o Simples perde eficiência com o IBS/CBS cheio.',
    questao_central:
      'Quando vale a pena migrar do Simples Nacional para o Lucro Presumido no fim da transição (2033)?',
    tratamento_entendimento:
      'A migração vale a pena quando: (i) a margem de lucro real da empresa é menor que a presunção legal (8% comércio, 32% serviços); (ii) a empresa tem muitas compras com crédito integral e o Simples não aproveita; (iii) clientes B2B demandam crédito integral de IBS/CBS (destaque na nota). Fazer simulação comparativa Simples x Presumido com as alíquotas de 2033 (IBS/CBS de ~28%), incluindo o efeito dos créditos do cliente B2B. Preparar desde 2028, com testes de regime por ano da transição.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 136 a 143 (Simples na transição); LC 123/2006; Decreto 9.580/2018 (Lucro Presumido).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Alto',
    prioridade: 'P3',
    acao_necessaria:
      'Simular migração Simples → Presumido para 2033, com margens e créditos dos clientes B2B.',
    area_responsavel: 'Fiscal',
    prazo: '2028',
    observacoes_lacunas:
      'Percentual final do IBS/CBS em 2033 depende da fixação das alíquotas de referência.',
  },
  {
    id_caso: 'RT-013',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'ICMS',
    tipo_operacao: 'Venda interestadual',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'DIFAL na venda interestadual para consumidor final — posição do Simples',
    situacao:
      'Optante do Simples Nacional que vende para consumidor final em outro Estado questiona o recolhimento do DIFAL como contribuinte de outro Estado (inscrita como substituto) e a base de cálculo usada.',
    questao_central:
      'O optante do Simples está obrigado ao DIFAL na venda interestadual para consumidor final e em que base de cálculo?',
    tratamento_entendimento:
      'A exigência de DIFAL do optante do Simples foi julgada inconstitucional (ADI 5469): a cobrança não tinha previsão constitucional (2016–2021) e a cláusula nona do Convênio ICMS 93/2015 foi afastada. Para o período posterior, a LC 214/2025 não traz regra expressa para o Simples e o tema segue pendente de regulamentação. Orientação: suspender recolhimento de DIFAL pelo Simples (com contencioso aberto) e manter cadastro SEFAZ de destino para eventual exigência futura com base em lei complementar nova.',
    fundamentacao_normativa:
      'ADI 5469 (STF); Convênio ICMS 93/2015, cláusula nona; LC 214/2025 (silêncio sobre DIFAL do Simples).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Médio',
    prioridade: 'P1',
    acao_necessaria:
      'Suspender recolhimento de DIFAL pelo Simples com contencioso aberto e monitorar regulamentação pós-2022.',
    area_responsavel: 'Jurídico',
    prazo: '2026',
    observacoes_lacunas: 'Regulação do DIFAL pós-2022 para optantes do Simples ainda indefinida.',
  },
  {
    id_caso: 'RT-014',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Serviços',
    titulo: 'Crédito do Simples nas compras de serviços com alíquota reduzida de referência',
    situacao:
      'Prestador de serviços do Simples Nacional compra serviços de TI, limpeza e energia e questiona se essas compras geram crédito de IBS/CBS para o optante.',
    questao_central:
      'Compras de serviços e energia pelo optante do Simples geram crédito de IBS/CBS e em que percentual?',
    tratamento_entendimento:
      'O crédito do optante do Simples recai sobre as compras (mercadorias e serviços) e é limitado a 50% do imposto destacado (art. 141 da LC 214/2025) — quando não destaca o imposto na venda. Compras com alíquota reduzida de referência (energia elétrica, água, esgoto) seguem a limitação da alíquota reduzida: o crédito é calculado sobre a alíquota reduzida, não a cheia. Para o prestador de serviços, o crédito é pequeno; vale mais a pena a comparação com o Lucro Presumido (presunção de 32% para serviços encarece o regime).',
    fundamentacao_normativa:
      'LC 214/2025, art. 141 (crédito do Simples), art. 48-A (alíquota reduzida de referência).',
    impacto: 'Baixo',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Mapear compras de serviços/energia e estimar o crédito de 50% do optante do Simples.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Percentual do crédito do Simples (50%) pode ser ajustado por lei complementar futura.',
  },
  {
    id_caso: 'RT-015',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Simples Nacional — sublimite e emissão de NF-e com IBS/CBS destacado (2027)',
    situacao:
      'Comerciante do Simples acima do sublimite de ICMS (R$ 3,6 mi) questiona se, estando acima do sublimite, passa a recolher IBS/CBS por fora com crédito integral do cliente B2B.',
    questao_central:
      'Acima do sublimite, o optante do Simples recolhe IBS/CBS por fora com crédito integral do cliente B2B?',
    tratamento_entendimento:
      'O sublimite do Simples vale, na transição, para ICMS/ISS — não para IBS/CBS. O IBS/CBS do optante do Simples segue no DAS durante toda a transição (até 2032), com destaque opcional nas notas. Acima do sublimite, o contribuinte já recolhe ICMS/ISS por fora, mas o IBS/CBS continua no DAS. A partir de 2033 o optante fica sujeito ao IBS/CBS comum (fora do DAS), com destaque obrigatório e crédito integral ao cliente B2B — planejar a migração de regime desde 2030.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 140 e 141 (Simples na transição); E.C. 132/2023, ADCT, art. 25 (transição).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Planejar desde 2030 a migração do Simples para regime comum no fim da transição (2033).',
    area_responsavel: 'Fiscal',
    prazo: '2030',
    observacoes_lacunas:
      'Detalhamento do tratamento do Simples em 2033 depende de regulamentação futura.',
  },
  {
    id_caso: 'RT-016',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS, IPI',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Redução gradual do IPI x IBS/CBS — convivência na transição industrial',
    situacao:
      'Indústria do Lucro Real questiona a convivência do IPI com o IBS/CBS na transição: como fica a alíquota do IPI com o IBS/CBS entrando e como tratar o crédito de IPI remanescente?',
    questao_central:
      'Como fica o IPI na transição do IBS/CBS e como tratar os créditos de IPI remanescentes?',
    tratamento_entendimento:
      'O IPI tem redução gradual: em 2027 cai quase a zero nas operações com alíquota cheia (mantido para ZFM e áreas com incentivo), e o IBS/CBS entra com alíquota cheia. Os créditos de IPI remanescentes continuam a ser aproveitados na apuração do IPI próprio e podem ser mantidos para compensação com a redução do IPI na venda (o IPI não extingue a compensação de créditos). Planejar preço com o efeito combinado: redução do IPI (economia) menos entrada do IBS/CBS (custo). Simular o efeito líquido por produto.',
    fundamentacao_normativa:
      'E.C. 132/2023, ADCT, art. 25, § 1º, II (redução do IPI); LC 214/2025, art. 381 e ss. (transição IPI); ZFM: ADCT art. 99.',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Alto',
    prioridade: 'P1',
    acao_necessaria:
      'Simular preço com efeito combinado IPI x IBS/CBS por produto e planejar gestão de créditos de IPI.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Alíquotas de referência do IBS/CBS de 2027 ainda serão fixadas pelo Senado/Comitê.',
  },
  {
    id_caso: 'RT-017',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Comércio',
    titulo: 'Lucro Presumido não cumpre requisitos para crédito integral (regime geral)',
    situacao:
      'Comerciante do Lucro Presumido questiona se pode aproveitar crédito de IBS/CBS sobre compras e se o regime não-cumulativo do IBS/CBS vale para o Presumido.',
    questao_central:
      'O Lucro Presumido aproveita crédito de IBS/CBS sobre compras no regime não-cumulativo?',
    tratamento_entendimento:
      'O IBS/CBS é não-cumulativo para todos os contribuintes e contribuintes-alvo (art. 43 da LC 214/2025), inclusive o Lucro Presumido — a exceção é o Simples Nacional (crédito de 50%) e o MEI (sem crédito). O Presumido aproveita crédito integral sobre compras de bens e serviços essenciais, incluindo energia elétrica das unidades de comercialização. Diferença do Lucro Real: o Presumido não tem créditos de PIS/Cofins no regime atual (é cumulativo), então o crédito de IBS/CBS é ganho novo — mapear todas as compras elegíveis desde 2027.',
    fundamentacao_normativa: 'LC 214/2025, art. 43 (não-cumulatividade), arts. 45 a 60 (créditos).',
    impacto: 'Alto',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Mapear compras elegíveis de crédito de IBS/CBS desde 2027 (ganho novo do Lucro Presumido).',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Confirmar se haverá regra de transição para créditos de PIS/Cofins do Presumido.',
  },
  {
    id_caso: 'RT-018',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'PIS/Cofins',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Saúde',
    titulo: 'Créditos de PIS/Cofins do PERSE — benefício encerrado e contencioso em curso',
    situacao:
      'Empresa do setor de saúde no Lucro Presumido aproveitava créditos de PIS/Cofins pelo PERSE (Regime Especial para setores impactados pela pandemia) e questiona a continuidade do regime após o encerramento em abril/2025.',
    questao_central:
      'O PERSE foi encerrado em abril/2025 e os créditos de PIS/Cofins aproveitados podem ser cobrados pela RFB?',
    tratamento_entendimento:
      'A Receita encerrou os benefícios do PERSE em abril/2025 (limite fiscal de R$ 15 bi atingido) e a validade desse fim antecipado segue em julgamento no STJ (Tema 1.483). Orientação: manter contencioso aberto (impugnação administrativa ou mandado de segurança) para preservar o direito aos benefícios concedidos antes do encerramento; paralelamente, reavaliar a precificação sem o benefício e monitorar a decisão do STJ. O IBS/CBS não substitui o PERSE (que era benefício de PIS/Cofins), então o impacto é permanente.',
    fundamentacao_normativa:
      'Lei 14.148/2021 (PERSE); Portaria ME 718/2024 (limite de R$ 15 bi); STJ, Tema 1.483 (julgamento em curso).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Médio',
    prioridade: 'P1',
    acao_necessaria:
      'Manter contencioso do PERSE aberto e reavaliar precificação sem o benefício de PIS/Cofins.',
    area_responsavel: 'Jurídico',
    prazo: '2025',
    observacoes_lacunas:
      'Decisão do STJ (Tema 1.483) pode reabrir o regime para 2025–2026 — monitorar.',
  },
  {
    id_caso: 'RT-019',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Serviços',
    titulo: 'Prestador de serviços do Presumido com crédito de IBS/CBS sobre despesas essenciais',
    situacao:
      'Prestador de serviços do Lucro Presumido (consultoria) questiona quais despesas de suporte geram crédito de IBS/CBS (limpeza, TI, energia elétrica das unidades, aluguéis).',
    questao_central: 'Quais despesas de suporte do prestador de serviços geram crédito de IBS/CBS?',
    tratamento_entendimento:
      'Geram crédito integral: energia elétrica (unidades de prestação), aluguéis de imóveis/máquinas, serviços de limpeza/manutenção/segurança, TI e comunicação. Bens imóveis e material de uso e consumo não geram crédito (vedação do art. 49, VII), salvo energia elétrica e aluguéis. Mapear as despesas contábeis e cruzar com as notas fiscais de 2027 para o crédito de IBS/CBS (teste de 6 meses em 2026).',
    fundamentacao_normativa:
      'LC 214/2025, arts. 45 a 49 (créditos e vedações); E.C. 132/2023, art. 156-A, § 1º, VIII.',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Mapear despesas de suporte e cruzar com NFs para crédito de IBS/CBS (teste 2026).',
    area_responsavel: 'Fiscal',
    prazo: '2026',
    observacoes_lacunas: 'Lista de serviços com crédito integral ainda depende de regulamentação.',
  },
  {
    id_caso: 'RT-020',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Compra de bens do ativo imobilizado',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Transporte',
    titulo: 'Crédito de IBS/CBS sobre veículos de carga e bens do ativo no Presumido',
    situacao:
      'Transportadora do Lucro Presumido compra caminhões e questiona o crédito de IBS/CBS sobre veículos de carga e bens do ativo (com/sem vedação).',
    questao_central:
      'Veículos de carga e bens do ativo imobilizado da transportadora geram crédito de IBS/CBS?',
    tratamento_entendimento:
      'Veículos de carga (caminhões, perua/van de carga) geram crédito integral de IBS/CBS (o transporte de cargas é atividade essencial). Bens imóveis e material de uso e consumo não geram crédito (vedação), salvo energia elétrica e aluguéis. Veículos de passageiros para fins administrativos são vedados. A apropriação é integral no mês da aquisição (não há fração como no ICMS).',
    fundamentacao_normativa:
      'LC 214/2025, art. 47 (momento do crédito), art. 49 (vedações); E.C. 132/2023, art. 156-A, § 1º, VIII.',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Classificar imobilizado (veículos de carga x administrativos) para o crédito de IBS/CBS.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Confirmar se veículos de passageiros para fins operacionais (viagens de vendas) geram crédito.',
  },
  {
    id_caso: 'RT-021',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'MEI',
    setor: 'Comércio',
    titulo: 'MEI — vedação de crédito e o tratamento do IBS/CBS no regime',
    situacao:
      'MEI questiona se o microempreendedor individual aproveita crédito de IBS/CBS nas compras e como fica a nota fiscal para o cliente B2B.',
    questao_central:
      'O MEI aproveita crédito de IBS/CBS nas compras e pode destacar o imposto na nota?',
    tratamento_entendimento:
      'O MEI NÃO aproveita crédito de IBS/CBS nas compras (art. 145 da LC 214/2025) e recolhe valor fixo mensal (DAS-MEI) que já embute o IBS/CBS. Na nota fiscal, o MEI não destaca IBS/CBS, e o cliente B2B não aproveita crédito — mas a carga do MEI é fixa e vantajosa, então o regime continua sendo o melhor para quem se enquadra. Clientes B2B grandes podem migrar de fornecedor MEI para não-MEI: precificar o "custo de crédito perdido" do cliente.',
    fundamentacao_normativa: 'LC 214/2025, art. 145 (MEI); LC 123/2006 (DAS-MEI).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Informar clientes B2B sobre a perda de crédito ao comprar de MEI e precificar a diferença.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Valor fixo do IBS/CBS no DAS-MEI depende de regulamentação do Comitê.',
  },
  {
    id_caso: 'RT-022',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'MEI',
    setor: 'Comércio',
    titulo: 'MEI que ultrapassa o limite de faturamento — efeitos no IBS/CBS na transição',
    situacao:
      'MEI que ultrapassa R$ 81 mil de faturamento questiona o desenquadramento e o recolhimento de IBS/CBS por fora do DAS-MEI.',
    questao_central:
      'MEI que ultrapassa o limite de faturamento recolhe IBS/CBS por fora e como funciona o desenquadramento?',
    tratamento_entendimento:
      'MEI que ultrapassa o limite de R$ 81 mil é desenquadrado e passa a tributação do Simples Nacional (Anexo aplicável), com IBS/CBS no DAS do Simples (não por fora), com destaque opcional nas notas e crédito de 50% nas compras. Ultrassar o limite em até 20% não gera desenquadramento no próprio ano (regra do art. 30, § 3º da LC 123/2006), mas o excesso é recolhido no ano seguinte. Planejar a migração MEI → Simples com simulação comparativa de carga.',
    fundamentacao_normativa:
      'LC 123/2006, art. 30 e 31 (excesso e desenquadramento); LC 214/2025, arts. 140/141 e 145 (Simples e MEI).',
    impacto: 'Baixo',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria: 'Planejar desenquadramento MEI → Simples com simulação comparativa de carga.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Regras de transição MEI → Simples podem ser detalhadas pelo Comitê.',
  },
  {
    id_caso: 'RT-023',
    bloco_tematico: 'Split Payment',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Distribuição',
    titulo: 'Split payment no Presumido — antecipação de recolhimento e ajuste de caixa',
    situacao:
      'Distribuidora do Lucro Presumido vende a prazo e questiona o efeito do split payment no caixa e na apuração do Presumido (base de cálculo do imposto de renda).',
    questao_central:
      'Como o split payment afeta o caixa e a base de cálculo do Lucro Presumido (base presumida)?',
    tratamento_entendimento:
      'O split payment antecipa o recolhimento do IBS/CBS no pagamento da NF (liquidação financeira), sem alterar a base de cálculo do Lucro Presumido (que segue a receita bruta). O caixa sofre antecipação do valor do IBS/CBS da receita a prazo. Estratégias: antecipar créditos a ressarcir (art. 31 da LC 214/2025 — ressarcimento em até 30 dias), renegociar prazos e reavaliar preços. A base de cálculo do IRPJ/CSLL não muda (a receita bruta permanece a mesma).',
    fundamentacao_normativa:
      'LC 214/2025, arts. 30 a 34 (split payment e ressarcimento); Decreto 9.580/2018 (Lucro Presumido).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Médio',
    prioridade: 'P1',
    acao_necessaria:
      'Simular fluxo de caixa com split payment e usar ressarcimento de créditos em 30 dias.',
    area_responsavel: 'Financeiro',
    prazo: '2027',
    observacoes_lacunas:
      'Regras de ressarcimento podem mudar em regulamentação futura — monitorar.',
  },
  {
    id_caso: 'RT-024',
    bloco_tematico: 'Split Payment',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Serviços',
    titulo: 'Split payment no Simples Nacional — antecipação e regularização de saldo',
    situacao:
      'Prestador de serviços do Simples Nacional vende a prazo e questiona se o recolhimento antecipado (split payment) substitui o DAS mensal e como regularizar.',
    questao_central:
      'O split payment substitui o DAS do Simples e como regularizar saldo credor/devedor no período?',
    tratamento_entendimento:
      'No Simples, o split payment NÃO substitui o DAS: o imposto retido na liquidação financeira é do IBS/CBS destacado na nota (e não do DAS). O DAS continua sendo recolhido normalmente, e o IBS/CBS retido a mais é compensável nos meses seguintes (ou ressarcível). Manter controle de retido vs. DAS devido e usar a compensação para evitar caixa negativo. Simular o efeito no caixa antes de 2027.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 30 a 34 e 140/141 (Simples na transição); LC 123/2006 (DAS).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Controlar IBS/CBS retido vs. DAS devido e compensar saldos nos meses seguintes.',
    area_responsavel: 'Financeiro',
    prazo: '2027',
    observacoes_lacunas:
      'Mecânica de compensação do Simples no split ainda depende de regulamentação.',
  },
  {
    id_caso: 'RT-025',
    bloco_tematico: 'Split Payment',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Distribuição',
    titulo: 'Adquirinte obrigado a reter IBS/CBS — conciliação de retenções na compra',
    situacao:
      'Adquirente do Lucro Real que compra de fornecedores incluídos no split payment (obrigação de reter) questiona a mecânica de retenção, o crédito e a conciliação entre notas e pagamentos.',
    questao_central:
      'Como funciona a obrigação de reter IBS/CBS do adquirente e como conciliar as retenções com o crédito fiscal?',
    tratamento_entendimento:
      'Quando o adquirente é o obrigado a reter (lista do Anexo XXVIII da LC 214/2025), o imposto retido é encaminhado direto ao Fisco e o adquirente aproveita o crédito do IBS/CBS normalmente (o valor retido gera crédito ao adquirente). Conciliar retenção x crédito exige controle por nota fiscal (valor do imposto destacado) e por pagamento (data da liquidação). Manter relatório de retenções por fornecedor e comparar com os créditos apurados na EFD.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 30 a 34 (split payment); Anexo XXVIII (lista de obrigados a reter).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Alto',
    prioridade: 'P2',
    acao_necessaria:
      'Implantar controle de retenções por fornecedor e conciliar retenções x créditos na EFD.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Lista final de obrigados a reter ainda depende de regulamentação.',
  },
  {
    id_caso: 'RT-026',
    bloco_tematico: 'Split Payment',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Real',
    setor: 'Serviços',
    titulo: 'Split payment em serviços contínuos (faturamento mensal recorrente)',
    situacao:
      'Prestador de serviços contínuos do Lucro Real (contratos mensais recorrentes) questiona o momento da retenção no split payment (nota mensal x pagamento atrasado) e o efeito no caixa.',
    questao_central:
      'Quando incide a retenção no split payment em serviços contínuos (nota mensal, pagamento atrasado)?',
    tratamento_entendimento:
      'A retenção ocorre na liquidação financeira (pagamento da NF), não na emissão da nota — serviços com faturamento mensal e pagamento a 30 dias têm o imposto retido 30 dias depois da emissão. O caixa sofre o efeito no mês do pagamento, não no da competência. Manter controle por competência x caixa e usar a apuração periódica (art. 33 da LC 214/2025) para regularizar diferenças de competência.',
    fundamentacao_normativa:
      'LC 214/2025, art. 30 (liquidação financeira) e art. 33 (apuração periódica).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Controlar retenções por competência x caixa e usar a apuração periódica para regularizar.',
    area_responsavel: 'Financeiro',
    prazo: '2027',
    observacoes_lacunas: 'Aguardar regulamentação de competência x caixa no split payment.',
  },
  {
    id_caso: 'RT-027',
    bloco_tematico: 'Split Payment',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Ressarcimento de saldo credor de IBS/CBS com split payment (prazo de 30 dias)',
    situacao:
      'Indústria do Lucro Real com alto volume de compras e vendas com split payment questiona o prazo de ressarcimento do saldo credor e o procedimento.',
    questao_central:
      'Qual o prazo de ressarcimento do saldo credor de IBS/CBS no regime regular e como pedir o ressarcimento?',
    tratamento_entendimento:
      'No regime regular, o saldo credor de IBS/CBS é ressarcido em até 30 dias a partir da apuração (art. 31 da LC 214/2025), mediante declaração fiscal (EFD adaptada) que evidencie o saldo. Diferença do PIS/Cofins (que exige pedido de restituição/ressarcimento com PER/DCOMP): o IBS/CBS tem ciclo rápido e automático, mas a declaração fiscal precisa estar correta — erros de lançamento atrasam o ressarcimento. Manter conciliação mensal rigorosa entre notas, apuração e declaração.',
    fundamentacao_normativa:
      'LC 214/2025, art. 31 (ressarcimento em 30 dias); obrigações acessórias (art. 125 e ss.).',
    impacto: 'Alto',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Implantar conciliação mensal rigorosa para ressarcimento de saldo credor em 30 dias.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Formato final da declaração do IBS/CBS ainda depende de regulamentação da RFB.',
  },
  {
    id_caso: 'RT-028',
    bloco_tematico: 'Exportação',
    tributos_afetados: 'IBS/CBS, IPI',
    tipo_operacao: 'Exportação de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Exportação com desoneração plena de IBS/CBS e manutenção de créditos',
    situacao:
      'Exportador do Lucro Real questiona a desoneração da exportação (imunidade) e a manutenção dos créditos de IBS/CBS sobre insumos exportados — e o tratamento dos créditos acumulados de PIS/Cofins/ICMS anteriores.',
    questao_central:
      'A exportação é imune ao IBS/CBS e os créditos sobre insumos exportados são mantidos e ressarcíveis?',
    tratamento_entendimento:
      'A exportação de bens e serviços é imune ao IBS/CBS (E.C. 132/2023, art. 149-A, § 5º) e os créditos sobre insumos são MANTIDOS e ressarcíveis (art. 49 da LC 214/2025). Créditos acumulados de PIS/Cofins (antes da exportação) seguem o regime antigo (levanta-mento por PER/DCOMP). O novo crédito de IBS/CBS é ressarcido no ciclo rápido do art. 31 (30 dias). Manter controle separado: créditos de PIS/Cofins (regime antigo) e créditos de IBS/CBS (novo ciclo).',
    fundamentacao_normativa:
      'E.C. 132/2023, art. 149-A, § 5º (imunidade da exportação); LC 214/2025, arts. 49 e 31 (créditos e ressarcimento).',
    impacto: 'Alto',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Controlar separadamente créditos de PIS/Cofins (regime antigo) e de IBS/CBS (novo ciclo de ressarcimento).',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Forma de ressarcimento dos créditos ligados à exportação ainda em regulamentação.',
  },
  {
    id_caso: 'RT-029',
    bloco_tematico: 'Exportação',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Exportação de serviços',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Serviços',
    titulo: 'Exportação de serviços — imunidade do IBS/CBS e requisitos de comprovacao',
    situacao:
      'Prestador de serviços do Lucro Presumido exporta serviços (consultoria remota) e questiona a imunidade do IBS/CBS e os requisitos de comprovação (ingresso de divisas).',
    questao_central:
      'A exportação de serviços é imune ao IBS/CBS e quais os requisitos de comprovação (divisas, contrato)?',
    tratamento_entendimento:
      'A exportação de serviços é imune ao IBS/CBS quando o pagamento se realiza em moeda estrangeira e o resultado se verifica em país estrangeiro (regra herdeira da PIS/Cofins — art. 49, § 1º da LC 214/2025). Requisitos: contrato de prestação, ingresso de divisas (conta no exterior ou conta de não-residente) e documentação de resultado no exterior. Créditos sobre insumos são mantidos e ressarcíveis. Diferença do PIS/Cofins: a imunidade do IBS/CBS é mais ampla (inclui arrendamento e licenciamento? monitorar regulamentação).',
    fundamentacao_normativa:
      'E.C. 132/2023, art. 149-A, § 5º; LC 214/2025, art. 49, § 1º (requisitos de exportação de serviços).',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Documentar contrato, ingresso de divisas e resultado no exterior para a imunidade do IBS/CBS.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Escopo da imunidade da exportação de serviços (licenciamento, royalties) ainda em discussão.',
  },
  {
    id_caso: 'RT-030',
    bloco_tematico: 'Exportação',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Exportação de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Exportação pelo Simples Nacional — imunidade do IBS/CBS e crédito do optante',
    situacao:
      'Optante do Simples Nacional exporta e questiona a imunidade do IBS/CBS na exportação e o aproveitamento do crédito de 50% das compras.',
    questao_central:
      'A exportação do optante do Simples é imune ao IBS/CBS e o crédito de 50% das compras é mantido?',
    tratamento_entendimento:
      'A imunidade da exportação alcança o optante do Simples: as receitas de exportação não sofrem IBS/CBS e os créditos de 50% das compras vinculados à exportação são ressarcíveis (art. 141, § 3º da LC 214/2025). Manter controle de vendas por destino (exportação x interna) e o percentual de compras vinculadas. O sublimite de ICMS/ISS não muda o tratamento do IBS/CBS na exportação (que segue imune).',
    fundamentacao_normativa:
      'E.C. 132/2023, art. 149-A, § 5º; LC 214/2025, art. 141, §§ 3º/4º (exportação pelo Simples).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Controlar vendas por destino (exportação x interna) e vincular compras ao crédito ressarcível.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Mecânica de ressarcimento do crédito do Simples na exportação depende de regulamentação.',
  },
  {
    id_caso: 'RT-031',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Real',
    setor: 'Saúde',
    titulo: 'Setor de saúde no Lucro Real — alíquota reduzida de referência e créditos',
    situacao:
      'Operador de saúde do Lucro Real (clínica/hospital) questiona o tratamento do setor no IBS/CBS (alíquota reduzida de referência do art. 48-A? redução de 60% do art. 122?) e os créditos.',
    questao_central:
      'O setor de saúde tem alíquota reduzida de referência no IBS/CBS e como ficam os créditos das compras?',
    tratamento_entendimento:
      'O setor de saúde tem redução de 60% das alíquotas do IBS/CBS (art. 122 da LC 214/2025 — serviços de assistência à saúde, planos e medicamentos), mas a redução é compensada pela vedação de créditos: o contribuinte NÃO aproveita crédito nas compras e o imposto destaque não é creditável ao cliente. Fazer simulação setorial: economia da redução de 60% menos a perda de crédito nas compras e no cliente. Se a perda de crédito superar a economia, avaliar renúncia da redução (art. 122, § único permite optar pelo regime geral, com créditos).',
    fundamentacao_normativa:
      'LC 214/2025, art. 122 (redução de 60% — saúde), art. 48-A (alíquota reduzida de referência).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Alto',
    prioridade: 'P1',
    acao_necessaria:
      'Simular redução de 60% x perda de créditos e avaliar renúncia do benefício (regime geral com créditos).',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Lista de serviços de saúde elegíveis à redução ainda em regulamentação.',
  },
  {
    id_caso: 'RT-032',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Educação',
    titulo: 'Setor de educação no Presumido — redução de 60% e vedação de créditos',
    situacao:
      'Instituição de ensino do Lucro Presumido questiona a redução de 60% das alíquotas do IBS/CBS e a vedação de crédito nas compras e para o cliente.',
    questao_central:
      'O setor de educação tem redução de 60% do IBS/CBS e como fica a vedação de créditos para a instituição e o cliente?',
    tratamento_entendimento:
      'A educação tem redução de 60% das alíquotas (art. 122 da LC 214/2025), com vedação de crédito nas compras e no cliente (o imposto destacado não é creditável). Fazer simulação: economia da redução menos a perda de crédito nas compras (aluguéis, TI, energia) e o custo para o cliente B2B (que perde crédito). O art. 122 permite renunciar à redução e adotar o regime geral com créditos — avaliar por simulação.',
    fundamentacao_normativa:
      'LC 214/2025, art. 122 (redução de 60% — educação); art. 49 (vedações, quando aplicável).',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Simular redução de 60% x perda de créditos e avaliar renúncia do benefício (regime geral).',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Contorno do benefício (cursos elegíveis, ead, presencial) ainda em regulamentação.',
  },
  {
    id_caso: 'RT-033',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Agro',
    titulo: 'Agroindústria — alíquota reduzida de referência para insumos agropecuários',
    situacao:
      'Agroindústria do Lucro Real compra insumos agropecuários (fertilizantes, defensivos, sementes) com alíquota reduzida de referência (art. 48-A da LC 214/2025) e questiona o crédito resultante.',
    questao_central:
      'Compras de insumos agropecuários com alíquota reduzida de referência geram crédito integral ou parcial?',
    tratamento_entendimento:
      'Fertilizantes, defensivos e sementes têm alíquota reduzida de referência (40% da cheia), e o crédito do adquirente é calculado sobre a alíquota reduzida — o adquirente NÃO aproveita crédito integral, e a diferença (cheia − reduzida) é custo. Estratégias: renegociar preço com o fornecedor (o fornecedor também tem carga reduzida), pedir ressarcimento pela diferença via programa específico (monitorar regulamentação do setor) e reavaliar fornecedores com tributação cheia.',
    fundamentacao_normativa:
      'LC 214/2025, art. 48-A (alíquota reduzida de referência — insumos agropecuários); E.C. 132/2023, art. 156-A, § 1º, VIII.',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Renegociar preço de insumos agropecuários (fornecedor com carga reduzida) e mapear a perda de crédito.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Percentual da alíquota reduzida de referência (40%?) ainda pode ser ajustado.',
  },
  {
    id_caso: 'RT-034',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Agro',
    titulo: 'Produtor rural pessoa física — tratamento no IBS/CBS e crédito do comprador',
    situacao:
      'Produtor rural pessoa física (sem CNPJ) vende para agroindústria e questiona o tratamento no IBS/CBS (contribuinte? não-contribuinte?) e o crédito do comprador.',
    questao_central:
      'O produtor rural pessoa física é contribuinte do IBS/CBS e o comprador aproveita crédito?',
    tratamento_entendimento:
      'O produtor rural pessoa física é contribuinte do IBS/CBS quando inscrito e emite documento fiscal eletrônico (art. 43 da LC 214/2025). O comprador (agroindústria) aproveita crédito integral quando a operação gera direito ao crédito e o produtor é contribuinte regular. Operações com produtor rural PF sem inscrição podem gerar vedação de crédito — incentivar a inscrição e a emissão de NF-e. Monitorar regulamentação do crédito sobre aquisição de produtor PF.',
    fundamentacao_normativa: 'LC 214/2025, art. 43 (contribuintes), arts. 45 e ss. (créditos).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Incentivar inscrição e emissão de NF-e pelo produtor rural PF para preservar o crédito do comprador.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Crédito sobre aquisição de produtor rural PF ainda depende de regulamentação.',
  },
  {
    id_caso: 'RT-035',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Agro',
    titulo: 'Comércio varejista de insumos agropecuários — alíquota reduzida de referência',
    situacao:
      'Varejista de insumos agropecuários (Lucro Real) compra de indústria com alíquota reduzida de referência e vende para produtor rural, questionando o crédito e o preço.',
    questao_central:
      'Varejista de insumos agropecuários aproveita crédito sobre a compra com alíquota reduzida de referência?',
    tratamento_entendimento:
      'O varejista aproveita crédito sobre a alíquota reduzida (não integral), e a diferença é custo. Como o varejista vende para produtor rural (que também é adquirente com alíquota reduzida), a carga efetiva da cadeia é reduzida, e a margem do varejista pode ser ajustada. Simular a cadeia completa (indústria → varejo → produtor) para precificar. Considerar fornecedores fora da lista de reduzidos quando o crédito integral compensa o preço.',
    fundamentacao_normativa:
      'LC 214/2025, art. 48-A (alíquota reduzida de referência); arts. 45 e ss. (créditos).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Simular cadeia completa de insumos agropecuários e ajustar margem e mix de fornecedores.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Percentual da alíquota reduzida de referência ainda pode ser ajustado pelo Senado.',
  },
  {
    id_caso: 'RT-036',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Real',
    setor: 'Serviços',
    titulo: 'Locação de bens móveis — sujeição ao IBS/CBS e crédito do locador',
    situacao:
      'Empresa de locação de bens móveis (Lucro Real) questiona se a locação é sujeita ao IBS/CBS e se as compras de bens para locação geram crédito.',
    questao_central:
      'A locação de bens móveis sofre IBS/CBS e as compras de bens para locação geram crédito?',
    tratamento_entendimento:
      'A locação de bens móveis é tributada pelo IBS/CBS (art. 3º da LC 214/2025 — operações com bens materiais, incluindo a cessão onerosa). As compras de bens destinados à locação geram crédito integral (bens do ativo vinculado à atividade, não vedados). Diferença do PIS/Cofins: a locação de bens móveis já era tributada pela CBS; a inovação é o IBS sobre a locação (que antes era de ISS municipal). Ajustar precificação (entrada do IBS na locação) e cadastro fiscal.',
    fundamentacao_normativa: 'LC 214/2025, art. 3º (fato gerador), arts. 45 e ss. (créditos).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Ajustar precificação da locação (entrada do IBS) e mapear crédito das compras de bens para locação.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Transição ISS → IBS na locação municipal pode variar por município.',
  },
  {
    id_caso: 'RT-037',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Real',
    setor: 'Tecnologia',
    titulo: 'Serviços de TI e software — tratamento do IBS/CBS e créditos de insumos',
    situacao:
      'Empresa de tecnologia (SaaS, desenvolvimento) do Lucro Real questiona o tratamento do IBS/CBS sobre software/SaaS e os créditos de insumos (nuvem, hardware, TI de suporte).',
    questao_central:
      'Software/SaaS sofre IBS/CBS e as compras de nuvem e hardware geram crédito integral?',
    tratamento_entendimento:
      'Software/SaaS é tributado pelo IBS/CBS como serviço (alíquota cheia, sem redução setorial). Compras de nuvem, hardware e serviços de TI de suporte geram crédito integral (essenciais à atividade). Diferença do regime atual: ISS municipal substituído gradualmente pelo IBS; o ISS nas transações de software (redução por lei municipal) desaparece na transição. Reavaliar precificação (entrada do IBS/CBS sobre receita de SaaS) e mapear créditos.',
    fundamentacao_normativa:
      'LC 214/2025, art. 3º (fato gerador), arts. 45 e ss. (créditos); E.C. 132/2023, ADCT, art. 13 (transição do ISS).',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Reavaliar precificação de SaaS com o IBS/CBS e mapear créditos de nuvem/hardware/TI.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Transição ISS → IBS pode variar por município (percentual de desoneração municipal).',
  },
  {
    id_caso: 'RT-038',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Construção Civil',
    titulo: 'Construção civil no Simples — incorporação imobiliária e crédito de insumos',
    situacao:
      'Construtora do Simples Nacional questiona o tratamento da incorporação imobiliária no IBS/CBS (crédito sobre insumos da obra, alíquota reduzida de referência) e a escolha de regime.',
    questao_central:
      'Incorporação imobiliária pelo Simples aproveita crédito de IBS/CBS sobre insumos da obra?',
    tratamento_entendimento:
      'Optantes do Simples aproveitam crédito de 50% das compras (art. 141), incluindo insumos da obra — mas a construção civil tem regra específica: a redução de 60% das alíquotas (art. 122 da LC 214/2025) vem com vedação de créditos (o contribuinte não aproveita crédito e o cliente não pega crédito). Avaliar: redução de 60% com vedação x regime geral com crédito de 50% (Simples). Para obras com muitos insumos com crédito integral, o regime geral pode ser melhor — simular por empreendimento.',
    fundamentacao_normativa:
      'LC 214/2025, art. 122 (redução de 60% — construção), art. 141 (crédito do Simples).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Alto',
    prioridade: 'P1',
    acao_necessaria:
      'Simular redução de 60% x regime geral (crédito de 50%) por empreendimento imobiliário.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Contorno da redução de 60% da construção civil ainda em regulamentação.',
  },
  {
    id_caso: 'RT-039',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Construção Civil',
    titulo: 'Construção civil no Lucro Real — incorporação, crédito de insumos e IPTU',
    situacao:
      'Construtora do Lucro Real questiona a incorporação imobiliária no IBS/CBS (crédito de insumos, venda da unidade pronta, IPTU x IBS) e a escolha de regime.',
    questao_central:
      'Incorporação imobiliária no Lucro Real aproveita crédito integral de IBS/CBS sobre insumos da obra?',
    tratamento_entendimento:
      'No Lucro Real, a incorporação imobiliária aproveita crédito integral de IBS/CBS sobre insumos da obra (materiais, serviços de engenharia, máquinas), e a venda da unidade sofre IBS/CBS cheia. A redução de 60% (art. 122) com vedação de créditos pode ser melhor quando a margem é baixa e os créditos de insumos são pequenos — simular por empreendimento. O IPTU permanece municipal (não é substituído pelo IBS), e o crédito de IBS/CBS sobre a venda da unidade é creditável ao adquirente (PF não aproveita).',
    fundamentacao_normativa:
      'LC 214/2025, art. 122 (redução de 60% — construção), arts. 45 e ss. (créditos).',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Alto',
    prioridade: 'P2',
    acao_necessaria:
      'Simular redução de 60% x regime geral por empreendimento e mapear créditos de insumos.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Regras de crédito sobre aquisição de imóvel novo por PF ainda em regulamentação.',
  },
  {
    id_caso: 'RT-040',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Bares e Restaurantes',
    titulo: 'Bares e restaurantes — cesta básica (alíquota zero) e bebidas (alíquota cheia)',
    situacao:
      'Restaurante do Lucro Presumido vende refeições (insumos com cesta básica a zero) e bebidas (alíquota cheia) e questiona o tratamento dos créditos e o preço final.',
    questao_central:
      'Como tratar créditos de IBS/CBS em restaurante que vende produtos da cesta básica (zero) e bebidas (cheia)?',
    tratamento_entendimento:
      'A venda de refeições sofre IBS/CBS cheia (o benefício da cesta básica é sobre o produto, não sobre a refeição). Créditos: compras de insumos da cesta básica têm crédito a zero (alíquota zero) e compras de bebidas geram crédito integral (alíquota cheia) — a composição do crédito depende do mix de compras. Simular com o mix real do restaurante e reavaliar precificação (bebidas oneram mais o IBS/CBS na cadeia).',
    fundamentacao_normativa:
      'E.C. 132/2023, art. 156-A, § 1º, I (cesta básica a zero); LC 214/2025, arts. 45 e ss. (créditos).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Simular crédito pelo mix real de compras (cesta básica a zero x bebidas cheia) e reavaliar preços.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Lista da cesta básica nacional ainda em regulamentação do Senado.',
  },
  {
    id_caso: 'RT-041',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Comércio',
    titulo: 'Comércio varejista de cesta básica — alíquota zero e recolhimento do benefício',
    situacao:
      'Supermercado do Lucro Presumido vende cesta básica (alíquota zero) e demais produtos (cheia) e questiona o tratamento dos créditos (compras a zero não geram crédito? receita a zero não gera débito?).',
    questao_central:
      'Vendas de cesta básica a zero geram débito zero e as compras a zero não geram crédito — como conciliar o mix?',
    tratamento_entendimento:
      'Vendas de cesta básica têm IBS/CBS a zero (sem débito) e as compras de produtos da cesta têm crédito a zero (sem crédito) — o efeito é neutro no item da cesta. Demais produtos seguem cheia (débito e crédito integral). O mix do supermercado define a carga efetiva: quanto maior a cesta básica, menor a carga. Manter cadastro de produtos por classificação (cesta/reduzida/cheia) desde 2026 para a apuração de 2027.',
    fundamentacao_normativa:
      'E.C. 132/2023, art. 156-A, § 1º, I (cesta básica); LC 214/2025, arts. 45 e ss. (créditos).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Cadastrar produtos por classificação (cesta/reduzida/cheia) para a apuração de 2027.',
    area_responsavel: 'Fiscal',
    prazo: '2026',
    observacoes_lacunas: 'Lista da cesta básica nacional ainda em regulamentação.',
  },
  {
    id_caso: 'RT-042',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Indústria farmacêutica — alíquota reduzida de referência e crédito de insumos',
    situacao:
      'Indústria farmacêutica do Lucro Real compra insumos com alíquota reduzida de referência (medicamentos) e vende com redução de 60% (art. 122) — questiona o crédito e a precificação.',
    questao_central:
      'Indústria farmacêutica aproveita crédito sobre insumos com alíquota reduzida de referência e vende com redução de 60%?',
    tratamento_entendimento:
      'Medicamentos têm alíquota reduzida de referência (art. 48-A), e a indústria que adere à redução de 60% (art. 122) tem vedação de créditos — escolha entre: (i) alíquota reduzida de referência com crédito parcial; (ii) redução de 60% com vedação de créditos. Simular por linha de produto (genéricos x referência) e avaliar a renúncia do benefício (regime geral, alíquota cheia com crédito integral).',
    fundamentacao_normativa:
      'LC 214/2025, art. 48-A (alíquota reduzida de referência), art. 122 (redução de 60% — medicamentos).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Alto',
    prioridade: 'P1',
    acao_necessaria:
      'Simular por linha (genéricos x referência): alíquota reduzida x redução de 60% x regime geral.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Interação entre art. 48-A e art. 122 ainda em regulamentação.',
  },
  {
    id_caso: 'RT-043',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Indústria de alimentos — cesta básica a zero e insumos com crédito integral',
    situacao:
      'Indústria de alimentos do Lucro Real produz itens da cesta básica (saída a zero) com insumos tributados (entrada com crédito) — questiona o tratamento do saldo credor.',
    questao_central:
      'Produção de cesta básica com saída a zero e insumos com crédito gera saldo credor — como tratá-lo?',
    tratamento_entendimento:
      'A saída de cesta básica é a zero (sem débito), mas os insumos da produção geram crédito integral (alíquota cheia nas compras) — o saldo credor resultante é MANTIDO e ressarcível (art. 31 da LC 214/2025, ciclo de 30 dias). Diferença do PIS/Cofins (que exige PER/DCOMP para monofásicos/cesta): o ciclo do IBS/CBS é automático e rápido. Manter conciliação de saldo credor por linha de produto (cesta x demais) e declaração fiscal correta.',
    fundamentacao_normativa:
      'E.C. 132/2023, art. 156-A, § 1º, I (cesta básica); LC 214/2025, arts. 31 e 49 (ressarcimento e créditos).',
    impacto: 'Alto',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Conciliar saldo credor por linha de produto (cesta x demais) e manter declaração correta.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Forma de ressarcimento do saldo credor de cesta básica ainda em regulamentação.',
  },
  {
    id_caso: 'RT-044',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS, ICMS, ISS, PIS/Cofins',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Distribuição',
    titulo: 'Transição 2026–2033 — convivência de tributos e o esquema fiscal da NF-e',
    situacao:
      'Distribuidora do Lucro Real questiona a convivência de PIS/Cofins, ICMS, ISS, IPI e IBS/CBS na transição 2026–2033 e o impacto no emissor de NF-e e na EFD.',
    questao_central:
      'Como convivem PIS/Cofins, ICMS, ISS, IPI e IBS/CBS na transição e o que muda no emissor e na EFD?',
    tratamento_entendimento:
      'Na transição, os tributos antigos convivem com o IBS/CBS: 2026 = teste (IBS/CBS informativo); 2027 = IBS/CBS a 100% da alíquota de referência com teste; 2029 = redução de ICMS/ISS começa; 2033 = extinção completa de ICMS/ISS/PIS/Cofins/IPI (exceto ZFM). O emissor deve suportar destaque simultâneo (schema NF-e 10.0) e a EFD passa por versões transitórias. Planejar o cronograma de adaptação do sistema fiscal: 2026 (schema), 2027 (apuração real), 2029 (transição ICMS/ISS), 2033 (encerramento).',
    fundamentacao_normativa:
      'E.C. 132/2023, ADCT, art. 25 (cronograma); LC 214/2025, Anexo Único (transição), art. 125 (obrigações acessórias).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Alto',
    prioridade: 'P1',
    acao_necessaria:
      'Montar cronograma de adaptação do sistema fiscal (schema, apuração, EFD) para 2026–2033.',
    area_responsavel: 'TI',
    prazo: '2026',
    observacoes_lacunas: 'Versões transitórias da EFD ainda em elaboração pela RFB — monitorar.',
  },
  {
    id_caso: 'RT-045',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS, PIS/Cofins',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Comércio',
    titulo: 'Lucro Presumido na transição — presunção de 8%/32% com IBS/CBS na base',
    situacao:
      'Comerciante do Lucro Presumido questiona se a base de cálculo do IRPJ/CSLL (presunção de 8%) muda quando o IBS/CBS entra na receita e se o IBS/CBS destacado compõe a receita bruta.',
    questao_central:
      'O IBS/CBS destacado na NF compõe a receita bruta do Lucro Presumido (presunção de 8%/32%)?',
    tratamento_entendimento:
      'O IBS/CBS não compõe a receita bruta (não é receita, é tributo repassado), igual ao ICMS/ISS/PIS/Cofins destacados. A base do IRPJ/CSLL segue a presunção sobre a receita sem o IBS/CBS. Cuidado: a exclusão do IBS/CBS da receita bruta exige destaque em NF separado do valor da mercadoria — notas sem destaque incorporam o imposto ao preço e a presunção incide sobre o valor com imposto. Destacar sempre o IBS/CBS desde 2027 para preservar a base presumida.',
    fundamentacao_normativa:
      'Decreto 9.580/2018, art. 15 (presunção); LC 214/2025, art. 5º (transferência do ônus) e art. 125 (destaque).',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P2',
    acao_necessaria:
      'Destacar sempre o IBS/CBS na NF desde 2027 para preservar a base presumida do IRPJ/CSLL.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Confirmação expressa da exclusão do IBS/CBS da base presumida em lei/IN da RFB.',
  },
  {
    id_caso: 'RT-046',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Simples Nacional na transição — DAS com IBS/CBS e percentuais por ano',
    situacao:
      'Optante do Simples questiona como o IBS/CBS entra no DAS (percentuais de IBS/CBS dentro da alíquota do Anexo) e como fica o recolhimento por ano da transição.',
    questao_central:
      'Como o IBS/CBS entra no DAS do Simples e qual o percentual por ano da transição?',
    tratamento_entendimento:
      'No Simples, o IBS/CBS entra no DAS com percentuais crescentes: 2026 = 0% (teste), 2027 = 100% da alíquota de referência (IBS/CBS embutido na alíquota do Anexo), 2029 = começa a redução do ICMS/ISS no DAS, 2033 = IBS/CBS completo (IBS/CBS substitui ICMS/ISS no DAS). O efeito é neutro para o optante (a alíquota efetiva do DAS se ajusta), mas a nota com destaque opcional passa a ser mais relevante para o cliente B2B. Monitorar resolução do Comitê com os percentuais por ano.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 140 e 141 (Simples na transição); E.C. 132/2023, ADCT, art. 25.',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Monitorar resolução do Comitê com percentuais de IBS/CBS no DAS por ano da transição.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Percentuais finais de IBS/CBS no DAS dependem de resolução do Comitê.',
  },
  {
    id_caso: 'RT-047',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS, ICMS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Distribuição',
    titulo: 'ICMS na transição — redução gradual e créditos remanescentes de ICMS',
    situacao:
      'Distribuidora do Lucro Real questiona a redução gradual do ICMS na transição (2029–2032) e o tratamento dos créditos remanescentes de ICMS (saldos credores acumulados).',
    questao_central:
      'Como fica o ICMS na transição (redução gradual) e como tratar os saldos credores de ICMS remanescentes?',
    tratamento_entendimento:
      'O ICMS é reduzido gradualmente de 2029 a 2032 (percentuais de 90%, 75%, 50% e 25% em relação ao 2028), e é extinto em 2033. Saldos credores de ICMS acumulados continuam a ser aproveitados/ressarcidos pelas regras estaduais (não há conversão automática em crédito de IBS/CBS) — acelerar o uso do saldo antes de 2033 (vendendo mais, compensando) e monitorar convênios estaduais de ressarcimento. Planejar o uso do saldo credor desde 2029.',
    fundamentacao_normativa:
      'E.C. 132/2023, ADCT, art. 25, § 1º, I (transição do ICMS); LC 214/2025, Anexo Único.',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Alto',
    prioridade: 'P1',
    acao_necessaria:
      'Planejar uso do saldo credor de ICMS desde 2029 (compensação/venda) antes da extinção em 2033.',
    area_responsavel: 'Fiscal',
    prazo: '2029',
    observacoes_lacunas:
      'Convênios estaduais de ressarcimento do saldo credor ainda não publicados.',
  },
  {
    id_caso: 'RT-048',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS, ISS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Real',
    setor: 'Serviços',
    titulo: 'ISS na transição — redução gradual municipal e escolha de regime (2033)',
    situacao:
      'Prestador de serviços do Lucro Real questiona a redução gradual do ISS na transição e a escolha de regime em 2033 (município com alíquota de ISS reduzida x regime geral do IBS).',
    questao_central:
      'Como fica o ISS na transição e quando vale migrar do regime municipal (ISS) para o IBS/CBS?',
    tratamento_entendimento:
      'O ISS é reduzido gradualmente de 2029 a 2032 (mesmos percentuais do ICMS) e extinto em 2033. Nos anos iniciais, a alíquota municipal reduzida (2–5%) pode ser mais barata que a alíquota cheia do IBS/CBS, mas sem créditos — a escolha é por operação no teste (2026–2028) e por regime na transição. Em 2033 a escolha acaba (ISS extinto). Simular a carga efetiva ISS x IBS/CBS por ano e por município de operação.',
    fundamentacao_normativa:
      'E.C. 132/2023, ADCT, art. 13 e art. 25 (transição do ISS); LC 214/2025, Anexo Único.',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Alto',
    prioridade: 'P2',
    acao_necessaria:
      'Simular carga efetiva ISS x IBS/CBS por ano e por município e decidir o regime em 2033.',
    area_responsavel: 'Fiscal',
    prazo: '2029',
    observacoes_lacunas:
      'Municípios podem criar regras de transição locais — monitorar legislação do município.',
  },
  {
    id_caso: 'RT-049',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Indústria',
    titulo: 'Teste de 6 meses do IBS/CBS (2026) — como preparar e o que registrar',
    situacao:
      'Indústria do Lucro Presumido questiona o teste de 6 meses do IBS/CBS em 2026 (apuração sem recolhimento, destaque informativo) e o que preparar (cadastro, notas, apuração).',
    questao_central:
      'Como funciona o teste de 6 meses do IBS/CBS em 2026 e o que a empresa precisa preparar?',
    tratamento_entendimento:
      'O teste de 2026 é apuração e destaque sem recolhimento: a NF-e destaca o IBS/CBS (informativo), a empresa apura e entrega a declaração (EFD adaptada) e NÃO recolhe. Preparar: (i) cadastro de produtos (NCM/CClassTrib) por classificação; (ii) emissor com schema NF-e 10.0; (iii) rotina de apuração/declaração; (iv) conciliação de créditos. O teste é a melhor oportunidade de treinar o regime sem custo fiscal — usar os 6 meses para medir a carga efetiva real.',
    fundamentacao_normativa:
      'E.C. 132/2023, ADCT, art. 25, § 2º (teste 2026); LC 214/2025, art. 125 (obrigações acessórias).',
    impacto: 'Alto',
    risco: 'Baixo',
    esforco: 'Alto',
    prioridade: 'P2',
    acao_necessaria:
      'Preparar cadastro, emissor, apuração e conciliação para o teste de 6 meses em 2026.',
    area_responsavel: 'TI',
    prazo: '2026',
    observacoes_lacunas:
      'Cronograma do teste (6 meses) e formato da declaração ainda em regulamentação.',
  },
  {
    id_caso: 'RT-050',
    bloco_tematico: 'Transição e Cronograma',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Teste de 6 meses do IBS/CBS (2026) no Simples — destaque opcional e simulação',
    situacao:
      'Comerciante do Simples questiona o teste de 6 meses (2026) no Simples: destaque opcional na NF, crédito de 50% e a melhor política de destaque.',
    questao_central:
      'No teste de 2026, o optante do Simples destaca o IBS/CBS e como escolher a política de destaque?',
    tratamento_entendimento:
      'No teste de 2026 o optante do Simples pode destacar (informativo) e simular o efeito: destaque = cliente B2B pega crédito integral + optante recolhe o destacado; não-destaque = optante aproveita 50% das compras. A escolha depende do perfil do cliente (B2B que demanda crédito x B2C). Simular com a carteira real de clientes e decidir a política antes de 2027 (regime real).',
    fundamentacao_normativa:
      'E.C. 132/2023, ADCT, art. 25, § 2º (teste 2026); LC 214/2025, arts. 140/141 (Simples).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Simular destaque x não-destaque com a carteira real de clientes durante o teste de 2026.',
    area_responsavel: 'Fiscal',
    prazo: '2026',
    observacoes_lacunas: 'Mecânica do teste no Simples ainda depende de regulamentação do Comitê.',
  },
  {
    id_caso: 'RT-051',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Real',
    setor: 'Serviços',
    titulo: 'Energia elétrica e aluguéis — crédito integral no Lucro Real (mudança de regime)',
    situacao:
      'Prestador de serviços do Lucro Real questiona o crédito de IBS/CBS sobre energia elétrica e aluguéis (regime geral, sem a limitação da alíquota reduzida de referência?).',
    questao_central:
      'Energia elétrica e aluguéis geram crédito integral de IBS/CBS no regime geral do Lucro Real?',
    tratamento_entendimento:
      'No regime geral (sem benefício setorial), energia elétrica e aluguéis geram crédito integral (arts. 47/48 da LC 214/2025), exceto a energia elétrica com alíquota reduzida de referência (residencial etc.) que gera crédito sobre a alíquota reduzida. Diferença do PIS/Cofins: o crédito de energia/aluguéis já existia na CBS; no IBS é ganho novo (o ISS não permitia). Mapear os contratos de energia e aluguéis desde 2027.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 47/48 (créditos), art. 48-A (alíquota reduzida de referência).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria: 'Mapear contratos de energia e aluguéis para o crédito de IBS/CBS desde 2027.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Classificação de unidades (residencial x comercial) para a alíquota reduzida ainda em regulamentação.',
  },
  {
    id_caso: 'RT-052',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Combustíveis e energia industrial — crédito sobre alíquota reduzida de referência',
    situacao:
      'Indústria do Lucro Real compra combustíveis e energia elétrica industrial (alíquota reduzida de referência) e questiona o crédito resultante (parcial? integral?).',
    questao_central:
      'Combustíveis e energia industrial com alíquota reduzida de referência geram crédito parcial ou integral?',
    tratamento_entendimento:
      'O crédito segue a alíquota efetivamente cobrada na operação: sobre a alíquota reduzida de referência, crédito parcial (proporcional); sobre a alíquota cheia (energia industrial não listada), crédito integral. A lista de energia/combustíveis com alíquota reduzida está no art. 48-A da LC 214/2025. Estratégia: renegociar contratos de energia com fornecedores fora da lista (quando o crédito integral compensa o preço) e monitorar a regulamentação do Comitê com a lista final.',
    fundamentacao_normativa:
      'LC 214/2025, art. 48-A (alíquota reduzida de referência), arts. 45 e ss. (créditos).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Renegociar contratos de energia/combustíveis (fornecedor com alíquota cheia) quando o crédito compensa.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Lista final de energia/combustíveis com alíquota reduzida ainda em regulamentação.',
  },
  {
    id_caso: 'RT-053',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Crédito presumido sobre aquisição de produtor rural e de não-contribuinte',
    situacao:
      'Indústria do Lucro Real compra de produtor rural e de não-contribuintes do IBS/CBS e questiona o crédito resultante (sem destaque na nota? crédito presumido?).',
    questao_central:
      'Compras de produtor rural e de não-contribuinte geram crédito de IBS/CBS (crédito presumido)?',
    tratamento_entendimento:
      'A LC 214/2025 NÃO adotou crédito presumido genérico sobre aquisição de não-contribuintes: sem destaque do imposto, sem crédito (regra geral do art. 45). Exceções possíveis: produtor rural PF inscritos (contribuinte) e operações com presunção específica (monitorar). Estratégia: preferir fornecedores contribuintes regulares (que destacam o imposto) e mapear compras sem crédito para renegociação.',
    fundamentacao_normativa:
      'LC 214/2025, art. 45 (regra geral do crédito), art. 43 (contribuintes).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Preferir fornecedores contribuintes regulares e mapear compras sem crédito de IBS/CBS.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Crédito presumido sobre aquisição de não-contribuinte ainda pode ser criado por lei.',
  },
  {
    id_caso: 'RT-054',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Real',
    setor: 'Distribuição',
    titulo: 'Crédito sobre compras de não-contribuintes (importadores e MEI)',
    situacao:
      'Distribuidora do Lucro Real compra de importadores e de MEI e questiona o crédito de IBS/CBS resultante (importador com benefício? MEI sem destaque?).',
    questao_central: 'Compras de importadores e de MEI geram crédito de IBS/CBS para o adquirente?',
    tratamento_entendimento:
      'Importação gera crédito integral ao importador (e o imposto é cobrado na importação). O adquirente compra do importador com destaque e aproveita crédito integral, salvo se o importador tiver benefício com vedação de crédito (monitorar). MEI não destaca IBS/CBS e não gera crédito ao adquirente — o custo do imposto embutido no preço do MEI é custo sem crédito. Reavaliar o mix de fornecedores MEI quando o cliente B2B exige crédito.',
    fundamentacao_normativa: 'LC 214/2025, art. 45 (crédito), art. 145 (MEI — sem destaque).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Reavaliar mix de fornecedores (MEI sem crédito x contribuinte regular com crédito).',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Benefícios de importação com vedação de crédito ainda em regulamentação.',
  },
  {
    id_caso: 'RT-055',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Real',
    setor: 'Serviços',
    titulo: 'Créditos de IBS/CBS em serviços de suporte (TI, limpeza, segurança)',
    situacao:
      'Empresa do Lucro Real compra serviços de suporte (TI, limpeza, segurança, manutenção) e questiona o crédito de IBS/CBS resultante.',
    questao_central:
      'Serviços de suporte (TI, limpeza, segurança) geram crédito integral de IBS/CBS?',
    tratamento_entendimento:
      'Serviços essenciais à atividade geram crédito integral (art. 47 da LC 214/2025): TI, limpeza, manutenção, segurança, comunicação, telecom. A exceção é a lista de serviços do art. 48-A (alíquota reduzida de referência) — monitorar a lista final. Diferença do PIS/Cofins: créditos de serviços já existiam na CBS; no IBS é ganho novo. Mapear as categorias contábeis de serviços de suporte e cruzar com as NFs desde 2027.',
    fundamentacao_normativa:
      'LC 214/2025, art. 47 (créditos), art. 48-A (limitação da alíquota reduzida).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Mapear categorias de serviços de suporte e cruzar com NFs para o crédito de IBS/CBS.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Lista final de serviços do art. 48-A ainda em regulamentação.',
  },
  {
    id_caso: 'RT-056',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Compra de bens do ativo imobilizado',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Serviços',
    titulo: 'Crédito de IBS/CBS sobre imobilizado no Presumido (energia, aluguéis, TI)',
    situacao:
      'Prestador de serviços do Lucro Presumido compra imobilizado (computadores, mobiliário, reforma do escritório) e questiona o crédito de IBS/CBS.',
    questao_central:
      'Imobilizado do prestador de serviços (computadores, mobiliário, reforma) gera crédito de IBS/CBS?',
    tratamento_entendimento:
      'Bens móveis do imobilizado destinados à atividade geram crédito integral (computadores, mobiliário, máquinas). Reforma de imóvel e material de construção não geram crédito (vedação de bens imóveis, art. 49, VII), salvo energia elétrica e aluguéis. Diferença do PIS/Cofins (o Presumido era cumulativo): o crédito de IBS/CBS é ganho novo — mapear o imobilizado de 2027.',
    fundamentacao_normativa: 'LC 214/2025, art. 47 (créditos), art. 49 (vedações — bens imóveis).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Mapear imobilizado (bens móveis geram crédito; reformas/imóveis não) desde 2027.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Detalhamento do crédito sobre reformas/adequações ainda em regulamentação.',
  },
  {
    id_caso: 'RT-057',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Indústria',
    titulo:
      'Indústria do Simples — crédito de 50% das compras e competição com a indústria do Lucro Real',
    situacao:
      'Indústria do Simples Nacional (produção própria) questiona o crédito de 50% das compras e a competição com indústria do Lucro Real (crédito integral) na venda B2B.',
    questao_central:
      'Indústria do Simples aproveita crédito de 50% e como compete com a indústria do Lucro Real (crédito integral)?',
    tratamento_entendimento:
      'A indústria do Simples aproveita crédito de 50% das compras (art. 141) e, na venda B2B, pode destacar (cliente pega crédito integral) ou não (optante pega 50%). A competição com o Lucro Real depende do preço final: com destaque, o cliente B2B neutraliza o IBS/CBS com crédito — a indústria do Simples não perde competitividade no B2B com destaque. Simular preço B2B com e sem destaque e decidir por cliente.',
    fundamentacao_normativa:
      'LC 214/2025, art. 141 (crédito do Simples), art. 5º (transferência do ônus).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Simular preço B2B com e sem destaque do IBS/CBS e decidir a política por cliente.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Percentual do crédito do Simples pode mudar em lei complementar futura.',
  },
  {
    id_caso: 'RT-058',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Aquisição de insumos',
    regime_contribuinte: 'Lucro Real',
    setor: 'Comércio',
    titulo: 'Vedação de crédito — bens imóveis, material de uso e consumo e lista do art. 49',
    situacao:
      'Comerciante do Lucro Real questiona as vedações de crédito (bens imóveis, material de uso e consumo) e a lista de bens/serviços do art. 49 da LC 214/2025.',
    questao_central:
      'Quais aquisições NÃO geram crédito de IBS/CBS (vedações do art. 49) e como classificar as despesas?',
    tratamento_entendimento:
      'Não geram crédito: bens imóveis; material de uso e consumo (exceto energia elétrica e aluguéis); bens/serviços não relacionados à atividade; despesas de alimentação do pessoal (refeições), salvo convenções coletivas? (monitorar). Mapear o plano de contas e cruzar com as despesas (imobilizado, uso e consumo, benefícios) para classificar crédito integral x vedado. A vedação é por item, não por categoria contábil — usar o cadastro fiscal (NCM/CClassTrib) por nota.',
    fundamentacao_normativa: 'LC 214/2025, art. 49 (vedações de crédito).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Mapear plano de contas e despesas (imobilizado, uso e consumo) para classificar créditos vedados.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Contorno de "material de uso e consumo" e de benefícios aos empregados em regulamentação.',
  },
  {
    id_caso: 'RT-059',
    bloco_tematico: 'Créditos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Indústria',
    titulo: 'Créditos de PIS/Cofins na transição — convivência e aproveitamento em 2027+',
    situacao:
      'Indústria do Lucro Real questiona a convivência dos créditos de PIS/Cofins com o IBS/CBS na transição: créditos de PIS/Cofins acumulados em 2026 são aproveitados em 2027+?',
    questao_central:
      'Créditos de PIS/Cofins acumulados em 2026 são aproveitados em 2027+ com o IBS/CBS na vigência?',
    tratamento_entendimento:
      'Os créditos de PIS/Cofins seguem o regime antigo até a extinção do PIS/Cofins (2033): créditos acumulados em 2026 continuam a ser aproveitados normalmente (compensação/ressarcimento pelo PER/DCOMP) mesmo com o IBS/CBS em teste/vigência. Não há conversão automática de créditos de PIS/Cofins em crédito de IBS/CBS. Manter os dois controles: PIS/Cofins (regime antigo, PER/DCOMP) e IBS/CBS (novo ciclo, 30 dias).',
    fundamentacao_normativa:
      'Lei 10.637/2002 e Lei 10.833/2003 (créditos de PIS/Cofins); E.C. 132/2023, ADCT, art. 25 (extinção em 2033).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Manter controle paralelo de créditos de PIS/Cofins (PER/DCOMP) e de IBS/CBS (ciclo de 30 dias).',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Regulamentação final da extinção do PIS/Cofins em 2033 ainda pendente.',
  },
  {
    id_caso: 'RT-060',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Comércio',
    titulo: 'Comprador B2B que compra de Simples — crédito integral e precificação',
    situacao:
      'Comerciante do Lucro Real compra de fornecedor do Simples Nacional (com destaque opcional) e questiona o crédito resultante e a negociação de preço.',
    questao_central:
      'Compras de fornecedor do Simples com destaque opcional geram crédito integral e como negociar o preço?',
    tratamento_entendimento:
      'Quando o fornecedor do Simples destaca o IBS/CBS, o comprador do Lucro Real aproveita crédito integral (art. 141 da LC 214/2025) — o imposto sai do custo. Quando não destaca, o crédito é zero e o imposto vira custo. Negociação: pedir destaque ao fornecedor (a carga dele não muda; o imposto é repassado) e ajustar o preço líquido do imposto. Mapear fornecedores do Simples e classificar destaque/não-destaque desde 2027.',
    fundamentacao_normativa:
      'LC 214/2025, art. 141 (destaque e crédito do Simples), art. 5º (transferência do ônus).',
    impacto: 'Alto',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Pedir destaque do IBS/CBS aos fornecedores do Simples e ajustar o preço líquido do imposto.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Política de destaque do fornecedor do Simples é decisão comercial — treinar o time de compras.',
  },
  {
    id_caso: 'RT-061',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Comércio',
    titulo: 'Simples Nacional — imposto embutido no DAS e precificação para o consumidor final',
    situacao:
      'Optante do Simples que vende para consumidor final questiona se o IBS/CBS embutido no DAS encarece o preço (carga cheia) e como precificar frente ao concorrente do Lucro Real (crédito integral).',
    questao_central:
      'O IBS/CBS embutido no DAS encarece o preço do Simples para o consumidor final e como precificar?',
    tratamento_entendimento:
      'Para o consumidor final, o imposto é custo sem recuperação — tanto no Simples (DAS embutido) quanto no Lucro Real (crédito parcial nas compras, imposto na venda sem crédito). A vantagem do Lucro Real é a devolução parcial via créditos; a do Simples é a alíquota efetiva baixa do DAS. Simular a carga efetiva total (DAS x IRPJ/CSLL/IBS/CBS líquido de créditos) e precificar pela margem alvo, não pela carga isolada.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 140/141 (Simples); Decreto 9.580/2018 (Presumido).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Médio',
    prioridade: 'P3',
    acao_necessaria:
      'Simular carga efetiva total (DAS x regimes comuns líquidos de créditos) e precificar pela margem alvo.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Alíquotas de referência do IBS/CBS ainda serão fixadas — refazer a simulação quando sair.',
  },
  {
    id_caso: 'RT-062',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Real',
    setor: 'Saúde',
    titulo: 'Planos de saúde — redução de 60%, vedação de crédito e precificação do plano',
    situacao:
      'Operadora de plano de saúde do Lucro Real questiona a redução de 60% (art. 122), a vedação de créditos e o efeito na precificação do plano (cliente PF não aproveita crédito, mas PJ sim?).',
    questao_central:
      'Planos de saúde têm redução de 60% com vedação de créditos e como precificar o plano para PJ?',
    tratamento_entendimento:
      'Planos de saúde têm redução de 60% com vedação de crédito nas compras e na saída (o cliente PJ NÃO aproveita crédito — monitorar regulamentação). Para cliente PJ grande, a vedação encarece o plano (imposto sem crédito): avaliar renúncia da redução (regime geral com créditos) para o segmento PJ. Simular por segmento de cliente (PF x PJ) e decidir o regime por operação (art. 122, § único).',
    fundamentacao_normativa: 'LC 214/2025, art. 122 (redução de 60% — saúde), art. 49 (vedações).',
    impacto: 'Alto',
    risco: 'Alto',
    esforco: 'Alto',
    prioridade: 'P1',
    acao_necessaria:
      'Simular por segmento (PF x PJ) e avaliar renúncia da redução de 60% para o segmento PJ.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Crédito do cliente PJ sobre plano de saúde ainda depende de regulamentação.',
  },
  {
    id_caso: 'RT-063',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Real',
    setor: 'Educação',
    titulo: 'Educação superior — redução de 60% x regime geral com créditos (escolha por campus)',
    situacao:
      'Instituição de ensino superior do Lucro Real questiona a escolha entre redução de 60% (sem créditos) e regime geral (com créditos) por unidade/campus.',
    questao_central:
      'Instituição de ensino escolhe a redução de 60% x regime geral (com créditos) por unidade?',
    tratamento_entendimento:
      'A opção da redução de 60% (art. 122) é por contribuinte (não por unidade) — a instituição escolhe um regime para todo o CNPJ. A escolha depende da proporção créditos/receita: campus com muitos insumos com crédito integral (tecnologia, biblioteca, reforma? vedada) favorecem o regime geral; campus enxutos favorecem a redução. Simular por CNPJ com o consolidado de todas as unidades e reavaliar anualmente na transição.',
    fundamentacao_normativa:
      'LC 214/2025, art. 122 (redução de 60% — educação), art. 49 (vedações).',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Alto',
    prioridade: 'P2',
    acao_necessaria:
      'Simular por CNPJ (consolidado das unidades) redução de 60% x regime geral e reavaliar anualmente.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Possibilidade de opção por estabelecimento (não CNPJ) ainda em discussão.',
  },
  {
    id_caso: 'RT-064',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Real',
    setor: 'Transporte',
    titulo: 'Transporte de cargas — tratamento do IBS/CBS e créditos de frota e combustível',
    situacao:
      'Transportadora do Lucro Real questiona o tratamento do transporte de cargas no IBS/CBS (alíquota cheia, sem redução setorial) e os créditos de frota (diesel, manutenção, pneus).',
    questao_central:
      'Transporte de cargas sofre IBS/CBS cheia e os créditos de diesel/manutenção/pneus são integrais?',
    tratamento_entendimento:
      'O transporte de cargas sofre IBS/CBS cheia (sem redução setorial) e as compras de frota geram crédito integral: diesel (combustível, sem alíquota reduzida de referência para uso comercial — monitorar), manutenção, pneus, peças e veículos de carga. Diferença do regime atual: o ICMS do diesel é substituição tributária (sem crédito direto) e o IBS/CBS promete crédito integral direto — ganho de crédito novo para a transportadora. Mapear as compras de frota desde 2027.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 45 e ss. (créditos), art. 48-A (alíquota reduzida — monitorar combustíveis).',
    impacto: 'Alto',
    risco: 'Médio',
    esforco: 'Médio',
    prioridade: 'P2',
    acao_necessaria:
      'Mapear compras de frota (diesel, manutenção, pneus) para o crédito integral de IBS/CBS desde 2027.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas: 'Tratamento do combustível (ST x crédito direto) ainda em regulamentação.',
  },
  {
    id_caso: 'RT-065',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de mercadorias',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Transporte',
    titulo: 'Transportadora do Presumido — crédito de frota e escolha de regime (2027)',
    situacao:
      'Transportadora do Lucro Presumido questiona o crédito de IBS/CBS sobre a frota e se vale migrar para o Lucro Real (crédito integral) em 2027.',
    questao_central:
      'Transportadora do Presumido aproveita crédito de frota e vale migrar para o Lucro Real em 2027?',
    tratamento_entendimento:
      'No Presumido, a transportadora aproveita crédito integral de IBS/CBS sobre a frota (diesel, manutenção, veículos de carga) — o crédito é do IBS/CBS (não-cumulativo para todos), independente do regime de IRPJ/CSLL. A migração para o Lucro Real depende do IRPJ/CSLL (presunção de 16% x lucro real) — a carga de IBS/CBS é neutra entre regimes; a de IRPJ/CSLL é que muda. Simular IRPJ/CSLL antes de decidir a migração.',
    fundamentacao_normativa:
      'LC 214/2025, arts. 43 e 45 (créditos), Decreto 9.580/2018 (presunção de 16% — transporte).',
    impacto: 'Médio',
    risco: 'Baixo',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Simular IRPJ/CSLL (Presumido x Real) antes de decidir migração — a carga de IBS/CBS é neutra.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Alíquotas de referência do IBS/CBS ainda serão fixadas — refazer a simulação quando sair.',
  },
  {
    id_caso: 'RT-066',
    bloco_tematico: 'Setores Específicos',
    tributos_afetados: 'IBS/CBS, ISS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Lucro Presumido',
    setor: 'Comércio',
    titulo:
      'Estacionamento de veículos no Lucro Presumido — sujeição ao IBS/CBS e escolha de regime',
    situacao:
      'Exploração de estacionamento de veículos no Lucro Presumido questiona a sujeição da atividade ao IBS/CBS (serviço? cessão onerosa?) e a escolha entre ISS municipal e o novo regime na transição.',
    questao_central:
      'O estacionamento de veículos sofre IBS/CBS e como fica a escolha entre ISS municipal e IBS/CBS na transição?',
    tratamento_entendimento:
      'O estacionamento de veículos é sujeito ao IBS/CBS (cessão onerosa de bem móvel/uso de espaço, art. 3º da LC 214/2025) e é serviço listado do art. 48-A? (monitorar alíquota reduzida de referência). Na transição, o ISS municipal (alíquota reduzida por lei municipal) convive com o IBS/CBS crescente: a escolha de regime depende da comparação alíquota municipal x alíquota cheia do IBS/CBS. Simular por ano da transição e reavaliar em 2033 (ISS extinto).',
    fundamentacao_normativa:
      'LC 214/2025, art. 3º (fato gerador), art. 48-A (alíquota reduzida de referência); E.C. 132/2023, ADCT, art. 13.',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Simular ISS municipal x IBS/CBS por ano da transição e reavaliar o regime em 2033.',
    area_responsavel: 'Fiscal',
    prazo: '2027',
    observacoes_lacunas:
      'Classificação do estacionamento (serviço com alíquota reduzida?) ainda em regulamentação.',
  },
  {
    id_caso: 'RT-067',
    bloco_tematico: 'Simples Nacional',
    tributos_afetados: 'IBS/CBS',
    tipo_operacao: 'Venda de serviços',
    regime_contribuinte: 'Simples Nacional',
    setor: 'Tecnologia',
    titulo: 'Simples híbrido de TI com Fator R — atividade mista e enquadramento no IBS/CBS',
    situacao:
      'Empresa de TI optante do Simples Nacional com atividade mista (desenvolvimento de software e serviços de TI sujeitos ao Fator R) questiona o enquadramento dos anexos (III x V) e o tratamento do IBS/CBS na atividade mista.',
    questao_central:
      'Como funciona o Fator R na empresa de TI do Simples e como fica o IBS/CBS na atividade mista?',
    tratamento_entendimento:
      'O Fator R (folha / receita ≥ 28% → Anexo III; < 28% → Anexo V) segue valendo no Simples durante a transição — o IBS/CBS entra no DAS sem alterar o Fator R. Na atividade mista, a receita é distribuída por atividade (software x serviços) e o enquadramento do IBS/CBS segue a atividade principal. Manter a folha calibrada para o Fator R favorável (≥ 28%) e monitorar a transição do ISS para o IBS nos serviços de TI (o município perde ISS gradualmente).',
    fundamentacao_normativa:
      'LC 123/2006, art. 18, §§ 5º-I a 5º-J (Fator R); LC 214/2025, arts. 140/141 (Simples na transição).',
    impacto: 'Médio',
    risco: 'Médio',
    esforco: 'Baixo',
    prioridade: 'P3',
    acao_necessaria:
      'Manter a folha calibrada para o Fator R ≥ 28% e monitorar a transição ISS → IBS nos serviços de TI.',
    area_responsavel: 'Departamento Pessoal',
    prazo: '2027',
    observacoes_lacunas:
      'Detalhamento do enquadramento do IBS/CBS por atividade mista ainda em regulamentação.',
  },
]

function prioridadeDo(caso) {
  if (caso.prioridade) return caso.prioridade
  if (caso.impacto === 'Alto' && caso.risco === 'Alto') return 'P1'
  if (caso.impacto === 'Alto' && caso.risco === 'Médio') return 'P2'
  return 'P3'
}

function garantirColecao(app) {
  try {
    return app.findCollectionByNameOrId('casos_reforma')
  } catch (_) {
    const col = new Collection({
      name: 'casos_reforma',
      type: 'base',
      listRule: REGRA_LEITURA,
      viewRule: REGRA_LEITURA,
      createRule: REGRA_ESCRITA,
      updateRule: REGRA_ESCRITA,
      deleteRule: REGRA_ESCRITA,
      fields: [
        { name: 'id_caso', type: 'text', required: true },
        { name: 'bloco_tematico', type: 'text', required: false },
        { name: 'tributos_afetados', type: 'text', required: false },
        { name: 'tipo_operacao', type: 'text', required: false },
        { name: 'regime_contribuinte', type: 'text', required: false },
        { name: 'setor', type: 'text', required: false },
        { name: 'titulo', type: 'text', required: false },
        { name: 'situacao', type: 'text', required: false },
        { name: 'questao_central', type: 'text', required: false },
        { name: 'tratamento_entendimento', type: 'text', required: false },
        { name: 'fundamentacao_normativa', type: 'text', required: false },
        {
          name: 'impacto',
          type: 'select',
          required: false,
          values: ['Alto', 'Médio', 'Baixo'],
          maxSelect: 1,
        },
        {
          name: 'risco',
          type: 'select',
          required: false,
          values: ['Alto', 'Médio', 'Baixo'],
          maxSelect: 1,
        },
        {
          name: 'esforco',
          type: 'select',
          required: false,
          values: ['Alto', 'Médio', 'Baixo'],
          maxSelect: 1,
        },
        { name: 'prioridade', type: 'text', required: false },
        { name: 'acao_necessaria', type: 'text', required: false },
        { name: 'area_responsavel', type: 'text', required: false },
        { name: 'prazo', type: 'text', required: false },
        { name: 'observacoes_lacunas', type: 'text', required: false },
        { name: 'data_importacao', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_casos_reforma_id_caso ON casos_reforma (id_caso)',
        'CREATE INDEX idx_casos_reforma_setor ON casos_reforma (setor)',
        'CREATE INDEX idx_casos_reforma_bloco ON casos_reforma (bloco_tematico)',
      ],
    })
    app.save(col)
    return col
  }
}

migrate(
  (app) => {
    const col = garantirColecao(app)

    let inseridos = 0
    let preservados = 0

    for (const caso of CASOS) {
      const prioridade = prioridadeDo(caso)
      let existente = null
      try {
        existente = app.findFirstRecordByFilter('casos_reforma', `id_caso = "${caso.id_caso}"`)
      } catch (_) {}
      if (existente) {
        preservados++
        continue
      }

      const rec = new Record(col)
      rec.set('id_caso', caso.id_caso)
      rec.set('bloco_tematico', caso.bloco_tematico)
      rec.set('tributos_afetados', caso.tributos_afetados)
      rec.set('tipo_operacao', caso.tipo_operacao)
      rec.set('regime_contribuinte', caso.regime_contribuinte)
      rec.set('setor', caso.setor)
      rec.set('titulo', caso.titulo)
      rec.set('situacao', caso.situacao)
      rec.set('questao_central', caso.questao_central)
      rec.set('tratamento_entendimento', caso.tratamento_entendimento)
      rec.set('fundamentacao_normativa', caso.fundamentacao_normativa)
      rec.set('impacto', caso.impacto)
      rec.set('risco', caso.risco)
      rec.set('esforco', caso.esforco)
      rec.set('prioridade', prioridade)
      rec.set('acao_necessaria', caso.acao_necessaria)
      rec.set('area_responsavel', caso.area_responsavel)
      rec.set('prazo', caso.prazo)
      rec.set('observacoes_lacunas', caso.observacoes_lacunas)
      app.save(rec)
      inseridos++
    }

    console.log(
      `[Migração 0082] seed casos_reforma: ${inseridos} inseridos, ${preservados} preservados (já existentes, não sobrescritos).`,
    )
  },
  (app) => {
    // down: remove apenas os registros semeados por esta migração (id_caso RT-0xx)
    try {
      const recs = app.findRecordsByFilter('casos_reforma', 'id_caso ~ "RT-"', '', 0, 0)
      for (const rec of recs) app.delete(rec)
    } catch (_) {}
  },
)
