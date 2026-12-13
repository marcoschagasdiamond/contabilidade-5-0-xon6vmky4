// 0105 — LOTE 7 (Regimes Específicos por Setor, LC 214/2025) — continuação da matriz artigo a artigo.
// Bloco do Título V da LC 214/2025 (regimes específicos, arts. 172 a 307) cobrindo os setores
// pedidos: combustíveis (monofasia ad rem, arts. 172-180), energia elétrica e telecomunicações
// (fora do IS — art. 413; cadeia regular), saúde (serviços com redução de 60% — arts. 128/130;
// planos de assistência à saúde — arts. 234-238), medicamentos e dispositivos médicos, educação
// (art. 128, I), bares e restaurantes (arts. 273-276), hotelaria e parques (arts. 277-283),
// transporte coletivo (arts. 284-287) e agências de turismo (arts. 288-291).
//
// Numeração CONFERIDA na fonte (normas.leg.br / DOU / Res. CGIBS 6/2026), como no Lote 6:
// o briefing pedia arts. 260-290, mas os arts. 260-272 são serviços financeiros/imóveis
// (já cobertos em lotes anteriores) e os regimes setoriais vivem nos arts. citados acima.
//
// Já existiam de lotes anteriores (não recriar): arts. 251-253 (imobiliário), arts. 43-88,
// 31-36, 140-153, arts. 130-135/279-281 (Lote 5 — obrigações e IPTU substituto).
//
// Redação conforme LC 227/2026 ("gasolina e suas correntes", "óleo diesel e suas correntes").
// Alíquotas ad rem dos combustíveis, listas de medicamentos/dispositivos (anexos NBS/NCM) e
// rotas do aéreo regional dependem de regulamentação — marcado nos pontos_atencao.
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é
// API do client SDK — NÃO existe aqui). Idempotente: pula a chave existente.

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]
const ANOS_REGIME = [2027, 2028, 2029, 2030, 2031, 2032, 2033]
const ANOS_CHEIO = [2033]

const ARTIGOS_LOTE7_REGIMES_ESPECIFICOS = [
  {
    chave: 'lc214-art172-combustiveis-monofasia',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 172 a 174',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Combustíveis: IBS/CBS incidem UMA vez só, sobre a QUANTIDADE do produto (alíquota por unidade, não por valor)',
    titulo: 'Combustível: imposto cobrado uma única vez, em reais por litro/m³',
    explicacao_simples:
      'Gasolina, diesel, etanol, GLP, GNV, querosene de aviação e demais combustíveis da lista NÃO seguem a regra normal do IBS/CBS (imposto em cada etapa da cadeia). Neles o imposto cai UMA única vez — normalmente na refinaria ou na importação — e a base não é o preço: é a QUANTIDADE do produto, com alíquota fixa em reais por unidade de medida, igual em todo o país e diferente por produto. Quem revende depois (posto, distribuidora) não cobra nem credita IBS/CBS sobre o combustível.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['industria', 'comercio', 'transporte', 'agro'],
    },
    na_pratica:
      'Distribuidora de combustível deixa de calcular imposto "percentual sobre nota": o recolhimento único acontece a montante (refino/importação). O posto que só revende não destaca IBS/CBS na venda de combustível — e a nota continua saindo, porque o documento fiscal segue obrigatório. Exemplo: posto vende 100.000 L de diesel/mês; se a alíquota ad rem consolidada (IBS+CBS) for R$ 0,80/L (ilustrativo), o imposto já foi recolhido uma vez a montante e a venda do posto NÃO acrescenta IBS/CBS — o preço do cliente embute o imposto da etapa única.',
    exemplo_numerico:
      'Refinaria vende 1.000.000 L de diesel em 2033 com alíquota ad rem total de R$ 0,90/L (ilustrativa — tabela ainda não publicada): IBS/CBS = 1.000.000 × R$ 0,90 = R$ 900.000,00, recolhidos UMA vez na saída da refinaria. Posto revende a R$ 6,00/L: nota fiscal sai SEM destaque de IBS/CBS e sem crédito para o caminhoneiro PJ (regime ad rem sem crédito na revenda). Compare com a logica normal: 100.000 × 26,5% = R$ 26.500,00 por etapa — aqui não existe essa conta.',
    pontos_atencao:
      'As alíquotas ad rem (R$ por unidade) DEPENDEM de regulamentação — Comitê Gestor (IBS) e Poder Executivo (CBS) ainda vão publicar as tabelas por produto; todo valor aqui é ilustrativo. A lista de produtos vem do art. 172 com a redação da LC 227/2026 ("gasolina e suas correntes", "óleo diesel e suas correntes") e pode ser ampliada por ato conjunto (produtos autorizados pela ANP). Implementação plena da monofasia no ciclo de 2033 (art. 172, § 3º; Decreto 12.955/2026, art. 259) — antes disso convivem regras de transição com ICMS. Gás natural processado, biometano e GNV: entrada na monofasia também marcada para 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art175-combustiveis-substituto-transicao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 175 a 180',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Combustíveis: quem recolhe (contribuinte substituto), importação e o regime de transição com o ICMS',
    titulo: 'Combustível: quem paga é o primeiro elo da cadeia, e o ICMS morre devagar',
    explicacao_simples:
      'No regime do combustível, a lei aponta QUEM faz o recolhimento único: o produtor/importador (o primeiro elo), que age como "contribuinte substituto" de toda a cadeia — os elos seguintes (distribuidora, posto) ficam fora da conta do IBS/CBS. Enquanto o IBS/CBS entra em vigor (2026-2032), o ICMS dos combustíveis continua existindo e vai sendo reduzido até morrer em 2033: é o regime de transição, com regras próprias para não cobrar os dois impostos cheios ao mesmo tempo.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['industria', 'comercio', 'transporte'],
    },
    na_pratica:
      'Produtor/importador: implantar controle de estoque e volume por produto (a base é quantidade) e provisionar o recolhimento único. Distribuidora/posto: revisar precificação — sem crédito de IBS/CBS na compra do combustível, o custo cheio entra na margem. Durante a transição, apurar OS DOIS regimes (ICMS decrescente + IBS/CBS ad rem crescente) — exigir do sistema contábil a apuração em paralelo. Exemplo: distribuidora em 2027 acompanha mês a mês a fatia do ICMS que cai e a do novo imposto que entra no preço da bomba.',
    exemplo_numerico:
      'Importador traz 500.000 L de gasolina em 2027 (transição): recolhe o IBS/CBS ad rem da etapa única (ex.: 500.000 × R$ 0,85 = R$ 425.000,00, ilustrativo) e ainda o ICMS remanescente da transição conforme percentual do ano. Posto comprador não credita nada de IBS/CBS na compra — o custo do litro já vem com o imposto da cadeia embutido. Em 2033 o ICMS zera e resta só a conta ad rem.',
    pontos_atencao:
      'A definição formal do contribuinte substituto por produto/elo (inclusive hipóteses de substituição sucessiva) e o desenho exato da transição com o ICMS (percentuais por ano, compensações) dependem de regulamentação e de acompanhamento do Comitê Gestor — conferir arts. 175-180 na redação consolidada antes de parecer. Trading e revendas de correntes (LC 227/2026) podem alterar quem é o primeiro elo. Valores ilustrativos: não existe tabela ad rem publicada.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art129-energia-eletrica-tratamento',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 128 a 142 e 413',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Energia elétrica: fora do Imposto Seletivo, cadeia regular com crédito e tratamento de redução a confirmar nas listas oficiais',
    titulo: 'Energia elétrica: imposto segue o fluxo normal da cadeia, sem Imposto Seletivo',
    explicacao_simples:
      'A energia elétrica NÃO paga Imposto Seletivo (a lei veda expressamente) e o IBS/CBS segue o fluxo normal: a geradora cobra, a distribuidora credita e repassa, o consumidor final carrega o imposto do preço. O consumidor residencial de baixa renda tem parte devolvida pelo cashback. O que ainda pode variar é algum tratamento setorial de redução — isso depende das listas oficiais e da regulamentação.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['industria', 'comercio', 'servicos', 'agro'],
    },
    na_pratica:
      'Distribuidora/geradora: apuração pelo regime regular (nota a nota) — sem monofasia — e atenção especial ao cliente de baixa renda (cashback administrado pelo poder público, não pela empresa). Empresas clientes: a conta de luz vira fonte de crédito pleno (diferente do ICMS de hoje, que tem restrições) — revisar o custo efetivo da energia na simulação. Exemplo: indústria com conta de R$ 200.000,00/mês passa a creditar 200.000 × 26,5% = R$ 53.000,00 (cheio em 2033), reduzindo o custo tributário efetivo da energia.',
    exemplo_numerico:
      'Comercial consome R$ 50.000,00 de energia em 2033 (alíquota cheia 26,5%): IBS/CBS na fatura = R$ 13.250,00 destacado — crédito integral para a empresa. PF de baixa renda na mesma distribuidora: sobre a parcela elegível, cashback devolve até 100% da CBS e 20% do IBS (ex.: R$ 300,00 de conta com 26,5% = R$ 79,50 embutido; devolução de ~R$ 68,00 se a fatura inteira for elegível — limites e cadastro dependem de regulamento).',
    pontos_atencao:
      'Se a energia elétrica entra em lista de redução setorial (arts. 128-142 e anexos NBS) e em que percentual: conferir as listas consolidadas e a LC 227/2026 antes de afirmar redução ao cliente — o material do setor diverge e a regulamentação segue em construção. Regras do cashback (cadastro, faixas, elegibilidade por fatura) dependem de regulamentação do Comitê Gestor. Consumo cativo X mercado livre: enquadramento por contrato segue regra geral — validar caso a caso. Valores dos exemplos ilustrativos.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art413-telecom-sem-reducao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 413 e 9º',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Telecomunicações: sem Imposto Seletivo, sem redução de 60% — cadeia regular com crédito e cashback para baixa renda',
    titulo: 'Telecom: alíquota cheia, sem IS, com crédito em cada elo e cashback',
    explicacao_simples:
      'Telefonia e internet seguem a regra GERAL do IBS/CBS: cada empresa da cadeia cobra e credita normalmente, e o consumidor final paga a alíquota cheia. O setor NÃO entrou na lista de redução de 60% e NÃO paga Imposto Seletivo. Radiodifusão gratuita (TV aberta e rádio) é imune. Famílias de baixa renda recebem cashback sobre a conta (a CBS inteira e 20% do IBS).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['servicos'],
    },
    na_pratica:
      'Operadora/prestador de telecom: apuração regular, destaque integral na NFS-e e mapeamento dos pacotes com bens e serviços juntos (aparelho + plano) — especificar cada fornecimento na nota. Cliente corporativo: plano de dados/linhas viram crédito integral — revisar política de reembolso de telefone dos colaboradores. Radiodifusora: conferir o enquadramento na imunidade do art. 9º, VI (recepção livre e gratuita) antes de deixar de destacar. Exemplo: plano corporativo de R$ 10.000,00/mês = R$ 2.650,00 de crédito cheio em 2033.',
    exemplo_numerico:
      'Provedor de internet emite NFS-e de R$ 500.000,00 em 2033: IBS/CBS destaque = 500.000 × 26,5% = R$ 132.500,00 — sem redução setorial. Cliente PJ toma crédito integral de R$ 132.500,00. PF de baixa renda com conta de R$ 100,00 (R$ 26,50 embutido): cashback devolve 100% da CBS + 20% do IBS — ex.: sobre R$ 21,20 de CBS + R$ 5,30 de IBS, devolve R$ 21,20 + R$ 1,06 = R$ 22,26 (limites por regulamento).',
    pontos_atencao:
      'NÃO confundir: telecom NÃO tem redução de 60% dos arts. 128-142 — material de venda que promete alíquota reduzida para o setor está errado; conferir a lista consolidada. Regras do cashback (quem recebe, teto, cadastro) dependem de regulamentação. Serviços de streaming e conteúdo digital: fora do conceito de telecom para fins de infraestrutura — enquadram-se pelo regime geral/digital conforme NBS. Imunidade da radiodifusão alcança só a modalidade de recepção livre e gratuita (pay-TV não).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art130-saude-servicos-reducao-60',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 128, II e 130',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Serviços de saúde: alíquota reduzida em 60% (paga 40% da alíquota) conforme lista do Anexo III (NBS) — valores glosados saem da base',
    titulo: 'Saúde: clínica e hospital pagam 40% da alíquota normal do IBS/CBS',
    explicacao_simples:
      'Consultas, cirurgias, internações, exames e demais serviços de saúde da lista oficial (Anexo III, com códigos NBS) pagam só 40% da alíquota cheia — redução de 60%. É redução automática, não depende de convênio ou pedido. Detalhe importante para operadoras e convênios: o que a auditoria médica GLOSA e não paga não entra na base de cálculo — imposto incide só sobre o que foi efetivamente pago.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['servicos'],
    },
    na_pratica:
      'Clínica/hospital: classificar os serviços prestados nos códigos da NBS do Anexo III — só o que está na lista tem a redução; serviço fora da lista (ex.: cosmético puro, academia sem finalidade de saúde) paga cheio. Prestador que atende convênio: conciliar glosas mensalmente — o imposto incide sobre o recebido, não sobre o faturado. Em 2033 com alíquota cheia de 26,5%, o setor fica em 10,6%. Exemplo: consulta de R$ 300,00 gera IBS/CBS de 300 × 10,6% = R$ 31,80 no lugar de R$ 79,50.',
    exemplo_numerico:
      'Policlínica PJ fatura R$ 1.000.000,00 em 2033, tudo em serviços do Anexo III: alíquota efetiva = 26,5% × 40% = 10,6% → IBS/CBS = R$ 106.000,00 (economia de R$ 159.000,00 contra a alíquota cheia). No mesmo mês, o convênio glosou R$ 50.000,00 de guias: base = 950.000 (recebido) → imposto = R$ 100.700,00 — os R$ 50.000,00 glosados NÃO pagam imposto; se depois forem pagos, tributam naquele período.',
    pontos_atencao:
      'A LISTA de serviços de saúde (Anexo III com códigos NBS) define quem tem a redução — conferir código a código no cadastro de procedimentos; item da lista muda por ato do Comitê Gestor/Poder Executivo. Valores glosados: regra do art. 130, parágrafo único (fora da base) — tratamentos de recuperação de glosas e coparticipação: validar enquadramento. Entidades sem fins lucrativos de saúde: verificar imunidade (art. 9º) e regras específicas antes de presumir redução. Percentuais em 2026-2032 seguem a alíquota de teste da transição — recalcular por ano.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art234-planos-assistencia-saude',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 234 a 238',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Planos de assistência à saúde (e funerária): regime específico com base própria (receita líquida), alíquota de referência reduzida em 60% e crédito vedado ao adquirente',
    titulo:
      'Plano de saúde: regime próprio — base é a receita da operadora, e o cliente do plano NÃO credita',
    explicacao_simples:
      'Operadoras de plano de saúde (e plano funerário, por remissão) têm um regime próprio, diferente de clínica e hospital: a alíquota de referência do setor é reduzida em 60%, mas a BASE de cálculo é a receita líquida da operadora com regras próprias do art. 235 (receitas menos deduções específicas). E quem PAGA o plano (pessoa física ou empresa) NÃO toma crédito do IBS/CBS embutido — a exceção está no parágrafo único do art. 238.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos'],
    },
    na_pratica:
      'Operadora: montar a base do art. 235 (segregar receitas do plano, deduções de ressarcimentos e específicas) e apurar pela alíquota de referência reduzida — revisar contrato de convênio porque a mensalidade deixará de gerar crédito ao contratante. Empresas que pagam plano aos funcionários: o IBS/CBS embutido NÃO é crédito — recalcular o custo efetivo do benefício na simulação. Autogestão sem fins lucrativos: conferir se permanece fora do regime como entidade específica. Exemplo: mensalidade de R$ 800,00/PF não vira crédito para ninguém.',
    exemplo_numerico:
      'Operadora com receita do plano de R$ 10.000.000,00 no mês de 2033 e deduções do art. 235 de R$ 1.000.000,00: base = R$ 9.000.000,00. Alíquota de referência 26,5% com redução de 60% = 10,6% → IBS/CBS = 9.000.000 × 10,6% = R$ 954.000,00 (ilustrativo — base e deduções dependem da regulamentação do art. 235). Empresa contratante do plano (500 vidas × R$ 800,00 = R$ 400.000,00): crédito ZERO sobre o IBS/CBS embutido, salvo a hipótese do art. 238, parágrafo único.',
    pontos_atencao:
      'A base de cálculo do art. 235 (quais receitas entram, quais deduções) e a mecânica da alíquota de referência do setor dependem de regulamentação — Decreto 12.955/2026 e Res. CGIBS 6/2026 regulamentam parte; conferir a redação consolidada. Exceção do crédito do art. 238, parágrafo único: identificar a hipótese antes de afirmar "nunca há crédito". Plano funerário segue o mesmo regime por remissão do art. 236. Autogestão de entidade sem fins lucrativos tem previsção própria no rol de contribuintes — validar enquadramento caso a caso.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art129-medicamentos-dispositivos-reducao-60',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 128 e 129',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Medicamentos e dispositivos médicos: redução de 60% da alíquota por LISTA (anexos com NBS/NCM) — fora da lista, paga cheio',
    titulo: 'Remédio e dispositivo médico: 40% da alíquota — mas só o que está na lista',
    explicacao_simples:
      'Medicamentos e dispositivos médicos (próteses, implantes, equipamentos de uso médico) entram na família das reduções de 60% dos arts. 128-142: pagam 40% da alíquota cheia. A pegadinha é que a redução NÃO é para o setor inteiro de uma vez: ela vale por LISTA (anexos com códigos NBS/NCM). Produto fora da lista paga a alíquota normal — e a lista é atualizada pelos reguladores.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['industria', 'comercio'],
    },
    na_pratica:
      'Farmacêutica/distribuidora: cadastrar cada produto com o código NBS/NCM e o flag "na lista de redução" — a mesma empresa pode vender item com 10,6% e item com 26,5% na mesma nota (especificação obrigatória por item). Clínica/hospital comprador: conferir se o dispositivo adquirido está na lista — crédito do adquirente segue a regra geral dos arts. 47-56 (quem compra como insumo credita normalmente). Exemplo: caixa de medicamento da lista a R$ 100,00 embute 10,6% = R$ 10,60; fora da lista, embutiria R$ 26,50.',
    exemplo_numerico:
      'Indústria vende em 2033: (a) medicamento da lista, R$ 2.000.000,00 → IBS/CBS = 2.000.000 × 10,6% = R$ 212.000,00; (b) cosmético fora da lista, R$ 500.000,00 → IBS/CBS = 500.000 × 26,5% = R$ 132.500,00. Nota única com os dois itens: destaque segregado por item (obrigatório quando o tratamento é diferente). Se misturasse tudo numa base única, pagaria R$ 662.500 × 26,5% = R$ 175.562,50 — pagaria mais no item da lista.',
    pontos_atencao:
      'As LISTAS de medicamentos e dispositivos (anexos com NBS/NCM — ex.: itens como somatropina no Anexo III) dependem de ato regulamentar e são atualizadas periodicamente — conferir a lista vigente antes de parametrizar o ERP; a redução de dispositivos médicos foi esculpida nas reduções específicas dos arts. 128-142 e regulamentada na Res. CGIBS 6/2026 (art. 206) para o IBS. Reduções NÃO se cumulam por regra geral (LC 227/2026, art. 7º-A: prevalece a maior, salvo previsão expressa). Alíquotas do exemplo assumem regime cheio de 2033 — recalcular nas alíquotas de teste 2026-2032.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art128-educacao-reducao-60',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 128, I',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Serviços de educação: alíquota reduzida em 60% (paga 40%) — sem Imposto Seletivo; sem fins lucrativos podem ser imunes',
    titulo: 'Escola e curso: pagam 40% da alíquota normal do IBS/CBS',
    explicacao_simples:
      'Serviços de educação (creche, escola, faculdade, curso técnico, cursinho) pagam 40% da alíquota cheia do IBS/CBS — redução de 60% prevista no art. 128, I, com a lista de serviços definida em anexo pela NBS. Não há Imposto Seletivo sobre educação. Instituições sem fins lucrativos (mantenedoras qualificadas) podem ser IMUNES, em vez de apenas reduzidas — é melhor ainda, mas exige os requisitos.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['servicos'],
    },
    na_pratica:
      'Escola/curso: conferir se os serviços prestados (mensalidade, matrícula, material) estão na lista do anexo — material didático vendido à parte pode pagar cheio. Avaliar a rota imunidade (art. 9º, III) para mantenedoras sem fins lucrativos: requisitos do art. 14 do CTN cumpridos de forma CUMULATIVA. Empresa cliente: mensalidade corporativa (treinamento de equipe) gera crédito sobre a alíquota reduzida. Exemplo: escola com mensalidade de R$ 1.500,00 embute 1.500 × 10,6% = R$ 159,00 em 2033 (no lugar de R$ 397,50).',
    exemplo_numerico:
      'Faculdade PJ fatura R$ 5.000.000,00/mês em 2033, tudo em serviços de educação da lista: alíquota efetiva 10,6% → IBS/CBS = R$ 530.000,00 (economia de R$ 795.000,00 contra a cheia). Empresa que contrata treinamento de R$ 50.000,00: destaque de 50.000 × 10,6% = R$ 5.300,00 — crédito integral para a contratante. Se a instituição for imune (sem fins lucrativos qualificada): nota SEM destaque e sem crédito para o aluno/empresa.',
    pontos_atencao:
      'A lista de serviços de educação do anexo define o alcance — material, alimentação e hospedagem vendidos junto podem ter tratamento diferente (regra do fornecimento principal/acessório, art. 7º). Imunidade de instituição de educação sem fins lucrativos exige os requisitos cumulativos do art. 14 do CTN — sem eles, vale só a redução de 60%. Percentuais assumem 2033; em 2026-2032 recalcular com a alíquota de teste. Não há cumulação automática de reduções (art. 7º-A da LC 227/2026).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art273-bares-restaurantes',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 273 a 276',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Bares e restaurantes (inclusive lanchonetes): regime específico, base exclui taxas de cartão e valores não repassados por plataforma, alíquota reduzida em 40% e crédito VEDADO ao adquirente',
    titulo: 'Bar e restaurante: alíquota menor e a empresa que paga o almoço NÃO credita',
    explicacao_simples:
      'Fornecimento de alimentação em bar, restaurante e lanchonete tem regime próprio: alíquota do IBS/CBS reduzida em 40% (fica em ~15,9% na cheia de 2033). Da base de cálculo saem as taxas de cartão/débito e os valores que a plataforma de delivery não repassa. E atenção do outro lado: quem COMPRA a refeição NÃO toma crédito do IBS/CBS — nem a pessoa física, nem a empresa que paga o almoço da equipe.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['servicos', 'comercio'],
    },
    na_pratica:
      'Restaurante: segregar na conciliação as taxas de cartão e o valor retido por plataforma de delivery (não entram na base) — ajustar a integração do sistema fiscal com a maquininha e com o iFood/Rappi. Revisar a política de refeição corporativa: o almoço em restaurante deste regime NÃO gera crédito para o cliente PJ. Bebida alcoólica engarrafada vendida pronta: fora do regime específico da alimentação — paga cheio. Exemplo: nota de R$ 100.000,00 em 2033 com IBS/CBS de 100.000 × 15,9% = R$ 15.900,00.',
    exemplo_numerico:
      'Restaurante fatura R$ 300.000,00/mês em 2033: redução de 40% → alíquota efetiva = 26,5% × 60% = 15,9% → IBS/CBS = R$ 47.700,00. Do total, R$ 9.000,00 foram taxas de cartão e R$ 20.000,00 ficaram retidos pela plataforma de delivery: base = 300.000 − 9.000 − 20.000 = R$ 271.000,00 → imposto = 271.000 × 15,9% = R$ 43.089,00. Empresa que levou a equipe para almoçar (R$ 5.000,00): crédito ZERO sobre o destaque de R$ 795,00.',
    pontos_atencao:
      'Bebidas não alcoólicas preparadas no estabelecimento seguem o regime (art. 273, § 1º); bebidas alcoólicas e produtos pré-embalados para levar têm enquadramento próprio — conferir a redação consolidada. A segregação de taxas e valores não repassados depende de documento fiscal/ajuste adequado — Decreto 12.955/2026 (arts. 396-401) e Res. CGIBS 6/2026 regulamentam a mecânica; sem segregação, a base passa a ser o valor TOTAL da operação (perde-se a redução). Vedação de crédito do adquirente (art. 276) vale mesmo para PJ — planejar o custo de benefícios/refeição sem contar crédito.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art277-hotelaria-parques',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 277 a 283',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Hotelaria, parques de diversão e temáticos: regime específico, alíquota reduzida em 40% e crédito VEDADO ao adquirente',
    titulo: 'Hotel e parque: alíquota reduzida em 40% e o hóspede PJ não credita',
    explicacao_simples:
      'Hospedagem (hotel, pousada, flat, unidade hoteleira) e ingressos de parque de diversão/temático têm regime próprio com alíquota reduzida em 40% (fica em ~15,9% na cheia de 2033). Definições importam: "hotelaria" inclui imóvel residencial mobiliado alugado como hospedagem temporária; parque temático é o que tem tema. Quem compra hospedagem ou ingresso NÃO toma crédito do IBS/CBS.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['servicos', 'imobiliario'],
    },
    na_pratica:
      'Hotel/pousada: apurar pela alíquota reduzida e rever o contrato corporativo — a diária da viagem de trabalho NÃO gera crédito para a empresa hospedeira (muda a conta de T&E das empresas). Imóvel mobiliado para hospedagem temporária (aluguel por temporada) também é hotelaria — o locador de temporada sai da dúvida imobiliário X serviços e entra no regime. Parque: separar ingresso (regime) de consumação e loja (regra geral/alimentação). Exemplo: diária de R$ 500,00 embute 500 × 15,9% = R$ 79,50 em 2033.',
    exemplo_numerico:
      'Hotel fatura R$ 800.000,00/mês em hospedagem em 2033: alíquota efetiva = 26,5% × 60% = 15,9% → IBS/CBS = R$ 127.200,00. Empresa que hospedou equipe por R$ 40.000,00 no mês: destaque de R$ 6.360,00 SEM crédito (art. 283). Parque vende ingresso (R$ 200.000,00, regime, 15,9%) e alimentação (R$ 100.000,00, regime de bares/restaurantes, 15,9%): segregação por item na nota — os dois regimes têm regras de crédito diferentes para o adquirente, aqui ambos vedam.',
    pontos_atencao:
      'Definições do art. 278 (hotelaria inclui unidade hoteleira com titularidade pulverizada) e do art. 279 (parque de diversão/temático, inclusive itinerante) — enquadramento de flat/Airbnb e parques itinerantes depende dessas definições; conferir caso a caso. Vedação de crédito do adquirente (art. 283) alcança empresa — planejar viagens corporativas sem crédito. Intermediação por plataforma/OTA: quem é o fornecedor (hotel ou plataforma) depende do contrato — tema ainda em regulamentação.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art284-transporte-coletivo',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 284 a 287',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Transporte coletivo de passageiros: urbano ferroviário/hidroviário com alíquota ZERO (sem crédito), intermunicipal/interestadual e aéreo regional com redução de 40% — crédito do passageiro permitido',
    titulo:
      'Transporte coletivo: vai de alíquota zero (urbano ferroviário/hidroviário) a 40% de redução (intermunicipal e aéreo regional)',
    explicacao_simples:
      'O transporte coletivo tem o tratamento mais forte do bloco, em três faixas: (1) trem e barco URBANOS/METROPOLITANOS: alíquota reduzida em 100% (zero) — mas sem crédito para as empresas do setor nem para o passageiro; (2) ônibus/trem/barco INTERMUNICIPAIS e INTERESTADUAIS: alíquota reduzida em 40% e o fornecedor pode creditar suas compras; (3) AVIAÇÃO REGIONAL (passageiros ou carga): redução de 40%. Só entra no regime o transporte público coletivo de passageiros sob concessão/permissão/autorização — e o passageiro/empresa que compra passagem pode tomar crédito.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['transporte', 'servicos'],
    },
    na_pratica:
      'Concessionária de transporte: primeiro mapear em qual faixa a operação cai (urbano zero X intermunicipal reduzido) — a faixa define se há crédito das aquisições (art. 286, parágrafo único) ou não (art. 285, II). Empresa cliente: passagem intermunicipal/aérea regional pode gerar crédito para quem viaja a trabalho (art. 284, § 2º) — revisar a política de reembolso. Carga aérea regional (art. 287): redução de 40% também para carga. Exemplo: empresa de ônibus interestadual com faturamento de R$ 1.000.000,00 paga 15,9% e credita compras.',
    exemplo_numerico:
      '(a) Metrô urbano (ferroviário metropolitano) em 2033: IBS/CBS = zero sobre a tarifa; compras do metrô (R$ 10.000.000,00 de crédito potencial) SEM aproveitamento (art. 285, II). (b) Ônibus interestadual fatura R$ 1.000.000,00: alíquota 26,5% × 60% = 15,9% → R$ 159.000,00, e a empresa credita normalmente suas aquisições (ex.: diesel — na monofasia sem crédito; pneus — com crédito). (c) Passageiro PJ compra passagem de R$ 400,00: destaque de R$ 63,60 — crédito permitido ao adquirente.',
    pontos_atencao:
      'As ROTAS do aéreo regional são definidas por ato conjunto Comitê Gestor + Fazenda com base na classificação da ANAC (art. 284, § 3º) — o enquadramento do voo depende dessa lista. Regime vale só para transporte PÚBLICO COLETIVO sob concessão/permissão/autorização (art. 284, § 4º): fretamento privado e turismo NÃO entram. Crédito do adquirente (art. 284, § 2º) segue os arts. 47-56 — verificar finalidade da viagem. Transporte urbano de ônibus (rodoviário municipal): fora do regime desta Seção — conferir o tratamento residual no texto consolidado.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art288-agencias-turismo',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 288 a 291',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Agências de turismo: base é a MARGEM (valor da operação deduzido o repasse aos fornecedores), alíquota da hotelaria (redução de 40%) e créditos garantidos dos dois lados',
    titulo: 'Agência de viagem: imposto sobre a comissão, não sobre o pacote inteiro',
    explicacao_simples:
      'Na agência de turismo, o IBS/CBS NÃO incide sobre o pacote inteiro: a base é o valor cobrado do cliente MENOS o que a agência repassa aos fornecedores (hotel, companhia aérea) — ou seja, incide sobre a margem/comissão. A alíquota é a mesma da hotelaria (reduzida em 40%). Comissões e incentivos pagos por terceiros também entram na base. Dois créditos garantidos: o cliente da agência credita o serviço de intermediação (art. 290) e a agência credita suas próprias compras — menos o que já deduziu da base (art. 291).',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['servicos'],
    },
    na_pratica:
      'Agência: estruturar o documento que subsidia cada repasse (o dedutor da base exige documento do fornecedor intermediado) e segregar comissão de repasse na nota — cliente corporativo vai exigir destaque só da margem para creditar. Revisar o cadastro de fornecedores parceiros e as comissões recebidas de terceiros (entram na base). Exemplo: pacote de R$ 10.000,00 com repasse de R$ 8.000,00 → base de R$ 2.000,00 com alíquota de 15,9% = R$ 318,00 de IBS/CBS.',
    exemplo_numerico:
      'Agência vende pacote de R$ 10.000,00 em 2033 e repassa R$ 8.000,00 (hotel + voo, com documentos): base = R$ 2.000,00 → IBS/CBS = 2.000 × 15,9% = R$ 318,00. Recebeu R$ 500,00 de comissão da operadora de cartão: entra na base → +R$ 79,50. Cliente corporativo que comprou o pacote: credita o IBS/CBS do serviço de intermediação (a fração da agência, ~R$ 318,00 — rateio entre margem e repasse conforme regulamento). A agência credita suas despesas de operação (aluguel, sistema), mas NÃO credita o IBS/CBS embutido no repasse deduzido.',
    pontos_atencao:
      'O direito ao repasse dedutor depende do DOCUMENTO que subsidia a operação de agenciamento (art. 289, I) — sem documento, a base vira o valor cheio do pacote. Crédito do adquirente (art. 290): o rateio entre a parte da agência e a parte dos fornecedores intermediados no documento fiscal depende de regulamentação (Decreto 12.955/2026, arts. 417-420 e Res. CGIBS 6/2026) — conferir o leiaute antes de parametrizar. Alíquota "da hotelaria" (art. 289, II) acompanha a redução de 40% do art. 281 — se ela mudar por ato regulamentar, muda junto.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art172-291-checklist-regimes-especificos',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 172 a 180, 234 a 238, 273 a 291',
    livro: 'LC 214/2025',
    bloco: 'Regimes Específicos por Setor',
    tema: 'Checklist do bloco Regimes Específicos por Setor: enquadramento, alíquota reduzida X base própria X ad rem, crédito do adquirente e listas oficiais',
    titulo: 'Checklist: meu cliente está num regime específico? E qual alíquota e quem credita?',
    explicacao_simples:
      'Fechando o bloco com a leitura prática: quatro DESanhos diferentes convivem nos regimes específicos — (1) MONOFASIA AD REM (combustíveis): imposto único sobre quantidade, sem crédito na revenda; (2) REDUÇÃO DE ALÍQUOTA (saúde, educação, medicamentos, bares/restaurantes, hotelaria, transporte): paga menos, na base normal; (3) BASE PRÓPRIA (planos de saúde: receita líquida; agências: margem): a conta muda na base, não na alíquota; (4) ALÍQUOTA ZERO com vedação de crédito (transporte urbano ferroviário/hidroviário). Para cada cliente: identificar o regime, a alíquota efetiva e SE o adquirente credita — a combinação muda o preço e o planejamento.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      'Rodar por cliente: 1) a atividade tem regime específico (combustível, energia, telecom, saúde, plano, medicamento, educação, alimentação fora do lar, hotelaria/parque, transporte coletivo, agência)? 2) o desenho é ad rem, redução de alíquota ou base própria? 3) a alíquota efetiva por ano da transição (teste de 1% até cheia de 26,5%)? 4) o adquirente credita ou a vedação alcança (bares/restaurantes, hotelaria, planos)? 5) o produto/serviço está na LISTA oficial (Anexos NBS/NCM)? 6) o enquadramento de transportes depende de rota/concessão? Documentar a resposta por cliente e revisar a cada ato do Comitê Gestor.',
    exemplo_numerico:
      'Grupo com 4 clientes em 2033: posto de gasolina (ad rem — sem IBS/CBS na revenda, sem crédito); clínica (redução 60% → 10,6% sobre receita, adquirente credita); operadora de plano (base própria do art. 235 a 10,6% — adquirente NÃO credita); restaurante (redução 40% → 15,9%, adquirente NÃO credita). Mesma "redução", desenhos e efeitos sobre o cliente final totalmente diferentes — é esse mapa que fecha o bloco.',
    pontos_atencao:
      'Este registro é guia prático, não norma nova: as regras são as dos arts. citados. Tudo que depende de regulamentação: alíquotas ad rem dos combustíveis, listas de medicamentos/dispositivos/saúde/educação (anexos NBS/NCM), rotas do aéreo regional (ANAC), base dos planos de saúde (art. 235), rateio do crédito da agência de turismo e o desenho da transição dos combustíveis com o ICMS — revisar a cada ato do Comitê Gestor/Decreto. Regimes específicos NÃO se aplicam ao optante do Simples nas mesmas condições — combinar com as regras do Lote 4 (arts. 140-153) caso a caso. Não cumular reduções sem previsão expressa (art. 7º-A, LC 227/2026).',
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

    for (const a of ARTIGOS_LOTE7_REGIMES_ESPECIFICOS) {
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
      for (const a of ARTIGOS_LOTE7_REGIMES_ESPECIFICOS) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
