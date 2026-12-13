// 0104 — LOTE 6 (Local de Realização da Operação) — continuação da matriz artigo a artigo.
//
// DIVERGÊNCIA DO BRIEFING ANOTADA: a regra do "local de realização da operação"
// da LC 214/2025 NÃO está nos arts. 98–123 (que tratam de Zona de Processamento
// de Exportação — ZPE). A regra de local está no ART. 11 (Seção IV — Do Local da
// Operação), com §§ 1º a 10, com refinos relevantes da LC 227/2026:
//   inc. I   bem móvel material → entrega/disponibilização (§ 1º: não presencial =
//            destino final indicado pelo adquirente; veículo automotor = domicílio
//            principal do destinatário);
//   inc. II  imóvel e correlatos (intermediação, direito ligado ao imóvel) → local
//            do imóvel (§ 2º: imóvel em vários municípios = maior parte da área);
//   inc. III serviço físico sobre pessoa/Presencial → local da prestação (§ 5º:
//            prestado à distância → inc. X);
//   inc. IV  eventos → local do evento; inc. V serviços portuários/bem móvel →
//            local da prestação; inc. VI transporte de passageiros → início;
//            inc. VII transporte de carga → entrega;
//   inc. VIII exploração de via (pedágio) → proporcional à extensão da via;
//   inc. IX  telecom por cabos/fibras → local de instalação do terminal;
//   inc. X   regra geral (red. LC 227/2026): onerosa → domicílio principal do
//            adquirente; não onerosa → do destinatário;
//   §§ 3º, 4º e 6º: cadastro define domicílio principal; aquisições centralizadas
//            de multiestabelecimento → estabelecimento matriz; informação errada
//            do adquirente → diferença cobrada dele com acréscimos;
//   § 7º     água/gás/energia: consumo → entrega; não consumo → estabelecimento
//            principal do adquirente (red. LC 227/2026);
//   § 9º     mercado multilateral (CCEE) → estabelecimento do agente/devedor.
// O destino da operação assim definido é o que fixa Estado/Município que recebem
// o IBS (art. 15: alíquota do Estado de destino + do Município de destino; DF
// sozinho) — o "interessestadual" da reforma é isso: a operação muda de UF, a
// alíquota e a receita seguem o DESTINO, não a origem.
//
// Base textual: LC 214/2025, art. 11 (Seção IV), art. 15 e art. 12 (momento/base),
// conforme LC 227/2026 (texto oficial: planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm).
// Regulamentação: Decreto 12.955/2026 (CBS) e Resolução CGIBS (Regulamento do IBS,
// art. 468 reproduz o art. 15) — detalhes de aplicação dependem de regulamento.
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é
// API do client SDK — NÃO existe aqui). Idempotente: pula a chave existente.

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const ANOS_REGIME = [2027, 2028, 2029, 2030, 2031, 2032, 2033]
const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const ARTIGOS_LOTE6_LOCAL_OPERACAO = [
  {
    chave: 'lc214-art11-local-operacao-regra-geral-bem-movel',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 11, I e § 1º',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Local de realização: mercadoria tributa no local da entrega ao destinatário — em venda não presencial, o destino final indicado pelo comprador',
    titulo: 'Mercadoria tributa onde é entregue: o destino manda, não a origem',
    explicacao_simples:
      'O IBS/CBS é imposto NO DESTINO: a operação com mercadoria (bem móvel material) considera-se realizada no local da entrega ou disponibilização do bem ao destinatário — não no local da fábrica ou da loja. É isso que define qual Estado e qual Município recebem a receita do IBS e qual alíquota estadual/municipal se aplica. Em venda não presencial (e-commerce, televendas), o local da entrega é o destino final indicado pelo comprador: se quem vende contratou o frete, o destino é o que o comprador indicou a ele; se o comprador contratou o transporte próprio, é o destino indicado ao transportador. Veículo automotor tem regra própria: o local é o domicílio principal do destinatário.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples', 'mei', 'pf'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'agro'],
    },
    na_pratica:
      'Na nota de saída, o campo de destino tem que vir CORRETO: venda com remessa a outro Estado = operação interestadual com alíquota do Estado de destino, não da filial vendedora. Exemplo: indústria de São Paulo vende e entrega em Belo Horizonte — o IBS da operação pertence a Minas (Estado de destino + município de destino), mesmo que a nota saia da fábrica de SP. Conferir cadastro de endereços de entrega: endereço genérico da matriz distorce o rateio do imposto.',
    exemplo_numerico:
      'Venda de R$ 100.000,00 em 2033 (IBS de referência ~17,81% somando Estado + Município de destino, ilustrativo): se o destino é outro Estado, aplica-se a alíquota do Estado de destino — a receita do IBS é do destino; a CBS (federal, ~8,8% no exemplo) é igual em qualquer lugar: 100.000 × 26,5% ≈ R$ 26.500,00 de IBS/CBS destacado, rateado ao destino. Se a nota sair com destino errado (origem em vez de destino), o imposto cai no Estado errado — erro de repasse, não de cálculo.',
    pontos_atencao:
      'Operação não presencial: destino final indicado pelo ADQUIRENTE — ao fornecedor (frete CIF) ou ao terceiro transportador (frete FOB); nota com "transporte por conta do remetente" sem endereço de entrega plenamente identificado é fonte de erro de rateio. Veículo automotor: domicílio principal do destinatário (não a entrega física). Bem apreendido/leilão judicial: local da constatação da irregularidade. Alíquotas efetivas por Estado/Município dependem de deliberação — usar faixas ilustrativas.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art11-servicos-fisicos-presenciais-eventos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 11, III, IV e V',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Serviço presencial sobre pessoa, evento e serviço sobre bem móvel: local da prestação/evento — destino segue onde o serviço acontece',
    titulo: 'Serviço que acontece num lugar: tributa nesse lugar',
    explicacao_simples:
      'Quando o serviço é FÍSICO e PRESENCIAL, o local de realização é onde ele acontece: serviço prestado sobre a pessoa (corte de cabelo, consulta, massagem) = local da prestação; organização de feiras, congressos e espetáculos = local do evento; serviço sobre bem móvel material e serviços portuários = local onde o serviço é prestado. Diferente da mercadoria (entrega), aqui o "destino" é o palco da execução — a receita do IBS vai para o Estado/Município onde o serviço se materializa.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos', 'saude', 'educacao', 'transporte'],
    },
    na_pratica:
      'Empresas que prestam serviço em mais de um local (equipes externas, obras, eventos itinerantes) precisam segregar a receita por local de execução — é disso que depende o rateio do IBS. Exemplo: organizadora de congressos que monta evento em Curitiba com contratante de São Paulo: o IBS da operação é do local do evento (Curitiba), não do cliente (SP). Setores com redução (saúde, educação) mantêm a regra de local — a redução muda a alíquota, não o destino.',
    exemplo_numerico:
      'Clínica de fisioterapia executa serviço presencial em cliente na unidade de outra cidade: fatura de R$ 5.000,00 com base reduzida a 60% e alíquota 26,5% → 5.000 × 60% × 26,5% = R$ 795,00 de IBS/CBS — rateado ao município ONDE o serviço foi executado. Se a execução fosse à distância (teleatendimento), a regra muda para o domicílio principal do adquirente (ver registro do inciso X).',
    pontos_atencao:
      'O § 5º do art. 11 muda tudo quando há prestação À DISTÂNCIA, ainda que parcial: aplica-se a regra geral do inciso X (domicílio principal do adquirente) — híbrido (presencial + à distância) pode cair no inciso X; classificar pela natureza dominante. Serviços com sede em um Estado e execução em outro exigem cadastro de locais de execução no emissor. Tratamento setorial (saúde/educação) e rateio municipal dependem de regulamentação (Decreto 12.955/2026 para CBS; Regulamento do IBS).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art11-bens-imoveis-correlatos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 11, II e § 2º',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Imóvel e operações correlatas (intermediação, serviço sobre imóvel, direito ligado a imóvel): local onde o imóvel está situado',
    titulo: 'Imóvel tributa onde o imóvel está — nem venda, nem aluguel, nem intermediação fogem',
    explicacao_simples:
      'Operação com bem imóvel — e tudo que anda junto com ele: bem móvel imaterial relacionado ao imóvel, serviço prestado fisicamente sobre ele (obra, reforma) e serviço de administração/intermediação — considera-se realizada no local ONDE O IMÓVEL ESTÁ SITUADO. Vende-se imóvel em Recife para comprador de Curitiba: o IBS é do imóvel (Recife), não do comprador nem da imobiliária. Se o imóvel se espalha por mais de um município, o local é o município onde está a maior parte da área.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario', 'servicos'],
    },
    na_pratica:
      'Corretoras e administradoras com carteira em vários municípios precisam segregar receita por município do imóvel (inclusive na intermediação e administração). Construtora que entrega unidades em outro Estado: operação interestadual para efeito de IBS estadual, mas o MUNICÍPIO de destino é o do imóvel. Exemplo: imobiliária de SP intermedia venda de apartamento em Santos — receita de intermediação tributa com destino Santos (local do imóvel).',
    exemplo_numerico:
      'Venda de imóvel de R$ 800.000,00 situado em Santos: IBS/CBS = 800.000 × 26,5% = R$ 212.000,00 (no regime cheio, 2033) com destino Santos — ainda que vendedor e comprador sejam de outros Estados. Aluguel mensal de R$ 3.500,00 do mesmo imóvel: 3.500 × 26,5% = R$ 927,50, destino Santos. A comissão de intermediação de R$ 24.000,00 (3%): 24.000 × 26,5% = R$ 6.360,00, também destino Santos (serviço de intermediação de bem imóvel, inc. II).',
    pontos_atencao:
      'Imóvel em mais de um município: local = município da maior parte da área (§ 2º) — frações podem gerar discordância de enquadramento; documentar a planta com percentuais. A locação por PF com receita de aluguel tem regras de enquadramento próprias (arts. 251 e seguintes — ver registros do bloco Imobiliário dos lotes anteriores, não duplicar aqui). Reduções setoriais do imobiliário (ex.: redutor de 70% na locação, art. 261) mudam o cálculo, não o local.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art11-transportes-vias-terminal',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 11, VI, VII, VIII e IX',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Transporte de passageiros e carga, pedágio/vias e telecom por cabo: início da viagem, entrega da carga, extensão da via e terminal instalado',
    titulo: 'Transporte, pedágio e telecom: cada serviço tem seu ponto de destino',
    explicacao_simples:
      'Serviços de infraestrutura têm regras de local próprias: transporte de PASSAGEIROS = local do INÍCIO da viagem (o bilhete de SP ao RJ tributa em SP); transporte de CARGA = local da ENTREGA ao destinatário (segue a regra do destino, como mercadoria); exploração de via com pedágio = rateio proporcional à extensão da via em cada Estado/Município; telecomunicações por cabos, fios e fibras = local de instalação do TERMINAL. Ou seja: mesmo setor, destinos diferentes conforme o serviço.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['transporte', 'servicos'],
    },
    na_pratica:
      'Transportadora precisa segregar a receita por local de ENTREGA de cada nota (não pela sede do contratante): carga que sai de SP e entrega em BA → destino BA. Operadora de ônibus segregando por local de embarque. Concessionária de rodovia que atravessa 3 municípios rateia o pedágio proporcionalmente à extensão em cada ente. Provedor de internet fibra: destino = endereço de instalação do terminal (assina em outro Estado? o IBS vai para lá).',
    exemplo_numerico:
      'Frete de R$ 10.000,00 com coleta em Campinas e entrega em Feira de Santana (BA): IBS/CBS = 10.000 × 26,5% = R$ 2.650,00 com destino BA (local da entrega da carga). Passagem aérea rodoviária de R$ 200,00 embarcando em SP: o IBS do trecho é do local de início (SP), mesmo com desembarque no RJ. Pedágio de R$ 15,00 em via que corta 2 municípios: rateio proporcional à extensão da via em cada município (dados da concessão definem a fatia).',
    pontos_atencao:
      'Transporte DUTOVIÁRIO de gás natural tem regra própria (art. 11, § 10) — não confundir com carga rodoviária. Bases e rateios setoriais do transporte (crédito presumido de frete autônomo, art. 169 — registro do Lote 1) são outra camada: local não muda por causa da redução. Rateio por extensão de via e definição de "terminal" em telecom dependem de regulamentação e de dados cadastrais da operadora.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art11-regra-geral-inciso-x-domicilio-principal',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 11, X, §§ 3º e 5º',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Regra geral do que não tem inciso próprio (inclui serviços à distância e digitais): local do domicílio principal do adquirente — destino segue o comprador',
    titulo: 'Sem regra especial? O imposto segue o comprador (domicílio principal)',
    explicacao_simples:
      'Para tudo que não se encaixa nos incisos anteriores — a regra geral, com redação dada pela LC 227/2026 — o local de realização é o domicílio principal do ADQUIRENTE (se ele mora no país); se o adquirente é de fora, o do destinatário residente no país; operação não onerosa (grátis, sem contraprestação) → domicílio principal do destinatário. Na prática, é onde serviços à distância, licenciamentos, softwares e programas de computador "caem" quando não há regra mais específica: o destino da operação segue o cliente, não a sede do fornecedor.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos', 'comercio', 'industria'],
    },
    na_pratica:
      'SaaS, licenciamento de software, cessão de direitos e serviços B2B à distância: o destino é o CNPJ/CPF do comprador (domicílio principal, conforme cadastro). Fornecedor nacional de software em SP vendendo para cliente no RS: IBS com destino RS — operação interestadual para o IBS. O § 5º puxa para cá também serviços presenciais prestados à distância (ainda que parcialmente) — telemedicina, e-learning com tutoria remota.',
    exemplo_numerico:
      'Assinatura mensal de SaaS de R$ 2.000,00 vendida por empresa de SP a cliente no RS (2033): IBS/CBS = 2.000 × 26,5% = R$ 530,00, destino = domicílio principal do adquirente (RS). Se o mesmo software for licenciado sem contraprestação (parceria): destino = domicílio do destinatário. Cliente de fora do país contratando destinatário no Brasil: destino = domicílio do destinatário brasileiro.',
    pontos_atencao:
      'Antes da LC 227/2026 (13/01/2026) o inciso X apontava direto para "adquirente, nas operações onerosas / destinatário, nas não onerosas" — a redação nova detalhou o destino para adquirente residente e destinatário quando o adquirente é de fora; conferir a redação vigente antes de parecer. O domicílio principal é o do CADASTRO (§ 3º) — cadastro desatualizado do cliente vira cobrança a menor e diferença exigida do ADQUIRENTE (§ 6º). Regras de plataformas digitais/marketplace e retenção na fonte dependem de regulamentação (Decreto 12.955/2026 para CBS; Regulamento do IBS).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art11-centralizacao-multimunicipal-cadastro',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 11, §§ 3º, 4º e 6º',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Aquisições centralizadas de grupo multiestabelecimento e erro de cadastro: domicílio principal = estabelecimento matriz; diferença é cobrada do adquirente',
    titulo: 'Grupo com filiais: quem centraliza compras concentra o imposto na matriz',
    explicacao_simples:
      'Três regras de operação prática: (1) o domicílio principal do adquirente é o que consta do CADASTRO; (2) contribuinte do regime regular com VÁRIOS estabelecimentos que compra de forma CENTRALIZADA considera os serviços de telecom (inc. IX) e a locação de bem móvel fornecidos no domicílio principal — que é o estabelecimento matriz; (3) se o adquirente informar dados errados e pagar imposto a menor, a DIFERENÇA é exigida DELE, com acréscimos legais. Ou seja: a centralização é permitida, mas a responsabilidade pela informação é do comprador.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Grupos que concentram licenças de software, telecom e locação de frota na matriz passam a gerar TODA a receita de IBS dessas operações no município da matriz — planejar o impacto no rateio interestadual (Estado de destino perde/altera receita nas compras centralizadas). Manter cadastro de endereços impecável: dado errado do comprador não desculpa — a diferença é cobrada dele. Rever contratos de fornecimento que citam endereço de faturamento diferente do domicílio principal.',
    exemplo_numerico:
      'Grupo com matriz em SP e 8 filiais centraliza licenças de software (R$ 50.000,00/mês) e locação de veículos (R$ 30.000,00/mês) na matriz: IBS/CBS = 80.000 × 26,5% = R$ 21.200,00 TODOS com destino SP (estabelecimento matriz), mesmo que o uso das licenças seja nas filiais de outros Estados. Se o grupo informar domicílio errado e pagar R$ 1.000,00 a menos, o fisco cobra a diferença do adquirente + acréscimos.',
    pontos_atencao:
      'A regra de centralização vale para o REGIME REGULAR e para as aquisições sem vedação de crédito — operações com crédito vedado (arts. 88 e seguintes, Lote 2) ficam fora; conferir o enquadramento antes de centralizar. Locação de bem móvel e serviços de telecom (inc. IX) são os dois casos do § 4º, I — não estender a outras operações por analogia. Definição de "estabelecimento matriz" e cruzamento de cadastros dependem de regulamentação (Regulamento do IBS/CBS).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art11-energia-agas-telecom-consumo',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 11, § 7º (e §§ 8º a 10)',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Água, gás e energia elétrica: consumo tributa na entrega; não consumo (geração, transmissão, distribuição) no estabelecimento principal do adquirente',
    titulo: 'Energia para consumo é na tomada; energia para produzir é na matriz',
    explicacao_simples:
      'Setor energético tem regra em duas vias: quando a operação é destinada ao CONSUMO (casa, comércio usando luz e água), o local de realização é o da entrega ou disponibilização — o ponto de consumo. Quando NÃO há efetivo consumo (redação da LC 227/2026) — geração, transmissão, distribuição, comercialização entre agentes — o local é o estabelecimento principal do adquirente. E nos mercados multilaterais (leilões, CCEE), o local é o estabelecimento do agente/devedor da liquidação financeira.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'agro', 'comercio', 'servicos'],
    },
    na_pratica:
      'Distribuidora de energia separa: faturamento de consumo (residencial/comercial) → destino do ponto de entrega; operações entre agentes de geração/transmissão/comercialização → estabelecimento principal do adquirente. Indústria que compra energia para PRODUÇÃO (não consumo final) tem a compra localizada no estabelecimento principal dela — muda o destino do IBS estadual das compras de energia entre UFs. Água e gás canalizado seguem a mesma lógica do § 7º.',
    exemplo_numerico:
      'Consumidor/comércio em Goiânia, fatura de energia de R$ 20.000,00 (uso): IBS/CBS = 20.000 × 26,5% = R$ 5.300,00 com destino Goiânia (entrega/disponibilização). Indústria de PE compra energia de comercializadora de SP para movimento industrial (não consumo final): local = estabelecimento principal da indústria (PE). Leilão de energia na CCEE: estabelecimento do agente em posição devedora da liquidação.',
    pontos_atencao:
      'A fronteira consumo/não consumo é a pegadinha central do § 7º — redação dada pela LC 227/2026; classificar pela finalidade da aquisição e documentar. Transporte dutoviário de gás natural tem regra própria (§ 10). Bases e detalhes do mercado multilateral (§ 9º) dependem da regulamentação setorial (Regulamento do IBS) — usar exemplos como ilustrativos.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art11-art15-destino-aliquota-rateio',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 15 e art. 11',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Do destino sai a alíquota: IBS = alíquota do Estado de destino + do Município de destino (ou DF) — o local do art. 11 define o rateio entre entes',
    titulo: 'O local não é detalhe: é ele que decide qual Estado e município recebem o imposto',
    explicacao_simples:
      'A alíquota do IBS de cada operação é a soma da alíquota do ESTADO DE DESTINO com a do MUNICÍPIO DE DESTINO (ou a alíquota do DF quando ele é o destino) — e o parágrafo único do art. 15 manda: o "destino da operação" é o local da ocorrência da operação definido pelo art. 11. Por isso o local de realização é o coração do rateio federativo: erro de local = imposto entregue ao ente errado (com a operação correta do lado do contribuinte, mas o repasse distorcido). A CBS é federal — não depende do destino.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      'Parametrizar o emissor com tabela de alíquotas por Estado/Município de destino (IBS estadual + municipal somados) e validar o campo de destino em 100% das notas de operações interestaduais. A simulação no sistema (Calculadora/Diagnóstico) deve usar a UF de destino, não a de origem, quando a operação é interestadual. Conferir mensalmente o consolidado de destino por UF x cadastro de clientes.',
    exemplo_numerico:
      'Venda interestadual de R$ 200.000,00 em 2033: IBS = soma da alíquota do Estado de destino + do município de destino (ilustrativo: ~17,81% de referência nacional dividida entre entes) e CBS ~8,8% — total ~26,5% = R$ 53.000,00 destacados; a fatia do IBS (~R$ 35.620,00) vai para os entes de DESTINO; a CBS (~R$ 17.380,00) é federal. Mesma venda com destino no DF: alíquota única do DF no lugar da soma Estado+município.',
    pontos_atencao:
      'As alíquotas por ente dependem de deliberação (Senado/Comitê Gestor) — os percentuais do exemplo são ilustrativos e seguem a régua de referência da LC 227/2026. O Regulamento do IBS (Resolução CGIBS, art. 468) reproduz a regra do destino — conferir a versão vigente. Exportação e operações com o exterior têm regra própria de não incidência (arts. 66 e seguintes — Lote 3): o "destino exterior" fora do IBS não é erro de local. Divergência de local entre vendedor e comprador = risco de cobrança a menor exigida do adquirente (§ 6º do art. 11).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art11-checklist-local-realizacao-operacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 11 a 15',
    livro: 'Local de Realização da Operação',
    bloco: 'Local de Realização da Operação',
    tema: 'Checklist do bloco Local de Realização: conferir destino em cada nota, cadastro de clientes, rateio de estados e regras especiais por setor',
    titulo: 'Checklist do contador: o destino da operação em dia, nota por nota',
    explicacao_simples:
      'Fechando o bloco com a leitura prática, a rotina do contador muda de pergunta: antes era "qual a alíquota?", agora é "PARA ONDE vai a operação?" — porque o destino define Estado/Município que recebem o IBS e a alíquota aplicada. Checklist por cliente: (1) mercadoria: o local da entrega é o endereço real do destinatário (não a matriz)? (2) serviço presencial: onde foi executado? (3) serviço à distância/digital: domicílio principal do adquirente está correto no cadastro? (4) imóvel: município do imóvel (maior área se rústico multi-município)? (5) transporte: início (passageiros) x entrega (carga)? (6) energia/água: consumo x não consumo? (7) grupo com compras centralizadas: matriz concentrando o imposto?',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      'Rodar o checklist na entrada de cada nota e na emissão de cada saída com destino diferente da sede; nos anos 2026-2027 usar o período de teste (CBS-teste de 0,9% em 2026 e transição do IBS de 2029 em diante) para calibrar cadastros e emissores sem risco material — em 2027 o regime regular começa com a CBS integral e a regra de local já precisa estar certa. Cruzar o consolidado mensal de IBS por UF de destino com o cadastro de clientes: divergência = cadastro desatualizado ou nota com destino errado.',
    exemplo_numerico:
      'Comércio eletrônico com clientes em 5 UFs, faturamento de R$ 1.000.000,00/mês em 2033: com o destino correto nas notas, o IBS (~17,81% ilustrativo = R$ 178.100,00) se rateia exatamente entre os Estados de entrega; com 15% das notas com destino errado (matriz), ~R$ 26.715,00 de receita de IBS vai para o Estado errado — risco de cobrança a menor da diferença contra o adquirente (art. 11, § 6º) e retrabalho de rateio.',
    pontos_atencao:
      'Este registro é guia prático do bloco, não norma nova: as regras são as do art. 11 (local) e do art. 15 (alíquota de destino). Em 2026 a sistemática é de teste (CBS-teste) — a regra de local do regime regular atinge o dia a dia a partir de 2027; usar o teste para calibrar. Redução de alíquota por setor (saúde, educação, imobiliário etc.) muda o cálculo, NUNCA o local. Detalhes de rateio, cadastro e fiscalização dependem de regulamentação (Decreto 12.955/2026 para CBS; Regulamento do IBS — Resolução CGIBS).',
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

    for (const a of ARTIGOS_LOTE6_LOCAL_OPERACAO) {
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
      for (const a of ARTIGOS_LOTE6_LOCAL_OPERACAO) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
