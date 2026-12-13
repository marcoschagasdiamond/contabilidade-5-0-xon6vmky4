/**
 * Consulta Artigo a Artigo — 0098: PRIMEIRO LOTE da expansão rumo aos 544 artigos
 * da LC 214/2025. Cobertura priorizada pelo que o contador usa no diagnóstico:
 *  (a) créditos — arts. 27, 39, 45, 47, 49 a 54, 57 (não cumulatividade, apropriação,
 *      estorno/vedações);
 *  (b) não incidência e imunidades complementares — arts. 6º e 9º;
 *  (c) transição 2026–2033 — arts. 18–21, 31, 346–348, 347, 361–366 (teste de estresse
 *      2026/2027 e split payment);
 *  (d) exportação — arts. 79 a 81;
 *  (e) regime regular x optantes — arts. 28, 139–140, 168–169; forncs. múltiplos — arts. 5º e 7º.
 *
 * Material PRÓPRIO da casa (não copiado de terceiros): explicação simples sem juridiquês,
 * exemplo numérico com a regra funcionando e pontos de atenção honestos (o que ainda
 * depende de regulamentação).
 *
 * lei usa APENAS valores válidos do enum fechado ('LC 214/2025' aqui; 'Decreto 13.075/2026'
 * NÃO existe no enum — norma específica vai no campo livro).
 *
 * norma_relacionada fica vazio nesta rodada: só preencher quando a chave_norma existir
 * em radar_normas_fichas (verificado no banco).
 *
 * Seed idempotente: app.findFirstRecordByFilter + rec.set + app.save — pula a chave que
 * já existe; nunca sobrescreve conteúdo editado pelo usuário; nunca usa
 * db.collection().getFirstListItem() (API do client SDK — TypeError na 0092).
 */

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const ARTIGOS_LC214_LOTE1 = [
  // (a) CRÉDITOS
  {
    chave: 'lc214-art27-extincao-debito',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 27',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Extinção do débito: quando o crédito do cliente "nasce"',
    titulo: 'Nota paga é crédito garantido',
    explicacao_simples:
      'O crédito do comprador só existe quando o imposto da compra foi realmente pago pelo fornecedor — em dinheiro, compensação ou split payment no momento do pagamento. Ter a nota em mãos não basta: se o fornecedor não pagou o IBS/CBS daquela nota, o seu crédito ainda não vale.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Avaliar a saúde fiscal dos fornecedores grandes antes de contabilizar créditos: fornecedor inadimplente trava o crédito do cliente. No fechamento do mês, conciliar as notas de entrada com o efetivo pagamento/liquidação antes de apropriar crédito.',
    exemplo_numerico:
      'Compra de R$ 10.000,00 com IBS/CBS de R$ 2.650,00 destacado e pago via split payment: o imposto é extinto na liquidação, então o crédito de R$ 2.650,00 vale imediatamente. Se o fornecedor não recolheu nada, a nota dá direito no papel, mas o sistema não libera o crédito até a extinção do débito.',
    pontos_atencao:
      'O cruzamento nota x pagamento depende dos sistemas da Receita e do Comitê Gestor — em transição, procedimentos de conciliação ainda podem ser detalhados. Regime monofásico de combustíveis dispensa a comprovação (art. 47, §§ 4º e 5º).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art47-credito-geral',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 47',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Crédito amplo do regime regular: tudo gera crédito, salvo exceção',
    titulo: 'A não cumulatividade plena na prática',
    explicacao_simples:
      'No regime regular, quase toda compra para a atividade gera crédito de IBS/CBS: mercadoria, matéria-prima, energia, aluguel, serviços, equipamento do ativo. A lógica inverteu a do PIS/Cofins: lá só entrava "insumo"; aqui tudo entra, exceto o que a lei veda (uso pessoal, compras imunes/isentas/zero).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Parâmetros: crédito de IBS numa conta, crédito de CBS em outra — nunca se misturam. Revisar o plano de contas para apropriar os dois separadamente e conferir destaque correto nas notas de entrada (cClassTrib coerente com a operação).',
    exemplo_numerico:
      'Indústria compra insumo com R$ 1.000,00 de CBS e aluguel com R$ 130,00 de CBS, e vende por R$ 100.000,00 com R$ 8.800,00 de CBS destacados: CBS a recolher = 8.800 − 1.130 = R$ 7.670,00. No sistema antigo, o aluguel provavelmente não daria crédito.',
    pontos_atencao:
      'Créditos de IBS e CBS são segregados por lei — nenhum compensa débito do outro. Combustíveis em regime monofásico têm regra própria (crédito pelo valor do documento, sem depender do pagamento do fornecedor). Redação parcialmente ajustada pela LC 227/2026.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art49-sem-credito-entrada',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 49',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Compras imunes, isentas, zero, diferidas ou suspensas não dão crédito',
    titulo: 'Compra sem imposto na nota = compra sem crédito',
    explicacao_simples:
      'Se o fornecedor vendeu sem imposto (imune, isento, alíquota zero, diferimento ou suspensão), o comprador não toma crédito dessa compra. Faz sentido: não há imposto pago para recuperar. A exceção são os créditos presumidos que a própria lei cria em casos específicos.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Mapear fornecedores que vendem com benefício (zero, diferimento, suspensão) e ajustar o custo líquido da cadeia: o "desconto fiscal" do fornecedor some do seu crédito — pesa na precificação e na escolha de fornecedor.',
    exemplo_numerico:
      'Compra de R$ 20.000,00 com suspensão do IBS/CBS na nota: crédito do adquirente = R$ 0,00. Se a mesma compra fosse tributada em 26,5%, dariam R$ 5.300,00 de crédito — a diferença é custo escondido na comparação de preços entre fornecedores.',
    pontos_atencao:
      'Alíquota zero na VENDA do cliente mantém os créditos dele (art. 52) — o que o art. 49 veda é o crédito na ENTRADA de operação sem imposto. Créditos presumidos expressos em lei (produtor rural, transportador) continuam cabendo.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art50-suspensao-credito',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 50',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Suspensão: o crédito aparece só quando o imposto é cobrado',
    titulo: 'Crédito suspenso dorme até o imposto virar realidade',
    explicacao_simples:
      'Quando a compra entra com suspensão e depois o fisco cobra aquele imposto, o crédito do adquirente passa a ser admitido só a partir do momento em que o débito é quitado — e sem incluir multa e juros de mora no crédito.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'agro'],
    },
    na_pratica:
      'Manter controle das entradas suspensas por cliente (exportação indireta, operações com suspensão específica): se a suspensão cair, abrir a apropriação do crédito na data da quitação, contabilizando à parte eventuais juros/multa (que nunca geram crédito).',
    exemplo_numerico:
      'Entrada suspensa de R$ 10.000,00 com R$ 2.650,00 de imposto; a fiscalização exige o tributo e o fornecedor paga R$ 2.650,00 + R$ 200,00 de juros: crédito liberado ao adquirente = R$ 2.650,00 (os R$ 200,00 ficam de fora).',
    pontos_atencao:
      'Depende de regulamentação da RFB/Comitê Gestor sobre como o adquirente fica sabendo da exigência e quitação — mecanismo de comunicação ainda em construção. Não apropriar crédito "preventivamente" em operação suspensa.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art51-anulacao-credito',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 51',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Venda imune ou isenta anula os créditos das compras',
    titulo: 'Saída sem imposto puxa estorno do crédito',
    explicacao_simples:
      'Se a empresa vende imune ou isenta, ela precisa estornar (anular) os créditos ligados a aquela venda. Quem vende sem imposto não pode ficar com o crédito do que comprou para produzir aquela venda — senão o Estado financia a operação duas vezes.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Clientes com mix de vendas tributadas e imunes/isentas precisam de rateio de créditos comuns (rateio por receita) e emissão da nota de débito de anulação. Conferir a documentação do rateio — é o primeiro ponto de fiscalização.',
    exemplo_numerico:
      'Receita do mês: R$ 800.000,00 tributada + R$ 200.000,00 isenta (20%). Créditos comuns do mês de R$ 40.000,00: rateio = 40.000 × 20% = R$ 8.000,00 estornados; crédito aproveitável = R$ 32.000,00.',
    pontos_atencao:
      'Cuidado para não confundir: alíquota ZERO mantém créditos (art. 52); imunidade e ISENÇÃO anulam (art. 51). O percentual exato de anulação em operações mistas pode ser detalhado em regulamentação — documentar o critério adotado.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art52-aliquota-zero-mantem',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 52',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Venda com alíquota zero mantém os créditos',
    titulo: 'Zero não é isenção: o crédito fica',
    explicacao_simples:
      'Quem vende com alíquota zero não recolhe imposto naquela venda, mas mantém integralmente os créditos das compras. É o tratamento mais generoso da lei — por isso a lista de produtos com zero é restrita e disputada.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'agro'],
    },
    na_pratica:
      'Confirmar, artigo por artigo, quais produtos do cliente têm redução a zero (cesta, medicamentos específicos, dispositivos médicos): o enquadramento correto muda o custo líquido e a precificação — e a classificação indevida gera autuação.',
    exemplo_numerico:
      'Produtor vende R$ 50.000,00 com alíquota zero e teve R$ 20.000,00 de créditos no período: imposto a recolher = R$ 0,00 e crédito de R$ 20.000,00 permanece para compensar com outras vendas ou pedir ressarcimento. Na isenção, ele estornaria.',
    pontos_atencao:
      'A lista de zero é fechada e muda por lei posterior; a ordem de aplicação entre zero, isenção e redução foi organizada pela LC 227/2026 (art. 7º-A: zero vence). Ressarcimento de saldo tem requisitos próprios (art. 40).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art53-uso-creditos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 53',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Ordem de uso dos créditos: compensar, e sobra é ressarcível',
    titulo: 'Para onde vai o crédito que sobra',
    explicacao_simples:
      'Os créditos do período são usados nesta ordem: primeiro compensam saldo em atraso de períodos anteriores (com acréscimos), depois abatem os débitos do próprio período, e o que sobrar compensa períodos seguintes — ou pode ser pedido em dinheiro (ressarcimento).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Empresas exportadoras ou com grande volume de crédito tendem a acumular saldo: montar rotina de pedido de ressarcimento (com a documentação do art. 40) em vez de deixar saldo parado — crédito parado é capital de giro preso.',
    exemplo_numerico:
      'Créditos do mês R$ 30.000,00; débitos do mês R$ 25.000,00; saldo anterior em atraso R$ 2.000,00: primeiro compensa os R$ 2.000,00 em atraso, depois abate os R$ 25.000,00 e sobram R$ 3.000,00 para o período seguinte ou para pedir em dinheiro.',
    pontos_atencao:
      'Ressarcimento tem prazos de análise de 30/60/180 dias (art. 39) e requisitos de conformidade (art. 40) — sem eles cai no prazo longo. Regulamentação do fluxo de ressarcimento (formulários, auditoria) ainda em construção.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art39-ressarcimento-prazos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 39',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Ressarcimento: prazos de 30, 60 ou 180 dias',
    titulo: 'Quanto tempo o fisco tem para devolver o dinheiro',
    explicacao_simples:
      'O pedido de ressarcimento em dinheiro tem prazo de resposta escalonado pela confiança da empresa: 30 dias para quem está em programa de conformidade e cumpre os requisitos do art. 40; 60 dias para os demais que cumprem os requisitos; 180 dias para o resto. Se estourar o prazo sem resposta, o valor é pago nos 15 dias seguintes.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'financeiro'],
    },
    na_pratica:
      'Para clientes com saldo credor recorrente (exportador, alta imobilização), avaliar aderir a programa de conformidade: a diferença entre 30 e 180 dias de espera muda o valor presente do crédito e o fluxo de caixa.',
    exemplo_numerico:
      'Saldo credor de R$ 150.000,00 pedido em 1º/março: em conformidade, previsão de recebimento até 31/março; sem conformidade, até 28/agosto — quatro meses e meio de capital parado sobre o mesmo valor.',
    pontos_atencao:
      'Requisitos do art. 40 (regularidade fiscal, escrituração em dia) são eliminatórios — sem eles nem entra no prazo curto. Forma de apresentação e auditoria prévia dependem de regulamentação da RFB e do Comitê Gestor.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art54-prazo-uso',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 54',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Crédito vale por 5 anos, sem correção',
    titulo: 'O crédito não é eterno: use ou perca',
    explicacao_simples:
      'O direito de usar o crédito se extingue em 5 anos, contados do primeiro dia do período seguinte ao da apropriação. E ele é usado pelo valor nominal — sem correção monetária nem juros. Crédito esquecido na conta é dinheiro perdido.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Criar controle de vencimento por lote de crédito (planilha ou módulo do sistema): apontar os que vencem nos próximos 12 meses e priorizar o uso — ou acionar ressarcimento antes do prazo estourar.',
    exemplo_numerico:
      'Crédito apropriado em março/2030: pode ser usado até o fim de março/2035 (5 anos a contar de 1º/abril/2030). Um crédito de R$ 10.000,00 usado em 2035 vale exatamente R$ 10.000,00 — a inflação dos 5 anos come sem correção.',
    pontos_atencao:
      'Contagem por período (mês) e não por data exata da nota — conferir o regulamento. Perda por decurso de prazo não é recuperável; integra a rotina de fechamento, não é "assunto do fim do ano".',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art45-estorno-alteracao-valor',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 45',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Devolução, desconto posterior e alteração de valor: estorno proporcional',
    titulo: 'A nota mudou, o crédito muda junto',
    explicacao_simples:
      'Se o valor da operação muda depois — devolução de mercadoria, desconto concedido após a emissão, cancelamento parcial —, os créditos tomados são estornados na mesma proporção. O crédito acompanha o valor real da operação, não o da nota original.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Conciliar mensalmente devoluções e cartas de correção com os créditos apropriados: toda devolução de venda gera "débito" para quem devolveu e estorno para quem recebeu de volta. Sem esse cruzamento, o sistema aponta diferença na apuração.',
    exemplo_numerico:
      'Compra de R$ 10.000,00 com crédito de R$ 2.650,00; 20% da mercadoria é devolvida ao fornecedor: estorno de crédito = 2.650 × 20% = R$ 530,00. Crédito líquido restante = R$ 2.120,00.',
    pontos_atencao:
      'Documentar o evento (nota de devolução/anulação) — sem documento fiscal idôneo o estorno não se formaliza nem do lado de cá nem do de lá. Hipóteses específicas (perda, roubo, deterioração) têm regra própria no art. 47, §§ 6º e 7º.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art57-uso-consumo-pessoal',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 57',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Uso ou consumo pessoal: a lista do que NÃO dá crédito',
    titulo: 'Gasto de sócio e "mimo" de empresa não gera crédito',
    explicacao_simples:
      'Não gera crédito o que é uso ou consumo pessoal: joias, obras de arte, bebidas alcoólicas, tabaco, armas, bens e serviços recreativos/esportivos/estéticos — e também o que a empresa fornece de graça ou barato para sócios, administradores, empregados e parentes até 3º grau (imóvel, carro, seguro, combustível).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Segregar no plano de contas despesas de uso pessoal (viagem de sócio com lazer, carro de uso misto sem controle): é vedação de crédito — continuar apropriando vira passivo tributário. A LC 227/2026 adicionou à lista os gastos de aquisição/manutenção desses bens.',
    exemplo_numerico:
      'Distribuidora de bebidas compra estoque de R$ 100.000,00 com R$ 26.500,00 de imposto: gera crédito (uso na atividade). O mesmo distribuidor compra R$ 2.000,00 de vinho para o happy hour da firma: R$ 530,00 de imposto SEM crédito — é consumo pessoal.',
    pontos_atencao:
      'O contrapeso é o § 3º: uso PREPONDERANTE na atividade econômica afasta a vedação (a joalheria credita joias; a distribuidora credita bebidas). Critérios de preponderância podem ser detalhados em regulamentação — redação ajustada pela LC 227/2026.',
    norma_relacionada: '',
  },
  // (b) NÃO INCIDÊNCIA E IMUNIDADES
  {
    chave: 'lc214-art6-nao-incidencia-lista',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 6º',
    livro: 'LC 214/2025',
    bloco: 'Não incidência e imunidades',
    tema: 'Não incidência: folha, participações, dividendos e entre estabelecimentos',
    titulo: 'Operações que não são consumo não pagam IBS/CBS',
    explicacao_simples:
      'O IBS/CBS é imposto sobre consumo, então não incide: nos salários (trabalho), na venda de participação societária, na transferência de bens entre filiais da mesma empresa, em fusão/cisão/incorporação, em dividendos e juros sobre capital, e nos rendimentos financeiros (que têm regime próprio para financeiras).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'financeiro', 'imobiliario'],
    },
    na_pratica:
      'Revisar fluxos internos do grupo: transferência entre filiais continua exigindo documento fiscal eletrônico, mas não é fato gerador. Confundir "não incidência" com "isenção" muda tudo — aqui não há imposto nem estorno de crédito automático da operação.',
    exemplo_numerico:
      'Indústria transfere R$ 200.000,00 em semi-acabados da fábrica para o CD no mesmo CNPJ: não incide IBS/CBS, mas emite NF-e de transferência. Se a folha mensal é R$ 500.000,00, nenhum IBS/CBS incide sobre ela (o imposto entra nas SAÍDAS da empresa, não na folha).',
    pontos_atencao:
      'Atenção à exceção: se o conjunto de atos (ex.: venda de participação embutida na entrega de bem) for, na essência, operação onerosa com bem/serviço, INCIDE (art. 6º, § 1º). Doações de bens que deram crédito podem ser tributadas pelo valor de mercado ou levar anulação de crédito — opção do contribuinte.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art9-imunidades-lista',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 9º',
    livro: 'LC 214/2025',
    bloco: 'Não incidência e imunidades',
    tema: 'Imunidades: entes públicos, religiosas, partidos, livros, música e ouro',
    titulo: 'A lista constitucional de quem não paga',
    explicacao_simples:
      'São imunes: fornecimentos da União/Estados/DF/Municípios, templos e entidades religiosas (e suas ações assistenciais), partidos, sindicatos, instituições de educação e assistência social sem fins lucrativos, livros/jornais/periódicos e papel de impressão, música brasileira, radiodifusão gratuita e ouro-ativo financeiro.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['servicos', 'comercio', 'industria'],
    },
    na_pratica:
      'Para clientes do terceiro setor e de educação: confirmar o enquadramento nos requisitos do art. 14 do CTN (documentação é cumulativa) — a imunidade vale, mas exige escrituração e destinação comprovadas. Fornecedores de livros/papel devem emitir nota destacando a imunidade.',
    exemplo_numerico:
      'Editora vende livro de R$ 80,00: sem IBS/CBS (imunidade). O papel comprado para imprimir, porém, tem imposto na entrada do GRÁFICO; a editora, em regra, não gera crédito sobre compra imune (art. 49) — o preço do papel precisa já refletir isso.',
    pontos_atencao:
      'Imunidade de entes públicos não alcança atividade econômica em concorrência com privados (ex.: estacionamento municipal pago). Requisitos documentais da imunidade do terceiro setor dependem de regulamentação complementar — manter ressalva de conformidade nos pareceres.',
    norma_relacionada: '',
  },
  // (c) TRANSIÇÃO 2026–2033
  {
    chave: 'lc214-art346-teste-2026',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 346 a 348',
    livro: 'LC 214/2025',
    bloco: 'Transição',
    tema: 'Ano-teste 2026: CBS 0,9% e IBS-teste compensáveis',
    titulo: 'O ensaio geral do novo sistema',
    explicacao_simples:
      'Em 2026 o sistema entra em teste: a CBS é cobrada a 0,9% e o IBS-teste é cobrado na alíquota definida pelo Comitê Gestor. Tudo o que a empresa recolhe no teste não é perdido: vira crédito compensável depois. É o ano para corrigir cadastro, nota e sistema sem o prejuízo ser grande.',
    vigencia_anos: [2026],
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Apurar e guardar os créditos do teste com controle próprio — eles são compensáveis na época regulamentada. Usar 2026 para testar a parametrização fiscal (cClassTrib, destaque, split payment) e medir o impacto de caixa do novo sistema.',
    exemplo_numerico:
      'Venda de R$ 1.000.000,00 em 2026: CBS-teste = 0,9% = R$ 9.000,00 recolhidos e registrados como crédito compensável. O comprador desses produtos toma crédito equivalente — a cadeia inteira ensaia o mecanismo.',
    pontos_atencao:
      'A alíquota do IBS-teste é definida pelo CGIBS e as regras de compensação dependem de regulamentação — não prometer "restituição imediata" ao cliente. Empresas do Simples também entram no teste, com repartição própria no DAS (CGSN 196).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art347-cbs-2027',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 347',
    livro: 'LC 214/2025',
    bloco: 'Transição',
    tema: 'CBS cheia em 2027: PIS/Cofins extintos, alíquota com desconto de 0,1 ponto',
    titulo: '2027: a CBS assume o lugar do PIS/Cofins',
    explicacao_simples:
      'De 2027 a 2028 a CBS é cobrada pela alíquota de referência fixada pelo Senado, com um desconto de 0,1 ponto percentual. PIS e Cofins acabam — e o IPI fica zerado (com reduções anuais na transição). É o primeiro ano de sistema novo de verdade: sem rede do teste.',
    vigencia_anos: [2027, 2028],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Reprecificar 2026→2027 com o cliente: a CBS cheia substitui PIS/Cofins, mas com base mais larga (quase tudo entra). Conferir contratos de longo prazo com cláusula de repasse tributário — virada de 2027 é o momento de maior risco de margem.',
    exemplo_numerico:
      'Venda de R$ 100.000,00 em 2027: se a alíquota de referência da CBS for 8,8%, aplica-se 8,8% − 0,1 = 8,7% → CBS = R$ 8.700,00. Comparam com PIS/Cofins antigos de ~9,25%: sobe a arrecadação efetiva, cai a "competição" entre regimes.',
    pontos_atencao:
      'A alíquota de referência é fixada por resolução do Senado — número fechado só em lei delegada/resolução; tratar todo valor como referência atualizável. Combustíveis em regime monofásico ficam fora do desconto de 0,1 ponto.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art361-ibs-transicao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 361 a 366',
    livro: 'LC 214/2025',
    bloco: 'Transição',
    tema: 'IBS faseado 2029–2033 e redução do ICMS/ISS',
    titulo: 'A dança do IBS e do ICMS/ISS',
    explicacao_simples:
      'A partir de 2029 o IBS entra gradualmente enquanto ICMS/ISS saem: 2029 = 10% do IBS pleno (ICMS/ISS a 90%), 2030 = 25% (80%), 2031 = 40% (70%), 2032 = 50% (60%) e 2033 = 100% IBS com ICMS/ISS extintos. Nos mesmos anos, a CBS sobe de 68,5% (2027/2028) até 100% em 2033.',
    vigencia_anos: [2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Montar tabela de alíquota efetiva total por ano para cada cliente (IBS parcial + CBS parcial) e revisar precificação a cada 1º de janeiro. Em 2029–2032 a empresa convive com DOIS sistemas no mesmo mês: apuração em dobro, escrituração em dobro.',
    exemplo_numerico:
      'Em 2029, alíquota plena de referência de 28% (soma IBS+CBS): efetiva = 28% × (68,5% CBS + 10% IBS) ≈ 22%. Em 2033 a mesma base pagaria 28% cheio. A diferença anual é o "degrau" que precisa entrar na precificação.',
    pontos_atencao:
      'Os percentuais são os da lei, mas a alíquota PLENA de referência depende de resolução do Senado (CBS) e do CGIBS (IBS) — a régua só fecha com essas deliberações. Regiões e setores com benefícios fiscais têm regras próprias de transição (fundo de compensação, creditamento presumido).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art31-split-payment',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 31',
    livro: 'LC 214/2025',
    bloco: 'Transição',
    tema: 'Split payment: o imposto sai no momento do pagamento',
    titulo: 'Quando o cliente paga, o imposto já é separado',
    explicacao_simples:
      'No split payment, o sistema de pagamento (banco, fintech, maquininha) separa o IBS/CBS da nota no momento da liquidação financeira e recolhe direto ao fisco — o fornecedor recebe o valor líquido. Isso garante o crédito do comprador (o débito nasce extinto) e muda o fluxo de caixa de quem vende.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Planejar o caixa com o desembolso do imposto ANTES do recebimento integral da venda: parcelamento em 30/60/90 dias passa a recolher imposto a cada liquidação (ou no vencimento, conforme regulamentação). Rever limites de crédito e prazos com fornecedores/clientes.',
    exemplo_numerico:
      'Venda de R$ 10.650,00 (R$ 10.000,00 líquidos + R$ 650,00 de IBS/CBS) recebida via Pix em 30 dias: na liquidação, R$ 650,00 vão direto ao fisco e R$ 10.000,00 ao vendedor. Hoje (ICMS/ISS) o imposto sai depois, na guia do mês — o timing de caixa muda.',
    pontos_atencao:
      'A abrangência (quais meios de pagamento, a partir de quando, exceções por setor e por porte) depende de regulamentação e da fase da transição — não tratar como universal em 2026. Para o COMPRADOR, split payment é bom: garante o crédito do art. 27.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art18-aliquota-referencia',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 18 a 21',
    livro: 'LC 214/2025',
    bloco: 'Transição',
    tema: 'Alíquotas de referência: quem fixa e quando',
    titulo: 'Quem decide a alíquota (e por que ela ainda pode mudar)',
    explicacao_simples:
      'A alíquota de referência da CBS é fixada por resolução do Senado; a do IBS, por resolução do Comitê Gestor (CGIBS). Durante a transição esses valores podem ser ajustados — qualquer simulação feita hoje trabalha com hipóteses, não com números definitivos.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'financeiro', 'imobiliario'],
    },
    na_pratica:
      'Padronizar a alíquota de referência usada nas simulações do escritório em um único lugar (planilha-parâmetro) com data de atualização — quando Senado/CGIBS deliberarem, trocar um número em vez de refazer todos os relatórios.',
    exemplo_numerico:
      'Simulação 2033 com referência total de 28%: cliente de R$ 1.000.000,00 de receita → imposto cheio estimado em R$ 280.000,00. Se a deliberação final fixar 26,5%, o mesmo cliente paga R$ 265.000,00 — a diferença é 100% função da referência usada.',
    pontos_atencao:
      'Nunca apresentar alíquota de referência como definitiva em relatório sem marcar "hipótese de trabalho". Alterações legislativas posteriores podem rebater nas alíquotas (art. 19 — mecanismo de recomposição da arrecadação).',
    norma_relacionada: '',
  },
  // (d) EXPORTAÇÃO
  {
    chave: 'lc214-art79-exportacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 79',
    livro: 'LC 214/2025',
    bloco: 'Exportação',
    tema: 'Exportação é imune e mantém todos os créditos',
    titulo: 'Vender para fora: zero imposto e crédito integral',
    explicacao_simples:
      'Exportação de bens e serviços é imune ao IBS/CBS e — diferente da isenção — mantém a integralidade dos créditos das compras. O saldo que sobra pode ser compensado ou ressarcido. É o desenho clássico de "imposto só no destino": o consumo ocorre lá fora.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['industria', 'comercio', 'servicos', 'agro'],
    },
    na_pratica:
      'Para exportadores, a meta operacional é transformar saldo credor em caixa rápido: acumular documentação (art. 40) e usar os prazos de 30/60 dias do art. 39. Segregar receita de exportação da interna desde a contabilidade primária.',
    exemplo_numerico:
      'Exportadora com R$ 500.000,00 de venda externa e R$ 200.000,00 de créditos no mês: imposto sobre a exportação = R$ 0,00; os R$ 200.000,00 de crédito permanecem — compensam com a venda interna ou viram pedido de ressarcimento.',
    pontos_atencao:
      'A imunidade é condicionada à saída efetiva do território (comprovação de embarque/serviço ao exterior) — não basta o cliente ser estrangeiro. Venda a trading para exportar tem regra própria (suspensão/creditamento).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art80-exportacao-servicos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 80',
    livro: 'LC 214/2025',
    bloco: 'Exportação',
    tema: 'Exportação de serviços: quando o serviço é "para fora"',
    titulo: 'Serviço exportado é só o que o destino consome',
    explicacao_simples:
      'O serviço é exportado quando o resultado é verificado no exterior — e situações ligadas ao consumidor final estarem lá fora (residência do adquirente, local de utilização do serviço) definem o tratamento. O ponto-chave do diagnóstico: onde o serviço é consumido, não onde o cliente mora.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos', 'tecnologia'],
    },
    na_pratica:
      'Mapear cada contrato de serviço internacional do cliente contra os critérios de exportação (destino do resultado, residência do adquirente): software licenciado, consultoria remota e BPO têm enquadramentos que podem divergir — documentar o raciocínio caso a caso.',
    exemplo_numerico:
      'Agência brasileira faz campanha para rede varejista que atua só no exterior, consumidor final lá fora: enquadra como exportação (imune, crédito mantido). Se o mesmo serviço beneficiar a operação da rede no Brasil, deixa de ser exportação — paga IBS/CBS aqui.',
    pontos_atencao:
      'Critérios finais (residência vs. local de utilização vs. destino do resultado) ainda são objeto de regulamentação — a LC dá as diretrizes, o regulamento fecha a régua. Não dar parecer definitivo de "serviço exportado" sem checar a regulamentação vigente.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art81-exportacao-pj',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 81',
    livro: 'LC 214/2025',
    bloco: 'Exportação',
    tema: 'Exportação para pessoa jurídica no exterior: regime próprio',
    titulo: 'Vender serviço para empresa de fora tem régua própria',
    explicacao_simples:
      'A exportação de serviços prestados a pessoa jurídica no exterior segue regime próprio: comprovada a operação e o destino do serviço, aplica-se o tratamento de exportação mesmo quando o serviço é executado do Brasil. É o caminho para tecnologia, design e consultoria vendendo para o mundo.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos', 'tecnologia'],
    },
    na_pratica:
      'Padronizar o dossiê de cada venda exterior (contrato, invoice, comprovante de recebimento, evidência de uso no exterior): é esse pacote que sustenta a imunidade na fiscalização e no pedido de ressarcimento de créditos.',
    exemplo_numerico:
      'Software house vende R$ 300.000,00/ano de licenças para matriz no exterior: imunidade de exportação com manutenção dos créditos (servidores, cloud). Economia estimada contra o sistema atual: PIS/Cofins de ~9,25% + ISS municipal sobre os R$ 300.000,00.',
    pontos_atencao:
      'Preços entre a filial brasileira e a matriz no exterior viram assunto de preços de transferência — a imunidade do IBS/CBS não isenta do dever de documentar o preço de mercado. Regulamentação do regime próprio ainda em detalhamento.',
    norma_relacionada: '',
  },
  // (e) REGIME REGULAR x OPTANTES
  {
    chave: 'lc214-art28-contribuinte',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 28',
    livro: 'LC 214/2025',
    bloco: 'Regimes e optantes',
    tema: 'Quem é contribuinte do IBS/CBS (e quem é só adquirente)',
    titulo: 'Contribuinte é quem vende; adquirente é quem compra',
    explicacao_simples:
      'Contribuinte é quem fornece bens ou serviços de forma habitual — ele recolhe o imposto nas vendas e toma créditos nas compras. Pessoa física comum e empresas fora do campo (ex.: quem só paga salário) são não contribuintes — e isso muda quem credita o quê na cadeia.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'O enquadramento como contribuinte define o desenho do crédito na cadeia: compra de não contribuinte (ex.: produtor rural pessoa física) segue regra específica de crédito presumido para o comprador. Conferir o cadastro de fornecedores sob essa ótica.',
    exemplo_numerico:
      'Restaurante compra R$ 5.000,00 de pescador artesanal (PF não contribuinte): sem imposto destacado, mas a lei dá crédito presumido ao comprador (arts. 168–169) — é o que impede a cadeia de alimentos de perder crédito na ponta produtora.',
    pontos_atencao:
      'PF pode ser contribuinte em situações específicas (atividade econômica habitual) — não generalizar "pessoa física nunca paga". Critérios de habitualidade e de equiparação dependem de regulamentação.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art139-simples-das',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 139 a 140',
    livro: 'LC 214/2025',
    bloco: 'Regimes e optantes',
    tema: 'Simples: DAS unificado e a opção pelo regime regular',
    titulo: 'Simples tem escolha: imposto por dentro ou por fora',
    explicacao_simples:
      'O optante do Simples continua recolhendo IBS/CBS dentro do DAS, com percentuais próprios por faixa — e seu cliente toma crédito do valor equivalente ao recolhido no regime único. O que mudou: o optante PODE escolher apurar IBS/CBS pelo regime regular (destacando na nota e creditando normalmente), sem sair do Simples nos demais tributos.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['simples', 'pj', 'mei'],
      regimes: ['simples', 'lucro_presumido', 'lucro_real'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Para cada cliente do Simples, comparar os dois mundos: DAS (simplicidade, crédito menor para o cliente dele) x regime regular (mais trabalho, mas crédito pleno e nota mais competitiva para vender a grandes compradores). A opção é semestral — pode testar um semestre.',
    exemplo_numerico:
      'Empresa do Simples vende R$ 10.000,00. No DAS, recolhe R$ 600,00 de IBS/CBS (percentual da faixa) e o cliente abate R$ 600,00. No regime regular, destaca R$ 2.650,00 (26,5%) e o cliente abate R$ 2.650,00 — o produto fica mais barato para o comprador grande, mas a apuração é mais complexa.',
    pontos_atencao:
      'Regras de repartição do DAS, percentuais por faixa e janelas de opção seguem detalhamento do CGSN (Resolução 196 e seguintes) — conferir as tabelas do ano antes de simular. MEI tem tratamento específico e limites próprios.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art168-credito-presumido',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 168 e 169',
    livro: 'LC 214/2025',
    bloco: 'Regimes e optantes',
    tema: 'Crédito presumido: produtor rural e transportador autônomo',
    titulo: 'Compra de quem não cobra imposto também dá crédito',
    explicacao_simples:
      'Quando a cadeia compra de quem não é contribuinte (produtor rural pessoa física, transportador autônomo), não há imposto na nota — então a lei cria crédito presumido para o COMPRADOR, com percentual fixado em regulamentação. É o remendo que impede a não cumulatividade de quebrar na ponta artesanal da cadeia.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['agro', 'industria', 'comercio'],
    },
    na_pratica:
      'Cadastrar fornecedores não contribuintes com a documentação completa (CPF/CNPJ, município, atividade): o crédito presumido depende de enquadramento correto e de regulamentação que fixa percentuais — manter-se na régua oficial, não em estimativas.',
    exemplo_numerico:
      'Cooperativa compra R$ 100.000,00 de produtor rural PF: sem imposto na nota, mas com percentual presumido (ex.: ilustrativo 5%) o crédito do comprador seria R$ 5.000,00 — o valor real depende do percentual fixado em regulamentação.',
    pontos_atencao:
      'Os PERCENTUAIS ainda dependem de regulamentação — todo cálculo com crédito presumido hoje é ilustrativo. Enquadramento indevido do fornecedor (rural PF que na prática é empresa) pode invalidar o crédito: validar caso a caso.',
    norma_relacionada: '',
  },
  // FORNECIMENTOS MÚLTIPLOS E NÃO ONEROSOS
  {
    chave: 'lc214-art5-nao-oneroso',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 5º',
    livro: 'LC 214/2025',
    bloco: 'Fornecimentos',
    tema: 'Brindes, bonificações e fornecimento de graça a sócios e empregados',
    titulo: 'De graça também paga imposto (em casos definidos)',
    explicacao_simples:
      'Fornecimento sem cobrança ou abaixo do mercado é tributado pelo valor de mercado em hipóteses específicas: brindes e bonificações, entrega de bens a sócios/administradores/empregados e seus parentes próximos, e devolução de capital em bens que deram crédito. Não é todo brinde: a lista é do artigo.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Rever política de brindes e bonificações no ERP: bonificação que consta da própria nota e não depende de evento posterior fica FORA da tributação — o desenho da nota decide o imposto. A LC 227/2026 reescreveu este artigo; conferir a redação vigente.',
    exemplo_numerico:
      'Distribuidor entrega 100 unidades de brinde compradas com crédito (custo R$ 2.000,00, imposto embutido): sobre o valor de mercado do brinde incide IBS/CBS — se o mercado paga R$ 3.000,00 por esse lote, imposto de teste 26,5% = R$ 795,00, SEM crédito novo.',
    pontos_atencao:
      'A LC 227/2026 flexibilizou casos (uso temporário por empregados, critérios simplificados opcionais a regulamentar) — regra em construção, revisar a cada fechamento. Brinde sem crédito na origem segue tratamento distinto.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art7-fornecimentos-multiplos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 7º',
    livro: 'LC 214/2025',
    bloco: 'Fornecimentos',
    tema: 'Nota com vários itens: especificar e separar tratamentos',
    titulo: 'Uma nota, vários impostos: cada item no seu quadrado',
    explicacao_simples:
      'Quando uma operação entrega bens E serviços juntos (ex.: venda com instalação), a nota deve especificar cada fornecimento e seu valor — salvo se todos tiverem o mesmo tratamento tributário ou se um for claramente principal e os demais acessórios. Cobrança misturada indevida? O fisco arbitra a base de cada um.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Revisar notas mistas do cliente (equipamento + instalação, software + suporte, material + mão de obra): o desenho do documento fiscal define se a instalação paga como bem ou como serviço — e a arbitragem do fisco é sempre no pior cenário.',
    exemplo_numerico:
      'Venda de ar-condicionado por R$ 8.000,00 + instalação por R$ 2.000,00: nota separa os dois valores (tratamentos distintos). Se vier cobrado "R$ 10.000,00 serviço", a base de cada fornecimento é ARBITRADA — risco de imposto sobre o todo pelo critério mais caro.',
    pontos_atencao:
      'Fornecimento acessório (meio para o principal) segue o tratamento do principal — o julgamento do que é "acessório" é o ponto sensível e pode ser detalhado em regulamentação. Documentar o critério adotado no cadastro fiscal do cliente.',
    norma_relacionada: '',
  },
]

migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('matriz_artigos')
    } catch (_) {}
    if (!col) return // coleção criada na 0094; sem coleção não há o que semear

    for (const a of ARTIGOS_LC214_LOTE1) {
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
      for (const a of ARTIGOS_LC214_LOTE1) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
