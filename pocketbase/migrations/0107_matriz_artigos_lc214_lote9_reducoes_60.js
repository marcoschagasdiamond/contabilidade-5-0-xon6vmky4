// 0107 — LOTE 9 (Família das reduções de 60%, arts. 128 a 142 da LC 214/2025) — continuação
// da matriz artigo a artigo. Fecha a família completa das reduções de 60% do Título V:
// hipótese geral (art. 128), dispositivos de mobilidade e acessibilidade (art. 131),
// cesta básica nacional e cesta estendida (art. 132), hortículas/frutas/ovos e produção
// agropecuária e aquícola (art. 133), insumos agropecuários e aquícolas (art. 134),
// produção artística/cultural/jornalística/institucional/desportiva e soberania (art. 139),
// inclusão social (art. 140), profissionais liberais e serviços acadêmicos (art. 141),
// transporte público coletivo urbano/suburbano/metropolitano (art. 142) + checklist do bloco.
//
// JÁ EXISTEM de lotes anteriores (não recriar — mesma família): lc214-art128-educacao-reducao-60
// (educação, art. 128, I), lc214-art130-saude-servicos-reducao-60 (saúde, arts. 128, II e 130) e
// lc214-art129-medicamentos-dispositivos-reducao-60 (medicamentos/dispositivos médicos,
// arts. 128 e 129). O transporte coletivo INTERMUNICIPAL/INTERESTADUAL/aéreo regional (arts.
// 284-287) já tem ficha no Lote 7 — o art. 142 aqui cobre o coletivo URBANO/suburbano/metropolitano,
// disciplina distinta. Numeração a conferir na redação consolidada (LC 214 com LC 227/2026):
// pontos_atencao marcam o que depende de regulamentação (anexos NBS/NCM e atos do Comitê Gestor).
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é API do
// client SDK — NÃO existe aqui). Idempotente: pula a chave existente.

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const BLOCO_LOTE9 = 'Reduções de 60% (Arts. 128 a 142)'

const ARTIGOS_LOTE9_REDUCOES_60 = [
  {
    chave: 'lc214-art128-reducao-60-hipotese-geral',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 128 e seguintes',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Hipótese geral da família das reduções de 60%: lista de bens e serviços que pagam 40% da alíquota normal, com fonte nos anexos NBS/NCM',
    titulo: 'Redução de 60%: a lista oficial define quem paga 40% da alíquota',
    explicacao_simples:
      'Um grupo de bens e serviços essenciais não paga a alíquota cheia do IBS/CBS: paga só 40% dela — é a "redução de 60%". A lei não lista os itens no corpo do artigo: remete a anexos com códigos (NBS para serviços, NCM para produtos). Quem está na lista paga menos automaticamente, sem pedir benefício; quem não está paga cheio. As reduções não se somam entre si: se o mesmo item tiver duas reduções cabíveis, prevalece a maior.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      'Primeiro passo para qualquer cliente: verificar se o produto/serviço está na lista do anexo (por código NBS/NCM) — a mesma nota pode misturar item com redução e item cheio, e o destaque precisa sair segregado por item. Revisar o cadastro de produtos/serviços com um campo "tratamento IBS/CBS" (cheio, reduzido 60%, zero) já em 2026, para a apuração acompanhar a transição. Exemplo: em 2033, venda de R$ 10.000,00 em item da lista embute 26,5% × 40% = 10,6% = R$ 1.060,00; o mesmo valor em item fora da lista embute R$ 2.650,00.',
    exemplo_numerico:
      'Comércio PJ vende em 2033 R$ 500.000,00 de itens da lista (reduzidos) e R$ 300.000,00 de itens normais: IBS/CBS = 500.000 × 10,6% + 300.000 × 26,5% = R$ 53.000,00 + R$ 79.500,00 = R$ 132.500,00. Se a empresa tratasse tudo como cheio, pagaria R$ 212.000,00 — R$ 79.500,00 a mais. Se tratasse tudo como reduzido sem conferir a lista, pagaria a menos e ficaria exposta a autuação.',
    pontos_atencao:
      'As LISTAS (anexos com códigos NBS/NCM) são o coração do regime e dependem de ato do Comitê Gestor/Poder Executivo — conferir a versão vigente antes de parametrizar o ERP; a lista muda por ato regulamentar. Não cumular reduções sem previsão expressa (art. 7º-A da LC 227/2026: prevalece a maior). Redação dos arts. 128 e seguintes conforme a LC 227/2026 — conferir o texto consolidado antes de parecer definitivo. Em 2026-2032 a alíquota de referência é a de teste da transição — recalcular os percentuais a cada ano.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art131-mobilidade-acessibilidade',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 131',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Dispositivos e aparelhos de mobilidade e acessibilidade: redução de 60% (paga 40% da alíquota) conforme lista oficial',
    titulo: 'Cadeira de rodas, audiólogo e acessibilidade: 40% da alíquota do IBS/CBS',
    explicacao_simples:
      'Produtos que dão mobilidade e acessibilidade a pessoas com deficiência ou idosas (ex.: cadeiras de rodas, aparelhos auditivos, bengalas, tecnologias assistivas) entram na família das reduções de 60%: pagam 40% da alíquota cheia. Vale por LISTA — o produto precisa estar classificado na lista oficial de dispositivos de mobilidade e acessibilidade. Atenção: dispositivo MÉDICO (prótese/implante de uso clínico) tem a redução da mesma família, mas em ficha própria (medicamentos e dispositivos médicos).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['industria', 'comercio', 'servicos'],
    },
    na_pratica:
      'Fabricante/importador/distribuidor: mapear cada SKU ao código da lista de mobilidade e acessibilidade — item da lista sai a 10,6% (em 2033) e item fora da lista a 26,5%, na MESMA nota quando ocorrer. Adquirente PJ (clínica, escola, empresa com acessibilidade obrigatória): compra de item da lista gera crédito sobre a alíquota reduzida. Exemplo: cadeira de rodas vendida a R$ 5.000,00 embute 5.000 × 10,6% = R$ 530,00; fora da lista, embutiria R$ 1.325,00.',
    exemplo_numerico:
      'Importador vende em 2033 R$ 800.000,00 em dispositivos da lista e R$ 200.000,00 em acessórios fora dela: IBS/CBS = 800.000 × 10,6% + 200.000 × 26,5% = R$ 84.800,00 + R$ 53.000,00 = R$ 137.800,00 (contra R$ 265.000,00 se tudo fosse cheio — economia de R$ 127.200,00 para a cadeia).',
    pontos_atencao:
      'A LISTA de dispositivos e aparelhos (anexo com classificação própria) depende de ato regulamentar e é atualizada — conferir a versão vigente antes de parametrizar; o enquadramento de tecnologias assistivas híbridas (ex.: aplicativo + hardware) é caso a caso. Benefício fiscal específico por pessoa (ex.: isenção para PCD na compra de veículo) é disciplina DIFERENTE — não confundir com a redução setorial. Percentuais assumem 2033; recalcular em 2026-2032 com a alíquota de teste.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art132-cesta-basica-estendida',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 132',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Cesta básica nacional (alíquota zero com cashback) e produtos da cesta estendida (redução de 60%) — dois tratamentos, duas listas',
    titulo: 'Cesta básica: zero com cashback; cesta estendida: paga 40% da alíquota',
    explicacao_simples:
      'Existem DUAS cestas. A cesta básica nacional (arroz, feijão, pão etc.) tem alíquota ZERO — ninguém cobra IBS/CBS do produto — e o consumidor de baixa renda ainda recebe cashback sobre a parte de imposto que sobrar na operação. A cesta ESTENDIDA (outros produtos de consumo popular da lista) tem redução de 60%: paga 40% da alíquota. São listas diferentes, definidas por lei e regulamento — não é critério do vendedor escolher.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'agro'],
    },
    na_pratica:
      'Supermercado/indústria de alimentos: classificar o mix de produtos em cesta básica (zero), cesta estendida (10,6%) e demais (26,5%) — a mesma gôndola convive com os três tratamentos e a nota precisa separar por item. Compras de insumo a zero não geram crédito; venda a zero não gera débito — o saldo credor do produtor permanece e é ressarcível no ciclo curto. Exemplo: venda de R$ 100,00 em item da cesta estendida embute R$ 10,60 em 2033; item da cesta básica, R$ 0,00.',
    exemplo_numerico:
      'Varejo vende em 2033: R$ 400.000,00 em itens da cesta básica (zero), R$ 600.000,00 em itens da cesta estendida (10,6%) e R$ 500.000,00 em demais produtos (26,5%): IBS/CBS = 0 + 600.000 × 10,6% + 500.000 × 26,5% = R$ 63.600,00 + R$ 132.500,00 = R$ 196.100,00. PF de baixa renda na compra: cashback devolve a CBS integral e parte do IBS sobre os itens da cesta básica que embutirem imposto residual — regras de cadastro e teto dependem de regulamento.',
    pontos_atencao:
      'As LISTAS da cesta básica nacional e da cesta estendida são definidas em anexo e atualizadas por ato regulamentar — conferir item a item antes de parametrizar o cadastro de produtos (NCM). Regras do cashback (quem tem direito, teto, cadastro no programa) dependem de regulamentação do Comitê Gestor. Produtos processados/industrializados a partir de itens da cesta podem sair das listas — validar o grau de processamento caso a caso. Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art133-horticolas-agro-aquicola',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 133',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Hortículas, frutas e ovos in natura e produção da pecuária/aquicultura: alíquota zero ou redução de 60% conforme o produto e a lista',
    titulo: 'Fruta, verdura, ovo e produção do agro: zero ou 40% da alíquota, conforme a lista',
    explicacao_simples:
      'Produtos frescos (hortaliças, frutas, ovos in natura) e a produção da pecuária e da aquicultura têm o tratamento mais leve da reforma: parte deles sai com alíquota ZERO e parte com a redução de 60% (paga 40% da alíquota) — a fronteira exata entre um grupo e outro está na lista oficial. O objetivo é deixar comida mais barata na mesa, então o imposto some ou quase some do produtor até o consumidor.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['agro', 'comercio', 'industria'],
    },
    na_pratica:
      'Produtor rural e distribuidor de hortifrúti: classificar cada produto (in natura, processado mínimo, industrializado) na lista — o processamento pode tirar o produto do benefício (ex.: fruta in natura X polpa industrializada). Compra de insumo a zero não gera crédito; vender a zero não gera débito — produtor com custos tributados acumula saldo credor ressarcível no ciclo curto. Exemplo: caixa de verdura vendida a R$ 200,00 na hipótese de zero não embute IBS/CBS; item com redução de 60% embute R$ 21,20 em 2033.',
    exemplo_numerico:
      'Distribuidor vende em 2033 R$ 1.000.000,00: R$ 600.000,00 em itens a zero, R$ 400.000,00 em itens com redução de 60% → IBS/CBS = 0 + 400.000 × 10,6% = R$ 42.400,00 (contra R$ 265.000,00 se tudo fosse cheio). Seus insumos tributados (embalagens, frete) geram crédito de, ex., R$ 15.000,00 → saldo credor de R$ 27.400,00 no período, ressarcível conforme o ciclo legal.',
    pontos_atencao:
      'A delimitação exata (o que é zero, o que é 60%, o que é in natura X processado) depende da lista em anexo e de atos regulamentares — conferir a versão vigente por NCM antes de parametrizar. Produtor rural pessoa física e regimes de comercialização (feiras, atravessador) têm regras próprias de responsabilidade tributária — validar caso a caso. Crédito presumido/ressarcimento de produtor com vendas a zero: conferir o mecanismo vigente no texto consolidado.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art134-insumos-agropecuarios-aquicolas',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 134',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Insumos agropecuários e aquícolas (fertilizantes, defensivos, sementes, rações etc.): redução de 60% da alíquota conforme lista',
    titulo: 'Defensivo, fertilizante e ração: o campo compra com 40% da alíquota',
    explicacao_simples:
      'Os insumos que o produtor rural e o piscicultor usam na produção (fertilizantes, corretivos, defensivos agrícolas, sementes e mudas, rações e outros da lista oficial) têm alíquota reduzida em 60%: pagam 40% da alíquota cheia. A ideia é baratear o custo de produção do alimento — a redução vale por lista, por código de produto, e o adquirente credita normalmente o imposto destacado.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['agro', 'industria', 'comercio'],
    },
    na_pratica:
      'Revenda de insumos agropecuários (agropecuária, cooperativa): segregar o estoque por tratamento (item da lista a 10,6% × demais a 26,5%) — nota fiscal com destaque por item. Produtor comprador: o crédito do imposto reduzido é aproveitado normalmente na apuração — incluir a diferença na simulação de crédito (compra de R$ 100.000,00 em defensivo da lista credita R$ 10.600,00 em 2033, não R$ 26.500,00). Fabricante: revisar precificação da cadeia — o imposto embutido cai.',
    exemplo_numerico:
      'Cooperativa agropecuária vende em 2033 R$ 2.000.000,00 em insumos da lista e R$ 500.000,00 em itens fora dela: IBS/CBS = 2.000.000 × 10,6% + 500.000 × 26,5% = R$ 212.000,00 + R$ 132.500,00 = R$ 344.500,00. Produtor PJ que comprou R$ 500.000,00 em insumos da lista credita 500.000 × 10,6% = R$ 53.000,00 na apuração do período.',
    pontos_atencao:
      'A LISTA de insumos agropecuários e aquícolas (anexo) depende de ato regulamentar e pode divergir da lista de "alíquota reduzida de referência" usada em materiais anteriores (art. 48-A e afins) — conferir a lista vigente e a redação consolidada antes de parecer. Adubos/fertilizantes já com tratamentos constitucionais/legais específicos: verificar não cumulação (prevalece a maior). Crédito do adquirente segue a regra geral dos arts. 47-56 da LC 214/2025.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art139-producao-artistica-cultural-soberania',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 139',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Produção artística, cultural, jornalística, audiovisual, institucional, desportiva e de soberania nacional: redução de 60% conforme lista',
    titulo: 'Arte, jornalismo, esporte e conteúdo nacional: paga 40% da alíquota',
    explicacao_simples:
      'Bens e serviços ligados à produção artística e cultural, jornalismo e conteúdo editorial, produções audiovisuais e institucionais, eventos desportivos e produtos de soberania nacional têm a alíquota reduzida em 60% (pagam 40%). Vale por LISTA de atividades/produtos definida em anexo — nem toda atividade de "cultura" entra; o enquadramento é por código, não por autodeclaração.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['servicos', 'industria', 'comercio'],
    },
    na_pratica:
      'Produtora, jornal, gravadora, casa de shows e agência esportiva: enquadar cada serviço/produto na lista (por código NBS) e segregar na nota o que é reduzido do que é cheio (ex.: o show é reduzido; a venda de bebida no evento, não). Quem contrata (empresa que faz anúncio institucional, patrocina evento) credita o imposto reduzido destacado. Exemplo: produção de conteúdo institucional de R$ 50.000,00 embute 50.000 × 10,6% = R$ 5.300,00 em 2033, em vez de R$ 13.250,00.',
    exemplo_numerico:
      'Produtora audiovisual fatura em 2033 R$ 300.000,00 em produções da lista e R$ 100.000,00 em serviços fora dela (ex.: publicidade comercial pura): IBS/CBS = 300.000 × 10,6% + 100.000 × 26,5% = R$ 31.800,00 + R$ 26.500,00 = R$ 58.300,00 — contra R$ 106.000,00 se tudo fosse cheio.',
    pontos_atencao:
      'A LISTA de atividades e produtos (anexo NBS) e os critérios de enquadramento (o que é "institucional", o que é "de soberania nacional") dependem de ato regulamentar — conferir a versão vigente; a fronteira com publicidade comercial (sem redução) é o ponto mais sensível. Produção com incentivo fiscal específico (Lei Rouanet, audiovisual): combinar os regimes sem presumir cumulação (art. 7º-A da LC 227/2026). Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art140-inclusao-social',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 140',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Produtos e serviços voltados à inclusão social: redução de 60% conforme lista oficial',
    titulo: 'Produtos e serviços de inclusão social: paga 40% da alíquota',
    explicacao_simples:
      'Produtos e serviços destinados à inclusão social de grupos vulneráveis (listados oficialmente) têm alíquota reduzida em 60%: pagam 40% da alíquota cheia. O critério é o enquadramento na lista — não basta o discurso social do negócio; o item precisa estar classificado. Para o consumidor final, a redução chega como preço menor; para o prestador, como destaque de imposto menor na nota.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['servicos', 'comercio', 'industria'],
    },
    na_pratica:
      'ONGs, institutos, empresas de tecnologia assistiva e serviços socioassistenciais: verificar se a atividade/produto consta na lista (por código) e qual o tratamento das entidades sem fins lucrativos — parte delas pode ser IMUNE (art. 9º) em vez de reduzida, o que é melhor, mas exige requisitos. Adquirente PJ: crédito sobre o destaque reduzido. Exemplo: serviço de inclusão da lista faturado a R$ 20.000,00 embute 20.000 × 10,6% = R$ 2.120,00 em 2033.',
    exemplo_numerico:
      'Instituto PJ presta em 2033 R$ 500.000,00 em serviços da lista (com fins lucrativos, sem imunidade): IBS/CBS = 500.000 × 10,6% = R$ 53.000,00 — economia de R$ 79.500,00 contra a cheia. Se a entidade for imune qualificada: sem destaque de IBS/CBS e sem crédito para o contratante — planejar o contrato sabendo disso.',
    pontos_atencao:
      'A LISTA de produtos/serviços de inclusão social depende de ato regulamentar — conferir a versão vigente antes de afirmar o benefício. Diferença entre redução (paga 40%) e imunidade (paga nada, art. 9º) muda o contrato e o crédito do adquirente — analisar as duas rotas para entidades do terceiro setor. Percentuais assumem 2033; recalcular com a alíquota de teste em 2026-2032.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art141-profissionais-liberais-servicos-academicos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 141',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Serviços de profissionais liberais e serviços acadêmicos: redução de 60% da alíquota conforme lista',
    titulo: 'Advogado, contador, engenheiro: serviço liberal paga 40% da alíquota',
    explicacao_simples:
      'Os serviços prestados por profissionais liberais (advocacia, contabilidade, engenharia, medicina fora do serviço de saúde da lista, consultorias da lista) e os serviços acadêmicos têm alíquota reduzida em 60%: pagam 40% da alíquota cheia do IBS/CBS. É a mudança que mais atinge escritórios de serviços intelectuais: hoje esses serviços carregam ISS + PIS/Cofins e passarão a carregar IBS/CBS com desconto. Vale por LISTA — serviço fora da lista paga cheio.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['servicos'],
    },
    na_pratica:
      'Escritório de advocacia/contabilidade/engenharia: confirmar o enquadramento de cada tipo de serviço na lista (por código NBS) e simular a alíquota efetiva por ano da transição — em 2033, honorários de R$ 10.000,00 embutem 10.000 × 10,6% = R$ 1.060,00. Cliente PJ contratante: o destaque reduzido vira crédito integral — renegociar cláusulas de reembolso "sem imposto" que ficaram desatualizadas. Optante do Simples/MEI: combinar a redução com as regras do regime (Lote 4) — a alíquota do DAS é própria, e o efeito aparece no custo de quem contrata.',
    exemplo_numerico:
      'Escritório de consultoria PJ fatura em 2033 R$ 1.200.000,00 em serviços da lista: IBS/CBS = 1.200.000 × 10,6% = R$ 127.200,00 (contra R$ 318.000,00 na alíquota cheia — economia de R$ 190.800,00). Cliente corporativo que pagou R$ 100.000,00 de honorários no ano credita 100.000 × 10,6% = R$ 10.600,00.',
    pontos_atencao:
      'A LISTA de serviços de profissionais liberais e acadêmicos (anexo NBS) e os critérios de "profissional liberal" dependem de ato regulamentar — conferir a versão vigente; serviços mistos (consultoria + software, treinamento) podem se dividir entre reduzido e cheio na mesma nota. O ISS municipal permanece no período de transição — apurar os dois enquanto durar. Não cumular com outro benefício sem previsão expressa (art. 7º-A, LC 227/2026).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art142-transporte-publico-urbano',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 142',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Transporte público coletivo urbano, suburbano e metropolitano: redução de 60% da alíquota (ficha distinta do regime dos arts. 284-287, que cobre intermunicipal/interestadual/aéreo regional)',
    titulo: 'Ônibus, trem e barco da cidade: passagem com 40% da alíquota',
    explicacao_simples:
      'O transporte público coletivo DENTRO do município (urbano, suburbano e metropolitano — o ônibus e o trem do dia a dia) tem alíquota reduzida em 60%: paga 40% da alíquota cheia. Não confundir com o regime especial dos arts. 284-287 (ficha do Lote 7), que trata do coletivo INTERMUNICIPAL/INTERESTADUAL e do aéreo regional — lá a faixa urbana ferroviária/hidroviária chega a zero; aqui a regra é a redução de 60% da família dos arts. 128-142. Só entra o serviço público coletivo sob concessão/permissão/autorização.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['transporte', 'servicos'],
    },
    na_pratica:
      'Concessionária/permissionária de transporte urbano: apurar pela alíquota reduzida e revisar o regime de crédito das aquisições (ônibus, peças, combustível) conforme o texto consolidado — em alguns desenhos o setor tem vedação/restrição de crédito que precisa ser checada antes de precificar tarifa. Prefeitura/operador: acompanhar a regulação do bilhete único e integrado (a tarifa social pode ter cashback ou isenção própria). Exemplo: tarifa mensal de R$ 200,00 embute 200 × 10,6% = R$ 21,20 em 2033, em vez de R$ 53,00.',
    exemplo_numerico:
      'Operadora de ônibus urbano fatura em 2033 R$ 2.000.000,00 em tarifas do serviço coletivo sob concessão: IBS/CBS = 2.000.000 × 10,6% = R$ 212.000,00 — economia de R$ 318.000,00 contra a cheia. Viagem intermunicipal feita pelo mesmo grupo: NÃO usa esta regra — segue o regime dos arts. 284-287 (redução de 40%, com crédito do adquirente), ficha do Lote 7.',
    pontos_atencao:
      'O conceito de "urbano, suburbano e metropolitano" (inclusive linhas que cruzam a fronteira municipal da região metropolitana) e a exigência de concessão/permissão/autorização dependem da redação consolidada e de regulamentação — conferir antes de enquadar linhas específicas. Crédito das aquisições do setor: verificar se há vedação/restrição expressa (como no transporte ferroviário/hidroviário urbano do art. 285, II) antes de prometer crédito. Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art128-142-checklist-reducoes-60',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 128 a 142',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE9,
    tema: 'Checklist do bloco Família das reduções de 60%: enquadramento por lista, alíquota efetiva 40%, crédito do adquirente e convivência com zero/cashback',
    titulo: 'Checklist: meu cliente está na família das reduções de 60%?',
    explicacao_simples:
      'Fechando o bloco com a leitura prática: a família das reduções de 60% (arts. 128-142) cobre educação, saúde, medicamentos e dispositivos médicos, mobilidade e acessibilidade, cesta estendida, hortículas/produção agropecuária e aquícola, insumos agro, produção artística/cultural/desportiva, inclusão social, profissionais liberais/serviços acadêmicos e transporte público urbano. O passo a passo é sempre o mesmo: (1) o item está na LISTA oficial? (2) qual a alíquota efetiva no ano? (3) quem compra credita? (4) há outra redução concorrente (prevalece a maior)? — e atenção aos itens que ficam a ZERO (cesta básica, hortifrúti in natura), que seguem regra própria com cashback.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      'Rodar por cliente: 1) classificar cada produto/serviço por código NBS/NCM e marcar o tratamento (cheio, reduzido 60%, zero); 2) conferir se a atividade tem ficha própria na família (educação/saúde/medicamentos já têm fichas nos lotes anteriores — não duplicar análise); 3) calcular a alíquota efetiva por ano da transição (1% até 26,5%); 4) verificar o crédito do adquirente caso a caso; 5) checar reduções concorrentes (prevalece a maior — art. 7º-A da LC 227/2026); 6) documentar e revisar a cada atualização de lista do Comitê Gestor.',
    exemplo_numerico:
      'Portfólio de clientes em 2033: escola (educação, 10,6%), distribuidora de medicamentos (10,6% na lista), consultoria contábil (10,6% — art. 141), supermercado (mix: cesta básica a zero, estendida a 10,6%, demais a 26,5%), cooperativa agro (insumos a 10,6%), operadora de ônibus urbano (10,6%). Todos "reduzidos", mas a lista, o crédito do adquirente e o efeito no preço final são diferentes — esse é o mapa que o checklist fecha.',
    pontos_atencao:
      'Este registro é guia prático, não norma nova: as regras são as dos arts. 128-142 e anexos. Tudo que depende de regulamentação: as LISTAS de cada família (NBS/NCM) e suas atualizações por ato do Comitê Gestor/Poder Executivo, regras do cashback, critérios de enquadramento (profissional liberal, inclusão social, soberania nacional) e limites de crédito do adquirente. Não cumular reduções sem previsão expressa (art. 7º-A da LC 227/2026). Transporte coletivo intermunicipal/interestadual/aéreo regional: regime dos arts. 284-287 (Lote 7) — não confundir com o art. 142. O transporte público coletivo urbano também aparece em outros blocos desta matriz — usar a ficha do regime correto para cada operação.',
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

    for (const a of ARTIGOS_LOTE9_REDUCOES_60) {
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
      for (const a of ARTIGOS_LOTE9_REDUCOES_60) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
