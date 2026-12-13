// 0103 — LOTE 5 (Obrigações e IPTU substituto, LC 214/2025) — continuação da matriz artigo a artigo.
// Bloco dos arts. 130 a 155 (obrigações: documento fiscal, escrituração, conservação,
// responsabilização solidária/subsidiária, regras com o exterior) e do mecanismo do
// IPTU substituto do IBS (arts. 279 a 281 — município que descumpre regras gestoras).
//
// Já existiam de lotes anteriores (não recriar): arts. 140-153 (Lote 4 — Simples
// dispensado de escrituração), arts. 41-45/50 (créditos), arts. 251-253 (imobiliário).
//
// Base textual: LC 214/2025 conforme retificada e LC 227/2026 (competência municipal).
// O mecanismo exato de aplicação do IPTU substituto (art. 280: quem paga, como se
// liquida, se é crédito) depende de regulamentação do Comitê Gestor — marcado nos
// pontos_atencao. Anos de vigência seguem o cronograma da transição (regime cheio
// a partir de 2033, quando a substituição se torna relevante na prática).
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é
// API do client SDK — NÃO existe aqui). Idempotente: pula a chave existente.

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]
const ANOS_REGIME = [2027, 2028, 2029, 2030, 2031, 2032, 2033]
const ANOS_CHEIO = [2033]

const ARTIGOS_LOTE5_OBRIGACOES = [
  {
    chave: 'lc214-art130-obrigacoes-documento-fiscal',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 130',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'Contribuinte EMITE documento fiscal em toda operação — nota é a base do sistema de crédito e da apuração',
    titulo: 'Sem nota, não há sistema: emissão de documento fiscal em toda operação',
    explicacao_simples:
      'O IBS/CBS funciona por nota: quem vende emite documento fiscal em TODA operação (venda, locação, serviço) e é nele que o comprador identifica o crédito dele. Diferente de hoje, a nota deixa de ser formalidade e vira o motor do imposto — sem documento fiscal não há crédito para o adquirente e a apuração do vendedor não fecha. Inclui exportação e operações desoneradas: também têm documento fiscal, só que sem destaque de imposto.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario'],
    },
    na_pratica:
      'Implantar com o cliente a rotina "toda saída tem nota" — inclusive locação de imóvel enquadrada no art. 251 e venda de ativo. Revisar o cadastro de clientes (CPF/CNPJ e identificação do adquirente) porque é disso que depende o crédito do comprador. Exemplo: locador com 5 imóveis no enquadramento do art. 251 emite NFS-e de aluguel mensal com IBS/CBS destacado — R$ 3.000,00 de aluguel × 26,5% = R$ 795,00 de destaque; sem a nota, o inquilino PJ não credita nada.',
    exemplo_numerico:
      'Prestador de serviços emite NFS-e de R$ 10.000,00 em 2033 com alíquota de referência 26,5%: destaque de IBS/CBS = 10.000 × 26,5% = R$ 2.650,00. O cliente PJ que contratou toma R$ 2.650,00 de crédito — só porque a nota saiu correta. Nota antiga/sem destaque = crédito zero para o comprador, mesmo com a operação tributada.',
    pontos_atencao:
      'O layout e as exigências do documento fiscal (o que destacar, campos, modelo NFS-e/DF-e unificado) dependem de regulamentação — Decreto 12.955/2026 regulamenta a CBS e atos posteriores complementam o modelo; validar o layout vigente antes de parametrizar o emissor. MEI/Simples: obrigação de emitir já existe no regime atual — o que muda é o destaque do crédito do comprador (art. 149). Operação para PF consumidor final também tem documento fiscal — a dispensa atual de nota ao consumidor não é automática no regime novo; aguardar regulamentação.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art131-obrigacao-acessoria-escrituracao',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 131',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'Escrituração eletrônica das operações (débitos, créditos, apuração) — obrigação acessória do regime regular',
    titulo: 'Escrituração digital: o cliente precisa "contabilizar" IBS/CBS nota a nota',
    explicacao_simples:
      'Quem apura pelo regime regular tem de LANÇAR cada nota no sistema de escrituração do imposto novo: saídas geram débito, entradas geram crédito, e a apuração sai desses lançamentos. É o equivalente aos livros fiscais de hoje, mas eletrônico e ligado à nota. Sem escrituração em dia: sem crédito aproveitável, sem ressarcimento e com multa. Quem está no Simples/MEI fica de fora disso (art. 150).',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario'],
    },
    na_pratica:
      'Planejar a transição da escrituração como projeto: escolher o módulo do sistema contábil, treinar a equipe e definir o fluxo mensal (importar notas → conferir CST/CClassTrib → apurar). O custo de suporte mensal do cliente sobe — precificar. Exemplo: empresa com 300 notas/mês passa a precisar de conferência de destaque de IBS/CBS em 100% delas; 10 notas mal classificadas = crédito estornado e apuração refeita.',
    exemplo_numerico:
      'Comércio no mês de 2033: 300 notas de saída com débito total de R$ 79.500,00 e 240 notas de entrada com crédito de R$ 63.600,00. A escrituração eletrônica consolida: imposto a pagar = 79.500 − 63.600 = R$ 15.900,00. Faltou escriturar 20 entradas (crédito de R$ 5.300,00): o cliente pagaria R$ 21.200,00 — R$ 5.300,00 a mais por falha de lançamento.',
    pontos_atencao:
      'O detalhamento da escrituração (leiaute, prazo mensal de transmissão, módulo oficial) depende de regulamentação da RFB e do Comitê Gestor — o prazo de entrega mensal ainda não é fixo em lei; tratar como "definir em regulamento". Multa por atraso/acumulação também dependerá de regulamento. Não confundir com a dispensa do optante do Simples (art. 150 — registro próprio no Lote 4).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art132-conservacao-documentos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 132',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'Conservação de documentos fiscais e livros pelo prazo decadencial — prova do crédito e da apuração',
    titulo: 'Guardar tudo: documentos e livros pelo prazo de 5 anos',
    explicacao_simples:
      'O contribuinte tem de GUARDAR as notas, os comprovantes e os livros de apuração do IBS/CBS pelo prazo em que o fisco ainda pode cobrar (regra clássica de 5 anos). Isso vale para os dois lados: quem vende prova o imposto que destacou; quem compra prova o crédito que tomou. Perdeu o documento, perdeu (ou pode devolver) o crédito.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario'],
    },
    na_pratica:
      'Instituir arquivo digital organizado por competência (XML de todas as notas de entrada e saída + escrituração mensal) com retenção mínima de 5 anos — e conferir se o cliente não tem prazo maior por regra de IR/ICMS. Ao comprar empresa ou encerrar atividade: os documentos seguem como parte do passivo — sucessor precisa deles para defender créditos.',
    exemplo_numerico:
      'Indústria tomou crédito de R$ 63.600,00 em compras de 2027 e é fiscalizada em 2031. Sem os XMLs das notas de entrada, o fisco glosa o crédito de R$ 63.600,00 + multa. Com o arquivo completo (XML + escrituração), a glosa cai — o custo de guardar é centavos; o de perder é o crédito inteiro.',
    pontos_atencao:
      'O prazo exato de conservação do IBS/CBS segue a regra geral da lei (5 anos contados do fato gerador; em regra do lançamento — validar o texto do art. na LC 214, § 1º/§ 2º, com a redação da LC 227/2026). Guardar em formato legível e auditável (XML original, não só PDF). Documento de operação desonerada/exportação: guardar MESMO SEM imposto destacado — é a prova da desoneração.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art134-obrigacoes-exportacao-importacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 134 a 135',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'Obrigações específicas na exportação e na importação — prova do destino externo e recolhimento na entrada',
    titulo: 'Exterior: quem exporta prova o destino; quem importa recolhe na entrada',
    explicacao_simples:
      'Nas operações com o exterior a lei cobra deveres específicos: o EXPORTADOR tem de comprovar que a venda saiu do país (embarque, contrato, pagamento recebido) — sem prova, perde a desoneração e o ressarcimento. O IMPORTADOR recolhe IBS/CBS na entrada do bem ou serviço, junto com o desembaraço/registro — importou, paga na porta. Vale para pessoa física também: quem importa bem para uso próprio pode ser cobrado do imposto na entrada.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'agro', 'servicos'],
    },
    na_pratica:
      'Para o exportador: montar dossiê por embarque (conhecimento de embarque, invoice, contrato, comprovante de ingresso de divisas) — é a base do ressarcimento/compensação e da defesa em fiscalização. Para o importador: incluir o IBS/CBS no custo de importação calculado ( landed cost ) e conferir a base de cálculo do registro na importação. Exemplo: importação de R$ 50.000,00 (valor aduaneiro) gera IBS/CBS de 50.000 × 26,5% = R$ 13.250,00 a recolher na entrada — antes de vender.',
    exemplo_numerico:
      'Distribuidor importa máquina de R$ 100.000,00 em 2033: IBS/CBS na importação = 100.000 × 26,5% = R$ 26.500,00, recolhido no registro da DI/DU-E. Como é insumo/imobilizado do negócio, esse valor vira CRÉDITO do importador na escrituração — a importação "paga na porta" e credita depois, pela mesma nota.',
    pontos_atencao:
      'Forma de comprovação da exportação de serviços (contrato, resultado no exterior) e o momento exato do recolhimento na importação dependem de regulamentação (RFB/Comitê Gestor). Base de cálculo da importação: valor aduaneiro + tributos + demais despesas até a entrega — confirmar composição final em regulamento. Pessoa física que importa bem (compras internacionais) está sujeita ao IBS/CBS na entrada — orientar sobre o custo total antes da compra.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art135-obrigacao-importacao-pf',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 135',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'PF que importa bem/serviço responde pelo IBS/CBS na entrada — inclusive compra internacional',
    titulo: 'Comprei de fora: a pessoa física também paga IBS/CBS na entrada',
    explicacao_simples:
      'A lei deixa claro que pessoa física que traz bem ou contrata serviço do exterior é responsável pelo IBS/CBS da importação — não é só empresa. Isso muda a conta do consumidor que compra em site internacional: além do imposto de importação que já existe, entra também o IBS/CBS na base. Vale para remessa expressa, encomenda postal e serviços digitais contratados de fora.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'servicos'],
    },
    na_pratica:
      'Orientar clientes PF que compram de sites internacionais: o preço final soma imposto na entrada (IBS/CBS + regras de importação vigentes) — comparar com a compra nacional que já embute 26,5%. Para empresas: importação por colaborador/representante em nome próprio gera problema — centralizar a importação no CNPJ para creditar.',
    exemplo_numerico:
      'PF compra curso online de empresa estrangeira por US$ 500 (≈ R$ 3.000,00). IBS/CBS na importação do serviço = 3.000 × 26,5% = R$ 795,00 a recolher na entrada (responsabilidade do importador). Comprando de fornecedor nacional, o R$ 795,00 de IBS/CBS já viria embutido no preço — mesmo custo final, caminho diferente.',
    pontos_atencao:
      'A sistemática de cobrança da PF (quem retém na fonte, se é na plataforma ou no recolhimento do próprio importador) depende de regulamentação — RFB e Comitê Gestor ainda vão definir o fluxo. Limite de minimis (isenção de remessas de baixo valor) é tema em discussão — não presuma isenção. Serviços digitais de fornecedor estrangeiro podem ter responsabilidade retentiva do pagador — aguardar regulamento.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art133-responsabilidade-solidaria',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 133',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'Responsabilidade solidária e subsidiária: quem responde pelo IBS/CBS quando o contribuinte não paga',
    titulo: 'A responsabilidade pelo imposto não é só de quem vende',
    explicacao_simples:
      'Além do contribuinte (quem realiza a operação), a lei traz RESPONSAIS: pessoas que, por lei ou contrato, respondem pelo imposto junto com o contribuinte ou no lugar dele quando ele não paga. O desenho clássico: o adquirente pode ser responsabilizado se a nota estava errada e ele sabia; quem intermedia a operação pode responder se o imposto não entrou. Para o escritório, é a parte que define COM QUEM o fisco cobra quando o cliente não recolhe.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario'],
    },
    na_pratica:
      'Mapear nas operações do cliente quem aparece como responsável: intermediários (plataformas, marketplaces, traders), sucessoras (fusão/cisão) e adquirentes de imóvel/estabelecimento. Contratos de compra e venda e de intermediação passam a ter cláusula de responsabilidade tributária — revisar modelos. Exemplo: marketplace que intermedia venda de terceiro e sabe que o vendedor não destaca IBS/CBS pode ser cobrado junto — contrato deve prever o rateio.',
    exemplo_numerico:
      'Vendedor emite nota de R$ 100.000,00 com destaque de IBS/CBS de R$ 26.500,00 e não recolhe. Se o comprador comprovadamente sabia do descumprimento, a responsabilidade solidária alcança também o adquirente que se beneficiou do crédito indevido (R$ 26.500,00 glosado + multa). Com a devida diligência (conferência da nota e do recolhimento), o comprador não responde — diligência documentada é a defesa.',
    pontos_atencao:
      'A lista completa de responsáveis e o alcance de cada hipótese dependem do texto consolidado da LC 214 e da LC 227/2026 — conferir artigo por artigo antes de dar parecer; a distribuição de competência entre entes pode gerar cobrança por mais de um. Responsabilidade de plataforma/marketplace: tema em regulamentação — não assumir que o intermediário sempre responde (nem que nunca responde).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art279-iptu-substituto-mecanismo',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 279 a 281',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'IPTU substituto: município que descumpre regras gestoras do IBS vê o IPTU substituir o IBS sobre imóveis no seu território',
    titulo: 'IPTU substituto: o "imposto de troca" contra o município descumpridor',
    explicacao_simples:
      'Criaram uma regra de pressão contra o município que não segue as regras do IBS (não implanta a fiscalização, não repassa dados, descumpre decisões do Comitê Gestor): nesse caso, o IPTU do município SUBSTITUI o IBS nas situações previstas para imóveis — quem teria de pagar IBS na operação com imóvel passa a pagar o IPTU do lugar, no lugar. É um mecanismo de exceção, não a regra: só entra em vigor no município punido, com base em processo e definição do Comitê Gestor.',
    vigencia_anos: ANOS_CHEIO,
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['imobiliario', 'servicos'],
    },
    na_pratica:
      'Monitorar a lista de municípios que sofrem a substituição (ato do Comitê Gestor) e cruzar com a carteira: cliente com imóvel ou operação de locação/venda em município punido tem a operação de imóvel tributada por IPTU no lugar do IBS. Recalcular preço e crédito nesses municípios: crédito do adquirente pode mudar (IPTU não vira crédito do inquilino na lógica do IBS — validar em regulamento).',
    exemplo_numerico:
      'Locador PJ com imóvel em município X punido: aluguel de R$ 5.000,00/mês que sofreria IBS de 5.000 × 26,5% = R$ 1.325,00 passa a sofrer a alíquota de IPTU definida para a hipótese — se a alíquota de IPTU aplicável for 1,5%, a carga é R$ 75,00 no lugar (ilustrativo: base e alíquota do IPTU substituto são as do município/ato regulamentador, não as do IBS).',
    pontos_atencao:
      'Mecanismo DE PENDÊNCIA REGULAMENTÁRIA: a lista de descumprimentos que disparam a substituição, o procedimento do Comitê Gestor, a base de cálculo e a alíquota do IPTU substituto dependem de regulamentação — não existe ainda tabela publicada; os valores do exemplo são ilustrativos. Vale só para as situações previstas para IMÓVEIS (locação/venda enquadradas) — não substitui IBS de operações em geral. Confuso em debate público: o IPTU de rua NÃO é substituído pelo IBS — é o contrário: o IBS é substituído pelo IPTU no município punido.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art280-iptu-substituto-contribuinte',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 280',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'Quem paga o IPTU substituto é o contribuinte do IBS da operação com o imóvel — a troca não cria novo imposto para terceiros',
    titulo: 'O IPTU substituto troca o IBS, não inventa imposto novo',
    explicacao_simples:
      'Se a substituição entrar no município, quem paga é o MESMO contribuinte que pagaria o IBS daquela operação com imóvel (locador, vendedor) — só que recolhe pelo IPTU, na alíquota e base do município. Não é imposto a mais para o inquilino nem para terceiros: é uma troca de rótulo e de caixa (o dinheiro vai para o município punido em vez de ir para o fundo do IBS). Para o contribuinte, a mudança prática é de REGIME DE APURAÇÃO naquela operação: sai da apuração do IBS e entra na regra municipal.',
    vigencia_anos: ANOS_CHEIO,
    selos: {
      perfil: ['pj', 'pf'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'No município punido, segregar as receitas de imóvel (locação/venda enquadradas) da apuração do IBS e apurá-las pela regra de IPTU do município — exigir do município o ato que define base e alíquota. Ajustar contrato de aluguel (a nota deixa de destacar IBS/CBS nessas operações) e avisar o inquilino PJ que ele não credita mais sobre a linha.',
    exemplo_numerico:
      'Locador com 10 imóveis no município punido: receita mensal de R$ 40.000,00. Antes: IBS de 40.000 × 26,5% = R$ 10.600,00 com destaque na nota. Depois da substituição: IPTU substituto conforme base/alíquota do município (ex.: 1% da base apurada = R$ 400,00 — ilustrativo) e nota SEM destaque de IBS/CBS — o inquilino PJ perde o crédito de R$ 10.600,00 que tinha.',
    pontos_atencao:
      'Base de cálculo e alíquota do IPTU substituto dependem de regulamentação (ato do município + Comitê Gestor) — valores ilustrativos. O tratamento do crédito do adquirente nessas operações (se mantém, se zera, se vira algo compensável) depende de regulamentação — não prometer crédito ao inquilino no município punido. Existe hipótese de opção/contribuinte "obrigado a pagar" IPTU no lugar do IBS em situações específicas — conferir a redação consolidada do art. 280 antes de aplicar em caso concreto.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art130-155-checklist-obrigacoes',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 130 a 155',
    livro: 'LC 214/2025',
    bloco: 'Obrigações e IPTU substituto',
    tema: 'Checklist do bloco Obrigações e IPTU substituto: nota, escrituração, arquivo, exterior, responsáveis e monitoramento municipal',
    titulo: 'Checklist mensal de obrigações do regime regular (e o radar do IPTU substituto)',
    explicacao_simples:
      'Fechando o bloco com a leitura prática: o cliente do regime regular na reforma tem CINCO obrigações de base — (1) NOTA: toda operação com documento fiscal correto (é a base do crédito do adquirente); (2) ESCRITURAÇÃO: lançar nota a nota no sistema do imposto novo; (3) ARQUIVO: guardar XMLs e livros por 5 anos; (4) EXTERIOR: dossiê de exportação e recolhimento na importação; (5) RESPONSÁVEIS: contratos e operações revisados para quem responde junto. E o SEISMOGRAFO novo: vigiar se algum município da carteira entra na lista do IPTU substituto — isso muda a apuração de imóveis no local.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario'],
    },
    na_pratica:
      'Rodar a lista por cliente todo mês: 1) todas as saídas têm documento fiscal? 2) a escrituração do período foi transmitida e fechou sem diferença? 3) o arquivo do competência está completo (XML de entrada e saída)? 4) exportações/importações têm dossiê/recibo? 5) houve operação com responsabilidade solidária (plataforma, sucessão, intermediação)? 6) município de operações com imóvel entrou na lista do IPTU substituto? Automatizar o que der com rotina no sistema contábil.',
    exemplo_numerico:
      'Prestador PJ do Real, mês de 2033: 200 NFS-e emitidas com débito de R$ 53.000,00 (200 × R$ 1.000,00 × 26,5%), créditos de R$ 39.750,00 escriturados, XMLs arquivados, 1 exportação com dossiê completo (R$ 20.000,00 desonerados, mantendo R$ 5.300,00 de crédito proporcional), sem município punido na carteira — imposto a pagar do mês = 53.000 − 39.750 = R$ 13.250,00. Checklist verde = cliente blindado.',
    pontos_atencao:
      'Este artigo é guia prático do bloco, não norma nova: as regras são as dos arts. 130 a 155 e 279 a 281. Leiautes de escrituração, prazos mensais e modelo de documento fiscal dependem de regulamentação (Decreto 12.955/2026 para CBS + atos da RFB/Comitê Gestor) — marcar como "a definir" até publicação. O IPTU substituto tem desenho e disparo ainda não regulados — acompanhar o Comitê Gestor antes de aplicar em carteira. Art. 150 (dispensa do Simples) e arts. 140-153 já têm registros no Lote 4 — não duplicar.',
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

    for (const a of ARTIGOS_LOTE5_OBRIGACOES) {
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
      for (const a of ARTIGOS_LOTE5_OBRIGACOES) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
