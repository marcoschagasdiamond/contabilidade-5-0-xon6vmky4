// 0108 — LOTE 10 (Capítulo IV — Redução a ZERO, arts. 143 a 160 da LC 214/2025) — continuação
// da matriz artigo a artigo. Ficha a família completa da redução a ZERO do Título IV:
// hipótese geral (art. 143, I-VIII), dispositivos médicos (art. 144), dispositivos de
// acessibilidade (art. 145), medicamentos (art. 146), saúde menstrual (art. 147),
// hortícolas/frutas/ovos (art. 148), automóveis PCD/TEA e táxi (arts. 149-155) e
// serviços de ICT sem fins lucrativos (art. 156). A faixa termina com o Capítulo VI —
// reabilitação urbana (arts. 158-160, redução de 60%/80%), gravado como ponte.
//
// IMPORTANTE (divergência verificada nas fontes oficiais — normas.leg.br e texto
// compilado com LC 227/2026): a redução de 30% está NO ART. 127 (alíquota reduzida
// de referência: paga 70% da cheia) e a família de 60% está nos arts. 128-142
// (Lote 9, migração 0107). A faixa 143-160 é a redução A ZERO (Capítulo IV).
// As fichas registram a redação real e sinalizam a ponte com os lotes anteriores.
//
// JÁ EXISTEM (não recriar): educação/saúde/medicamentos (Lotes 1 e 7, arts. 128-130),
// transporte coletivo urbano (art. 142, Lote 9) e transporte intermunicipal
// (arts. 284-287, Lote 7). O art. 148 (hortícolas) e o art. 132 (cesta estendida)
// convivem com o Lote 9 — lá redução de 60%; aqui a hipótese correspondente a ZERO.
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é API do
// client SDK — NÃO existe aqui). Idempotente: pula a chave existente.

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const BLOCO_LOTE10 = 'Redução a zero (Arts. 143 a 160)'

const ARTIGOS_LOTE10_REDUCAO_ZERO = [
  {
    chave: 'lc214-art143-reducao-zero-hipotese-geral',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 143',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Hipótese geral da redução a ZERO: os 8 grupos de bens e serviços do Capítulo IV (dispositivos médicos e de acessibilidade, medicamentos, saúde menstrual, hortícolas/frutas/ovos, automóveis PCD/táxi, ICT sem fins lucrativos)',
    titulo: 'Redução a zero: produtos essenciais sem IBS/CBS — os 8 grupos do art. 143',
    explicacao_simples:
      'Além da cesta básica, outro conjunto de itens essenciais fica com alíquota ZERO de IBS/CBS: ninguém cobra o imposto sobre eles. São 8 grupos: dispositivos médicos, dispositivos de acessibilidade para pessoas com deficiência, medicamentos, produtos de saúde menstrual, produtos hortícolas/frutas/ovos, automóveis comprados por pessoas com deficiência/TEA ou por taxistas, e serviços de pesquisa e desenvolvimento de ICT sem fins lucrativos. Zero é diferente de "reduzido": nas reduções (de 30%, 60% etc.) alguém paga uma fração da alíquota; no zero, não sai imposto nenhum — mas o comprador também não toma crédito do imposto que não foi cobrado.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'transporte'],
    },
    na_pratica:
      'Vendedor de qualquer item do grupo: emitir nota com alíquota zero no IBS/CBS e segregar o item dos demais (a mesma nota pode misturar item a zero, item reduzido e item cheio). Comprador PJ: aquisição a zero NÃO gera crédito (a regra da imunidade de exportação não se aplica aqui — o art. 49 já trata do crédito na hipótese de redução a zero). Exemplo: em 2033, aparelho auditivo vendido a R$ 3.000,00 embute R$ 0,00 de IBS/CBS; dentro da família de 60% (Lote 9, art. 131) seria 10,6%; fora de qualquer benefício, 26,5% = R$ 795,00.',
    exemplo_numerico:
      'Distribuidora médica vende em 2033 R$ 1.000.000,00: R$ 700.000,00 em itens do art. 143 (zero), R$ 200.000,00 em itens com redução de 60% (10,6%) e R$ 100.000,00 em itens cheios (26,5%) → IBS/CBS = 0 + 200.000 × 10,6% + 100.000 × 26,5% = R$ 21.200,00 + R$ 26.500,00 = R$ 47.700,00. Se tudo fosse cheio: R$ 265.000,00. Se o vendedor confundisse zero com reduzido (cobrando 10,6% do item a zero), cobraria imposto indevido do cliente.',
    pontos_atencao:
      'ZERO não é o mesmo que "reduzido de 30% ou 60%": na redução (art. 127 e arts. 128-142 — Lote 9) paga-se uma fração da alíquota; no zero, nada — e a regra de crédito do adquirente é própria (conferir o art. 49 e o texto consolidado). Cada grupo do art. 143 tem ficha própria nesta matriz (arts. 144-156). As LISTAS de cada grupo ficam em anexos (NCM/NBS) atualizados por ato regulamentar. Redação conforme a LC 227/2026 — conferir o texto consolidado antes de parecer definitivo.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art144-dispositivos-medicos-zero',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 144',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Dispositivos médicos com alíquota zero: Anexo XII (todos) e Anexo IV (compra pelo poder público ou entidade imune com Cebas/SUS), com requisitos da Anvisa',
    titulo: 'Dispositivos médicos: IBS/CBS zero — lista depende de quem compra',
    explicacao_simples:
      'Dispositivos médicos (próteses, implantes, equipamentos de uso clínico) ficam com IBS/CBS ZERO em duas situações: (1) os itens do Anexo XII — para qualquer comprador; (2) os itens do Anexo IV — só quando comprados por órgão público ou por entidade de saúde imune com Cebas que atende o SUS. O produto ainda precisa cumprir requisitos da Anvisa. Em emergência de saúde pública, um ato conjunto Fazenda + Comitê Gestor pode incluir dispositivos fora da lista, valendo só durante a emergência.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['industria', 'comercio', 'servicos'],
    },
    na_pratica:
      'Fabricante/importador/distribuidor: cadastrar cada dispositivo com o código do Anexo XII e do Anexo IV — a venda do item do Anexo XII sai a zero para qualquer cliente; a do item que está SÓ no Anexo IV sai a zero apenas para o poder público ou Cebas/SUS, e cheia (26,5%) para os demais compradores. Hospital/comprador público: exigir a nota com alíquota zero e conferir o requisito Anvisa do produto. Exemplo: implante do Anexo XII vendido a R$ 10.000,00 embute R$ 0,00 em 2033; o mesmo item fora da lista embutiria R$ 2.650,00.',
    exemplo_numerico:
      'Distribuidora fatura em 2033 R$ 500.000,00 em dispositivos do Anexo XII (zero) e R$ 200.000,00 em dispositivos que estão apenas no Anexo IV, vendidos a clínicas privadas (26,5%): IBS/CBS = 0 + 200.000 × 26,5% = R$ 53.000,00. Se a mesma venda fosse para hospital com Cebas/SUS, seria 0 + 0 = R$ 0,00. A lista define o benefício — sem conferência por item, a empresa erra o imposto nas duas direções.',
    pontos_atencao:
      'Os Anexos XII e IV (classificação NCM/SH) dependem de ato regulamentar e são atualizados — conferir a versão vigente por item antes de parametrizar o cadastro. Requisitos Anvisa são condição do benefício (produto sem conformidade sanitária perde o zero). Mecanismo de emergência de saúde pública (ato conjunto Fazenda + Comitê Gestor): vigência limitada ao período e à localidade. Crédito do adquirente na compra a zero: verificar o texto consolidado (art. 49 e seguintes). Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art145-dispositivos-acessibilidade-zero',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 145',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Dispositivos de acessibilidade para pessoas com deficiência com alíquota zero: Anexo XIII (todos) e Anexo V (compra pelo poder público ou entidade imune com Cebas), requisitos Anvisa',
    titulo: 'Dispositivos de acessibilidade: IBS/CBS zero para produtos do Anexo XIII',
    explicacao_simples:
      'Dispositivos de acessibilidade próprios para pessoas com deficiência (ex.: cadeiras de rodas, aparelhos auditivos, tecnologias assistivas) ficam com IBS/CBS ZERO nos mesmos moldes dos dispositivos médicos: os itens do Anexo XIII são zero para qualquer comprador; os do Anexo V são zero só na compra pelo poder público ou por entidade imune com Cebas que atende o SUS. Requisitos da Anvisa são condição. ATENÇÃO: a família de reduções de 60% também cobre mobilidade e acessibilidade (art. 131, Lote 9) — não confundir: aqui é o tratamento mais forte, ZERO, pela lista do Capítulo IV.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['industria', 'comercio', 'servicos'],
    },
    na_pratica:
      'Loja/fabricante de produtos de acessibilidade: verificar em qual anexo (XIII ou V) o produto está classificado — a venda a PF (consumidor final) do item do Anexo XIII sai a zero; o item que está só no Anexo V sai a zero apenas para o poder público/Cebas-SUS e cheio para o restante. Pessoas com deficiência: o zero vem de lista, não de requerimento — o preço de prateleira já deve refletir. Exemplo: cadeira de rodas do Anexo XIII vendida a R$ 5.000,00 embute R$ 0,00 em 2033; no regime de redução de 60% (art. 131) seria R$ 530,00; cheia, R$ 1.325,00.',
    exemplo_numerico:
      'Varejo de tecnologia assistiva vende em 2033 R$ 400.000,00 em produtos do Anexo XIII (zero) e R$ 150.000,00 em acessórios fora das listas (26,5%): IBS/CBS = 0 + 150.000 × 26,5% = R$ 39.750,00 — contra R$ 145.750,00 se tudo fosse cheio. Cliente PJ (empresa que adapta a frota/escritório) que comprou item do Anexo XIII: sem crédito do imposto zerado; acessórios cheios creditam 26,5% normalmente.',
    pontos_atencao:
      'Duplicidade aparente com o art. 131 (redução de 60%, Lote 9): o produto pode constar tanto da lista de redução quanto da lista de ZERO — nessa disputa, aplicar o tratamento MAIS benéfico (zero), confirmando a regra de não cumulação do art. 7º-A da LC 227/2026. Os Anexos XIII e V dependem de ato regulamentar e são atualizados — conferir por NCM antes de parametrizar. Requisitos Anvisa são condição. Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art146-medicamentos-zero',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 146',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Medicamentos com alíquota zero: por finalidade terapêutica (doenças raras, negligenciadas, oncologia, diabetes, HIV/IST, cardiovasculares, Farmácia Popular) + compra pública/Cebas + soros e vacinas — redação da LC 227/2026',
    titulo: 'Medicamentos essenciais: IBS/CBS zero por finalidade terapêutica',
    explicacao_simples:
      'Medicamentos registrados na Anvisa ficam com IBS/CBS ZERO quando destinados, conforme o registro sanitário, a um grupo de finalidades terapêuticas: doenças raras, doenças negligenciadas, oncologia, diabetes, HIV/aids e outras infecções sexualmente transmissíveis, doenças cardiovasculares e o Programa Farmácia Popular do Brasil (ou equivalente). Também são zero os medicamentos comprados por órgãos públicos, por entidades de saúde imunes com Cebas/SUS e os soros e vacinas. Com a LC 227/2026, o zero deixou de depender de uma lista anexa de medicamentos: vale pela FINALIDADE terapêutica registrada.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Farmácia, distribuidora e indústria: classificar cada medicamento pela finalidade terapêutica do registro Anvisa (não pela lista anexa antiga) — medicamento dentro das finalidades sai a zero para qualquer comprador; fora delas, segue a redução da família de 60% (Lote 9, art. 128/129) ou cheio. Sorologias e vacinas: zero. Exemplo: caixa de insulina vendida a R$ 150,00 embute R$ 0,00 em 2033 (diabetes); anti-inflamatório comum segue outro tratamento (10,6% na família de 60%, se classificado lá).',
    exemplo_numerico:
      'Distribuidora farmacêutica vende em 2033 R$ 2.000.000,00: R$ 800.000,00 em medicamentos das finalidades do art. 146 (zero), R$ 900.000,00 em demais medicamentos da lista de redução de 60% (10,6%) e R$ 300.000,00 em cosméticos/dermocosméticos (26,5%) → IBS/CBS = 0 + 900.000 × 10,6% + 300.000 × 26,5% = R$ 95.400,00 + R$ 79.500,00 = R$ 174.900,00 — contra R$ 530.000,00 se tudo fosse cheio.',
    pontos_atencao:
      'A mudança da LC 227/2026 (zero por finalidade terapêutica, não por lista anexa) é recente: conferir o texto consolidado e os atos do Comitê Gestor que detalham a comprovação da finalidade pelo registro sanitário antes de parametrizar o sistema. A fronteira medicamento × dermocosmético e a classificação por código continuam sendo o ponto mais sensível da farmácia. Não confundir com a redução de 60% dos demais medicamentos (Lote 9, arts. 128/129). Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art147-saude-menstrual-zero',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 147',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Produtos de cuidados básicos à saúde menstrual com alíquota zero: tampões, absorventes internos/externos (descartáveis ou reutilizáveis), calcinhas absorventes e coletores — código 9619.00.00 e requisitos Anvisa',
    titulo: 'Absorventes, tampões e coletores: IBS/CBS zero',
    explicacao_simples:
      'Os produtos de cuidados básicos à saúde menstrual ficam com IBS/CBS ZERO: tampões, absorventes internos e externos (descartáveis ou reutilizáveis), calcinhas absorventes e coletores menstruais. Condição: o produto deve estar classificado no código 9619.00.00 da NCM/SH e atender às normas da Anvisa. É o tratamento mais forte — nada de imposto na venda ao consumidor final.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria'],
    },
    na_pratica:
      'Varejo/farmácia/indústria: parametrizar os SKUs do código 9619.00.00 como alíquota zero e segregar dos itens cheios — o supermercado tem absorvente a zero ao lado de produtos de higiene a 26,5% na mesma nota. Comprador: aquisição a zero não gera crédito. Exemplo: pacote de absorvente vendido a R$ 20,00 embute R$ 0,00 em 2033; embutiria R$ 5,30 se fosse cheio.',
    exemplo_numerico:
      'Supermercado vende em 2033 R$ 120.000,00 em produtos de saúde menstrual (zero) em um faturamento total de R$ 2.000.000,00 (demais itens a 26,5%): IBS/CBS = 0 + 1.880.000 × 26,5% = R$ 498.200,00. Sem o benefício do art. 147, o imposto do mix seria R$ 530.000,00 — o item zerado alivia R$ 31.800,00 na cadeia e reduz o preço de prateleira do produto.',
    pontos_atencao:
      'A conformidade com o código NCM 9619.00.00 e com as normas da Anvisa é condição do benefício — produto similar fora do código não herda o zero. Atualizações do rol e da classificação dependem de ato regulamentar — conferir a versão vigente antes de parametrizar. Percentuais assumem 2033; recalcular com a alíquota de teste em 2026-2032.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art148-horticolas-frutas-ovos-zero',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 148',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Produtos hortícolas, frutas e ovos com alíquota zero: Anexo XV com classificação NCM/SH — inclui os preparados mínimos (cortados, ralados, descascados, congelados, embalados)',
    titulo: 'Fruta, verdura e ovo: IBS/CBS zero pelo Anexo XV',
    explicacao_simples:
      'Os produtos hortícolas, frutas e ovos da lista do Anexo XV ficam com IBS/CBS ZERO. A regra é generosa na forma de apresentação: o produto vale mesmo inteiro, cortado, ralado, descascado, lavado, embalado, fresco, resfriado ou congelado — inclusive misturado. Ou seja, o minimercado que vende salada lavada e embalada também tem o benefício, desde que o produto esteja na lista. PONTE com o Lote 9: o art. 133 tratou desses produtos pela família de redução de 60%; aqui o Capítulo IV dá o tratamento mais forte, zero, conforme o Anexo XV.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['agro', 'comercio', 'industria'],
    },
    na_pratica:
      'Hortifrúti, supermercado e agroindústria: classificar cada produto pelo Anexo XV (NCM/SH) — item da lista sai a zero mesmo processado minimamente; item fora da lista segue a redução de 60% (art. 133, Lote 9) ou cheio. O beneficiamento mínimo (corte, lavagem, congelamento) NÃO tira o benefício se a classificação NCM for mantida — a fronteira é com o processamento industrial que muda o código. Exemplo: salada pronta embalada de R$ 15,00 do Anexo XV embute R$ 0,00 em 2033.',
    exemplo_numerico:
      'Centro de distribuição de hortifrúti vende em 2033 R$ 1.500.000,00: R$ 900.000,00 em itens do Anexo XV (zero), R$ 400.000,00 em itens com redução de 60% (10,6%) e R$ 200.000,00 em itens processados/fora da lista (26,5%) → IBS/CBS = 0 + 400.000 × 10,6% + 200.000 × 26,5% = R$ 42.400,00 + R$ 53.000,00 = R$ 95.400,00 — contra R$ 397.500,00 se tudo fosse cheio.',
    pontos_atencao:
      'O Anexo XV (NCM/SH) depende de ato regulamentar e convive com a lista da redução de 60% do art. 133 (Lote 9) — o MESMO produto pode estar nas duas; nessa disputa, aplicar o tratamento mais benéfico (zero), confirmando o art. 7º-A da LC 227/2026. A fronteira entre o "processamento mínimo" que preserva o zero e o processamento industrial que troca o código NCM é o ponto mais sensível — validar caso a caso. Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art149-155-automoveis-pcd-tea-taxi-zero',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 149 a 155',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Automóveis de passageiros com alíquota zero: pessoas com deficiência/TEA (preço até R$ 200.000,00, benefício limitado a R$ 100.000,00) e taxistas (elétrico ou até 2.000 cm³ renovável/híbrido) — reconhecimento, intervalos e penalidade',
    titulo: 'Carro para PCD e taxista: IBS/CBS zero com teto e regras próprias',
    explicacao_simples:
      'Automóveis de passageiros de fabricação nacional, com no mínimo 4 portas (inclusive de acesso ao bagageiro), ficam com IBS/CBS ZERO na compra por dois grupos: (1) pessoas com deficiência física, visual, auditiva, mental severa/profunda ou com TEA moderado/grave — carro com preço de venda até R$ 200.000,00, mas o benefício fica limitado à fatia da operação de até R$ 100.000,00; (2) motoristas profissionais autônomos (táxi), que precisam de autorização/permissão/concessão do poder público e carro elétrico, híbrido, a combustível renovável ou com motor de até 2.000 cm³. O direito é reconhecido pela administração tributária estadual e pela Receita Federal ANTES da compra, a compra se repete no mínimo a cada 3 anos (PCD, redação da LC 227/2026) ou 2 anos (táxi) — e vender o carro antes do prazo obriga a devolver o imposto dispensado, com multa e juros (exceto perda total, furto/roubo, falecimento ou alienação fiduciária).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria'],
    },
    na_pratica:
      'Concessionária/lojista: vender o automóvel a zero SOMENTE com o reconhecimento prévio do direito (documento da administração tributária estadual + RFB) — sem ele, a nota sai cheia. Acessórios opcionais que não sejam equipamentos originais pagam imposto normalmente (art. 154). Beneficiário: comprar dentro dos limites (preço/teto) e não revender antes do intervalo mínimo — a alienação antecipada para quem não tem direito gera o recolhimento dos tributos dispensados + multa + juros (art. 155). Representante legal de PCD sem capacidade plena: compra em nome dele, com responsabilidade solidária.',
    exemplo_numerico:
      'Pessoa com deficiência compra em 2033 carro de R$ 120.000,00 (com direito reconhecido): benefício limitado a R$ 100.000,00 → IBS/CBS = 0 sobre os primeiros R$ 100.000,00 + 20.000 × 26,5% = R$ 5.300,00 sobre o excedente. Sem o benefício, seria R$ 31.800,00. Taxista compra carro elétrico de R$ 150.000,00 (fora do teto do PCD, mas é hipótese do inciso I): IBS/CBS = R$ 0,00. Venda do carro PCD em 1 ano para pessoa sem direito: recolher os R$ 26.500,00 dispensados + multa + juros.',
    pontos_atencao:
      'Os limites de preço (R$ 200.000,00) e de benefício (R$ 100.000,00) têm redação da LC 227/2026 e são atualizados anualmente pela Tabela Fipe (só para ampliar) por ato conjunto Fazenda + Comitê Gestor — conferir os valores vigentes no ano da compra. O intervalo do PCD mudou de 4 para 3 anos pela LC 227/2026 (Vide ADI 7790 — conferir a redação consolidada). Requisitos de deficiência (art. 150) e reconhecimento prévio (art. 153) dependem de regulamentação das administrações tributárias. O benefício é do COMPRADOR (PF/taxista): o vendedor só aplica o zero com o reconhecimento em mãos.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art156-ict-pesquisa-desenvolvimento-zero',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 156',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Serviços de pesquisa e desenvolvimento por ICT sem fins lucrativos e fundações de apoio com alíquota zero: para a administração pública ou para contribuinte do regime regular — requisitos estatutários e imunidade do art. 9º',
    titulo: 'ICT sem fins lucrativos: P&D prestado com IBS/CBS zero',
    explicacao_simples:
      'Instituições Científicas, Tecnológicas e de Inovação (ICTs) SEM fins lucrativos, e também as fundações de apoio credenciadas, prestam serviços de pesquisa e desenvolvimento com IBS/CBS ZERO quando o contratante é a administração pública (direta, autarquias e fundações públicas) ou um contribuinte do regime regular do IBS/CBS. Condições da ICT: objetivo social/estatutário com pesquisa básica ou aplicada de caráter científico/tecnológico, ou desenvolvimento de novos produtos, serviços ou processos, e cumprir as condições para gozo da imunidade do art. 9º (o mesmo padrão das instituições de educação e assistência social). Redação dada pela LC 227/2026.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real'],
      setores: ['servicos', 'industria'],
    },
    na_pratica:
      'ICT/fundação de apoio: documentar o enquadramento (estatuto com P&D, credenciamento, imunidade do art. 9º) e emitir a nota do serviço de P&D a zero quando o tomador for ente público ou contribuinte do regime regular — tomador fora dessas hipóteses: conferir o tratamento residual no texto consolidado. Empresa contratante (regime regular): a nota a zero não gera crédito — negociar o preço sabendo que o imposto some da cadeia, mas não volta como crédito. Exemplo: projeto de P&D de R$ 300.000,00 prestado a empresa do regime regular embute R$ 0,00 em 2033; seria R$ 79.500,00 a 26,5%.',
    exemplo_numerico:
      'ICT sem fins lucrativos presta em 2033 R$ 1.000.000,00 em P&D: R$ 600.000,00 para órgão público e R$ 400.000,00 para empresa do regime regular → IBS/CBS = R$ 0,00 nas duas (contra R$ 265.000,00 na cheia). Se a mesma ICT prestar serviço comercial fora da hipótese (ex.: curso remunerado sem vínculo com P&D), o item segue o regime geral — segregá-lo na nota.',
    pontos_atencao:
      'Condições de qualificação da ICT (estatuto, credenciamento da fundação de apoio, imunidade do art. 9º) dependem de regulamentação e de comprovação perante o fisco — conferir o texto consolidado (redação da LC 227/2026) antes de emitir nota a zero. A fronteira P&D × atividade comercial comum da ICT é o ponto sensível: só o serviço de pesquisa e desenvolvimento entra. Crédito do tomador na compra a zero: verificar o texto consolidado (art. 49). Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art158-160-reabilitacao-urbana-reducao-60-80',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 158 a 160',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Reabilitação urbana de zonas históricas e áreas críticas (arts. 158-160): redução de 60% nas operações do projeto (80% na locação de imóveis) — exige lei municipal, projeto aprovado pela Comissão Tripartite e lei ordinária federal de regulamentação',
    titulo:
      'Reabilitação urbana: obras e locação em zona histórica com redução de 60% (locação, 80%)',
    explicacao_simples:
      'Projetos de reabilitação urbana de zonas históricas e de áreas críticas de recuperação e reconversão urbanística (preservação patrimonial, qualificação de espaços públicos, recuperação de áreas habitacionais, restauração de imóveis e melhoria de infraestrutura e mobilidade) têm alíquota do IBS/CBS reduzida em 60% (paga 40%) — e em 80% (paga 20%) quando for locação de imóveis dentro do projeto. NÃO é automático: precisa (1) de lei municipal ou distrital delimitando a zona, (2) de projeto de desenvolvimento econômico e social apresentado pelo Município à Comissão Tripartite e aprovado, e (3) de lei ordinária federal que estabeleça conceitos, critérios e governança. Sem esses três degraus, não há benefício.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario', 'servicos', 'industria'],
    },
    na_pratica:
      'Construtora, incorporadora, escritório de arquitetura/engenharia e investidor em locação: antes de precificar projeto em zona histórica, confirmar a tríade (lei municipal de delimitação + projeto aprovado pela Comissão Tripartite + regulamentação federal vigente) e em qual operação do art. 162 o serviço se enquadra (projetos arquitetônicos/urbanísticos/engenharia, execução de obra e construção civil, reparação/restauração/conservação/reforma de imóveis, serviços técnicos correlatos, primeira alienação de imóvel na zona reabilitada; locação: 80%). Exemplo: reforma de R$ 500.000,00 em imóvel de zona aprovada embute 500.000 × 10,6% = R$ 53.000,00 em 2033; locação anual de R$ 120.000,00 no mesmo projeto embute 120.000 × 5,3% = R$ 6.360,00.',
    exemplo_numerico:
      'Grupo imobiliário executa em 2033 projeto aprovado: R$ 2.000.000,00 em obras e serviços correlatos (redução de 60% → 10,6%) e recebe R$ 600.000,00 de locações no imóvel reabilitado (redução de 80% → 5,3%): IBS/CBS = 2.000.000 × 10,6% + 600.000 × 5,3% = R$ 212.000,00 + R$ 31.800,00 = R$ 243.800,00 — contra R$ 689.000,00 na cheia. Projeto NÃO aprovado pela Comissão Tripartite: tudo a 26,5% — R$ 445.200,00 a mais.',
    pontos_atencao:
      'O benefício depende de regulamentação pendente em TRÊS camadas: lei ordinária federal (conceitos de preservação/recuperação/reconversão/reabilitação, vinculação e critérios da Comissão Tripartite e governança — art. 163), leis municipais/distritais de delimitação e aprovação de projetos pela Comissão Tripartite (arts. 160-163) — enquanto não existirem, o regime é letra morta. A redução vale só para as operações listadas no art. 162 (projetos, execução de obra, reparação/restauração, serviços correlatos e primeira alienação); locação: 80%. Percentuais assumem 2033; conferir a redação consolidada (LC 227/2026).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art143-160-checklist-reducao-zero',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 143 a 160',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE10,
    tema: 'Checklist do bloco Redução a ZERO (Capítulo IV): os 8 grupos do art. 143, listas por anexo, crédito do adquirente na compra a zero e a ponte com as famílias de 30% (art. 127) e 60% (arts. 128-142)',
    titulo: 'Checklist: meu cliente está na redução a zero (ou nas famílias de 30%/60%)?',
    explicacao_simples:
      'Fechando o bloco com o mapa prático: a faixa 143-160 é o Capítulo IV da lei — a REDUÇÃO A ZERO. Os 8 grupos do art. 143 (dispositivos médicos, acessibilidade, medicamentos, saúde menstrual, hortícolas/frutas/ovos, automóveis PCD/TEA e táxi, ICT sem fins lucrativos) e a reabilitação urbana (arts. 158-160, que na verdade é redução de 60%/80%) formam o tratamento mais forte da reforma. O passo a passo: (1) o item está na LISTA/hipótese do Capítulo IV? (2) se não, está na família de 60% (arts. 128-142, Lote 9) ou de 30% (art. 127)? (3) quem compra credita? (4) há duas hipóteses concorrentes? — prevalece a MAIS benéfica (zero vence redução).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      'Rodar por cliente: 1) classificar cada produto/serviço por código NBS/NCM e marcar o tratamento (zero, reduzido 30%, reduzido 60%, cheio); 2) para zero, confirmar a hipótese específica (lista anexa, quem compra, requisitos Anvisa, reconhecimento prévio no caso dos automóveis); 3) calcular a alíquota efetiva por ano da transição (1% até 26,5%); 4) verificar o crédito do adquirente — compra a zero NÃO gera crédito; 5) em caso de concorrência de hipóteses, aplicar a mais benéfica (art. 7º-A da LC 227/2026); 6) documentar e revisar a cada atualização de lista do Comitê Gestor.',
    exemplo_numerico:
      'Portfólio de clientes em 2033: distribuidora médica (Anexo XII a zero), farmácia (insulina a zero, demais medicamentos a 10,6%, dermocosméticos a 26,5%), supermercado (hortifrúti do Anexo XV a zero, cesta estendida a 10,6%), concessionária (carro PCD a zero com reconhecimento, acessório a 26,5%), ICT de pesquisa (P&D a zero), construtora em zona histórica aprovada (10,6%; locação 5,3%). Zero, 30%, 60% e cheio convivem no mesmo portfólio — o checklist fecha o mapa.',
    pontos_atencao:
      'Este registro é guia prático, não norma nova: as regras são as dos arts. 143-163 e anexos. Tudo que depende de regulamentação: os ANEXOS de cada grupo (XII, XIII, IV, V, XV), a comprovação da finalidade terapêutica dos medicamentos (LC 227/2026), os limites e atualização dos valores dos automóveis (Tabela Fipe), o reconhecimento prévio do direito, as condições da ICT e a regulamentação da reabilitação urbana (lei federal + comissão + lei municipal). Crédito na compra a zero: conferir o art. 49 e o texto consolidado. Não confundir zero com as famílias de 30% (art. 127) e 60% (Lote 9) — prevalece a mais benéfica.',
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

    for (const a of ARTIGOS_LOTE10_REDUCAO_ZERO) {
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
      for (const a of ARTIGOS_LOTE10_REDUCAO_ZERO) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
