// 0106 — LOTE 8 (Importação + Substituição Tributária e Antecipação, LC 214/2025) — continuação da
// matriz artigo a artigo (coleção matriz_artigos, 106 registros após o Lote 7).
//
// BLOCO A — IMPORTAÇÃO: numeração CONFERIDA na fonte (planalto.gov.br/lcp214.htm, PDF atualizado
// da Câmara e material oficial do curso CFC/RFB "CBS no comércio exterior", 26/05/2026):
// o importador é QUALQUER pessoa (art. 65), com ou sem inscrição, inclusive PF e entidade sem
// personalidade jurídica; alíquota na importação citada como art. 82 e sujeição passiva como
// arts. 83-85 (importador, adquirente de mercadoria entrepostada, transportador/depositário/novo
// beneficiário); isenções de bagagem e remessas internacionais no art. 94 (PF→PF, isenta de II,
// sem intermediação de plataforma). O briefing pedia arts. 6º/156 e 155+ — divergência registrada:
// arts. 155+ da LC 214 são transição ICMS/ISS; ZFM/ALC vira nos arts. 448-452. O material da RFB
// cita também art. 171 para as isenções — possível renumeração na consolidação (LC 227/2026):
// conferir o texto vigente antes de parecer (marcado nos pontos_atencao).
//
// BLOCO B — SUBSTITUIÇÃO TRIBUTÁRIA E ANTECIPAÇÃO: a LC 214/2025 NÃO criou regime geral de ST
// para IBS/CBS. O material próprio do bloco vive em: art. 10, §§ 5º-7º (antecipação do
// recolhimento nas operações interestaduais com bem material), art. 22 (substituto — plataformas
// digitais e outros eleitos respondem pela INTEGRALIDADE das obrigações) e atos do Comitê Gestor
// que elegerem hipóteses setoriais. Responsabilidade por mercadoria descaracterizada/desgarrada:
// hipótese específica para IBS/CBS depende de regulamentação — gravada por remissão à lógica do
// ICMS (Lei Kandir, art. 6º, § 6º) e à responsabilidade do art. 22, com pendência marcada.
// O briefing pedia arts. 74+/156+ — divergence registrada (arts. 74+ não são ST; 156+ é transição).
//
// Já existiam de lotes anteriores (não recriar): lc214-art63-importacao (crédito na importação,
// Lote 1), lc214-art134/art135 (obrigações e PF que importa, Lote 5), lc214-art22? não —
// plataformas digitais em regime próprio não têm ficha ainda; dec12955-split-payment (95).
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é API do
// client SDK — NÃO existe aqui). Idempotente: pula a chave existente.

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]
const ANOS_REGIME = [2027, 2028, 2029, 2030, 2031, 2032, 2033]

const ARTIGOS_LOTE8_IMPORTACAO_ST = [
  {
    chave: 'lc214-art65-importador-equiparado-todos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 65',
    livro: 'LC 214/2025',
    bloco: 'Importação',
    tema: 'Importador equiparado a contribuinte: QUALQUER pessoa que importe responde pelo IBS/CBS — PJ, PF, com ou sem inscrição, até entidade sem personalidade jurídica',
    titulo: 'Importou, responde: importador é contribuinte mesmo sem CNPJ',
    explicacao_simples:
      'Quem traz bem ou serviço de fora para dentro do país entra no imposto na entrada, não importa quem seja: empresa com CNPJ, pessoa física sem inscrição, filial de fora, até associação sem registro. Não existe "importador pequeno" no IBS/CBS: a regra alcança qualquer pessoa que promova a importação de bem material ou contrate serviço de fornecedor do exterior. É o espelho do regime regular: a importação é tratada como operação onerosa e o importador é equiparado ao contribuinte.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'transporte'],
    },
    na_pratica:
      'Mapear na carteira quem importa (mesmo que esporádico): máquina, insumo, amostra, compra em site internacional em nome da empresa. PF sem inscrição que importa bem de valor também responde — orientar antes da compra. O imposto da entrada tem de entrar no "landed cost" (custo total da importação), senão a margem da operação fica furada. Exemplo: importação de insumo de R$ 100.000,00 em 2033 embute 26,5% de IBS/CBS na entrada — somar ao custo antes de precificar.',
    exemplo_numerico:
      'Indústria importa insumo de R$ 100.000,00 (valor aduaneiro) em 2033: IBS/CBS na importação = 100.000 × 26,5% = R$ 26.500,00, recolhidos na entrada. Como é insumo do negócio, o valor vira CRÉDITO do importador pela regra geral dos arts. 47-56 — a importação "paga na porta e credita depois", pela mesma nota. PF que importa bem de uso pessoal de R$ 10.000,00 paga os mesmos 26,5% (R$ 2.650,00) SEM crédito — custo final cheio.',
    pontos_atencao:
      'Já existe ficha do CRÉDITO na importação (art. 63, Lote 1) e das OBRIGAÇÕES do importador (arts. 134-135, Lote 5) — esta ficha é o enquadramento do importador, não duplicar. Equiparação alcança entidade sem personalidade jurídica (sociedade de fato) — validar caso concreto. A mecânica de cobrança da PF (quem retém, em que momento do desembaraço) depende de regulamentação RFB/Comitê Gestor. Isenções de bagagem/remessas têm ficha própria (art. 94) — não presumir isenção fora delas.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'dec12955-importacao-fato-gerador-liberacao',
    lei: 'Decreto 12.955/2026',
    numero_artigo: 'Decreto 12.955/2026 — Capítulo da importação',
    livro: 'Decreto 12.955/2026',
    bloco: 'Importação',
    tema: 'Fato gerador na importação: extinção do débito na LIBERAÇÃO da mercadoria da zona primária — o regulamento da CBS detalha o momento e a base (valor aduaneiro + tributos + despesas)',
    titulo: 'Fato gerador na importação: a conta fecha quando a mercadoria é liberada',
    explicacao_simples:
      'Na importação, o imposto fica devido quando a mercadoria é LIBERADA pela alfândega (sai da zona primária) — é esse o momento que o regulamento da CBS escolheu para "fechar a conta". A base de cálculo é o valor aduaneiro MAIS os tributos e despesas cobrados até a entrega: se somou imposto de importação, ICMS de referência e frete internacional, tudo entra na base do IBS/CBS. Base inflada = imposto maior — conferir linha a linha do cálculo.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'agro', 'transporte'],
    },
    na_pratica:
      'Conferir o cálculo da base no documento de importação (DI/DU-E): valor aduaneiro + II + demais tributos + despesas até a entrega — contestar soma indevida (ex.: taxa que não integra). Ajustar o sistema contábil: o débito do IBS/CBS reconhece na liberação, não no registro da declaração nem no pagamento do fornecedor. Guardar o documento: é a base do crédito do importador (art. 63). Exemplo: mercadoria liberada em 28/01 — o IBS/CBS entra na apuração daquele período.',
    exemplo_numerico:
      'Importação de R$ 50.000,00 de valor aduaneiro, com II de R$ 5.000,00 e despesas até a entrega de R$ 2.000,00 (2033): base do IBS/CBS = 57.000,00 → imposto = 57.000 × 26,5% = R$ 15.105,00, devido na liberação da mercadoria. Se a base fosse só o valor aduaneiro, seria R$ 13.250,00 — os R$ 1.855,00 de diferença mostram por que conferir o que entra na base.',
    pontos_atencao:
      'O MOMENTO exato (liberação X registro da declaração X pagamento) e a composição final da base dependem da leitura do regulamento da CBS (Decreto 12.955/2026) e de atos da RFB — conferir o capítulo da importação antes de parecer; o briefing cita arts. 33-35 do Decreto como detalhamento — verificar a numeração no texto vigente. Base de cálculo: o que exatamente integra ("despesas até a entrega") pode ser regulamentado em mais detalhe — validar caso a caso. Em 2026 (fase de teste) a mecânica convive com PIS/Cofins ainda ativos.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art82-aliquota-importacao-origem',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 82',
    livro: 'LC 214/2025',
    bloco: 'Importação',
    tema: 'Alíquota na importação: aplica-se a alíquota do DESTINO — e importador eventual/PF sem inscrição tem tributação ÚNICA na origem (Decreto 12.955)',
    titulo: 'Importação paga a alíquota do destino; importador eventual paga uma vez só',
    explicacao_simples:
      'Quando a empresa com inscrição importa, aplica-se a mesma alíquota que valeria numa compra interna no estado de destino — sem "desconto" por importar. Já o importador EVENTUAL (quem não tem inscrição no IBS/CBS, tipicamente a pessoa física que compra de fora): o regulamento desenhou tributação ÚNICA na origem — o imposto é cobrado uma única vez, direto na entrada, sem apuração posterior, porque essa pessoa não vai apurar nada depois.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Empresa importadora: comparar o custo da importação com a compra nacional usando a MESMA alíquota de referência do destino (a importação não esconde imposto). PF/comprador eventual: o imposto único na entrada já é o custo final — não há débito nem crédito depois. Distribuidor que compra de importador eventual precisa da nota correta: sem destaque, perde o crédito (regra geral). Exemplo: alíquota cheia de 26,5% vale na importação igual vale na compra interna em 2033.',
    exemplo_numerico:
      'Comércio PJ (Lucro Presumido) importa produto de R$ 200.000,00 em 2033 para revender em SP: alíquota efetiva de referência do destino = 26,5% → IBS/CBS na entrada = R$ 53.000,00 (creditável, art. 63). PF sem inscrição compra equipamento de R$ 5.000,00 de fora: tributação única na origem = 5.000 × 26,5% = R$ 1.325,00 na entrada — paga e pronto, sem apuração (e sem crédito, pois é consumo pessoal).',
    pontos_atencao:
      'A alíquota na importação em 2027-2032 segue a alíquota de TESTE do ano (não é 26,5% cheio) — recalcular por ano. A mecânica da "tributação única na origem" do importador eventual (quem retém, como integra com a cobrança na plataforma/site internacional) depende de regulamentação — Decreto 12.955/2026 detalhou parte; conferir. Remessas internacionais têm régua própria em discussão (conversão de tributação de remessas em ~20% citada no processo legislativo) — NÃO fechar custo final de e-commerce internacional sem conferir a regra vigente.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-arts83-85-sujeicao-passiva-importacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 83 a 85',
    livro: 'LC 214/2025',
    bloco: 'Importação',
    tema: 'Sujeição passiva na importação: importador é contribuinte; adquirente de mercadoria entrepostada, transportador e depositário/novo beneficiário respondem como responsáveis',
    titulo: 'Importação: quem responde além do importador',
    explicacao_simples:
      'Na importação não é só o dono da carga que responde: a lei aponta responsáveis extras. O adquirente de mercadoria que estava ENTREPOSTADA (guardada em regime especial no porto/aeroporto) responde pelo imposto da sua aquisição. O TRANSPORTADOR e o DEPOSITÁRIO (quem carrega ou guarda a mercadoria) e o novo beneficiário respondem nos casos previstos — se a mercadoria some ou é desviada sob guarda deles, a conta pode chegar neles.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'pf', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'transporte', 'agro'],
    },
    na_pratica:
      'Operador logístico, recinto alfandegado e transportador: registrar com documento a entrada/saída e o destino de cada carga — o controle de posse é a defesa contra responsabilidade solidária. Comprador de mercadoria entrepostada: conferir se o imposto da importação foi recolhido antes da saída do regime. Exemplo: transportador que entrega carga a destinatário errado documentado por ele responde pela diferença de imposto se a mercadoria desgarra da cadeia.',
    exemplo_numerico:
      'Empresa compra mercadoria entrepostada de R$ 80.000,00 em 2033: ao retirar do regime, responde pelo IBS/CBS da importação = 80.000 × 26,5% = R$ 21.200,00 (credita como insumo). Depositário guarda carga de R$ 500.000,00 e ela é liberada sem o recolhimento: a responsabilidade alcança o depositário/novo beneficiário nos termos do regulamento — o controle documental da guarda é o que separa quem responde de quem só armazenou.',
    pontos_atencao:
      'As hipóteses exatas de responsabilidade do transportador/depositário/novo beneficiário dependem do regulamento (Decreto 12.955/2026 e atos da RFB) — conferir antes de atribuir responsabilidade em parecer. Mercadoria descaracterizada/desgarrada da cadeia na importação: responsabilidade pode ser exigida com base na lógica do art. 22 (substituto/responsáveis) — validar o enquadramento. Entreposto e regimes aduaneiros especiais: cada regime pode ter regra própria de fruição do crédito — conferir caso a caso.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art94-bagagem-remessas-internacionais',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 94',
    livro: 'LC 214/2025',
    bloco: 'Importação',
    tema: 'Bagagem de viajante e remessas internacionais: isenção de IBS/CBS na importação — bagagem; remessa PF para PF isenta de II e SEM intermediação de plataforma',
    titulo: 'Bagagem e encomenda de PF: quando a importação é isenta',
    explicacao_simples:
      'Dois regimes de isenção protegem a pessoa comum: (1) BAGAGEM de viajante e tripulante (acompanhada ou despachada) é isenta de IBS/CBS — dentro dos limites da bagagem, não paga imposto novo; (2) REMESSA INTERNACIONAL (encomenda postal) é isenta só se cumprir as três condições juntas: ser isenta de Imposto de Importação, ir de pessoa física para pessoa física e NÃO passar por plataforma digital. Faltou uma condição, paga IBS/CBS na entrada.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pf', 'pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'servicos'],
    },
    na_pratica:
      'Orientar PF cliente: presente/compra de PF para PF fora de plataforma pode ser isento — mas compra em site internacional (plataforma) NÃO entra na isenção, responde pelo imposto na entrada (tributação única na origem). PF que viaja: conferir cota de bagagem — acima do limite, o excedente paga. PJ NÃO usa bagagem nem remessa PF-PF: importação de empresa sempre com recolhimento e crédito (art. 63). Exemplo: cota excedida de R$ 1.000,00 paga 26,5% no excedente em 2033.',
    exemplo_numerico:
      '(a) Viajante traz bagagem dentro da cota: isenta de IBS/CBS. Excedente de R$ 1.000,00: imposto = 1.000 × 26,5% = R$ 265,00 no excedente. (b) PF envia encomenda de R$ 300,00 para PF, isenta de II, fora de plataforma: IBS/CBS = zero (isenta). (c) Mesma encomenda comprada via marketplace internacional: cai a condição "sem plataforma" → tributação única na origem = 300 × 26,5% = R$ 79,50 na entrada.',
    pontos_atencao:
      'PENDÊNCIA CENTRAL: a tributação das remessas internacionais está em conversão legislativa com alíquota em torno de 20% citada no processo (para remessas com intermediação de plataforma) — a régua final pode ser diferente do exemplo; conferir a norma convertida antes de orientar. Limites de minimis (valor abaixo do qual não se cobra) e a mecânica de cobrança (retenção na plataforma/placa postal) dependem de regulamentação. O material da RFB cita art. 171 para estas isenções — possível renumeração na consolidação da LC 227/2026: conferir o texto vigente (o art. 94 é a numeração original).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-importacao-encomenda-dropshipping',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 65 a 94 (remissão) e art. 22',
    livro: 'LC 214/2025',
    bloco: 'Importação',
    tema: 'Importação por encomenda, dropshipping e desembaraço: quem é o importador de verdade na operação encomendada/intermediada — e o crédito de cada elo',
    titulo: 'Importei por encomenda / vendo por dropshipping: quem paga o imposto?',
    explicacao_simples:
      'Duas operações confundem o mercado. IMPORTAÇÃO POR ENCOMENDA: a empresa (ou PF) contrata outra PJ para importar em seu nome — o importador formal é a PJ contratada, é ela que responde na liberação e que credita; o encomendante recebe o bem pela cadeia interna com nota normal. DROPSHIPPING: o vendedor brasileiro vende produto que vem direto do exterior ao consumidor — aqui a operação tem importação embutida: ou o vendedor se estrutura como importador (e credita/repassa), ou a carga chega ao consumidor como importação dele, com o imposto cobrado na entrada. A nota e o desenho do contrato definem quem é o importador de verdade.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'servicos', 'industria'],
    },
    na_pratica:
      'Empresa que importa por encomenda: formalizar no contrato quem é o importador e quem é o encomendante, com nota da etapa interna — sem isso o crédito fica órfão. Loja dropshipping: escolher o desenho ANTES de vender (importação própria pela PJ X entrega direta ao consumidor) e precificar o imposto da entrada; conferir se a plataforma/marketplace entra como responsável (art. 22). Conferir o desembaraço: mercadoria que entra sem registro correto desgarra da cadeia e gera responsabilidade.',
    exemplo_numerico:
      '(a) Encomenda: PJ A importa insumo de R$ 100.000,00 em 2033 para a PJ B (industrialização por encomenda): A paga IBS/CBS na entrada = 100.000 × 26,5% = R$ 26.500,00 e credita; transfere a B por nota interna de R$ 130.000,00 com destaque de 34.450,00 — B credita a etapa interna. (b) Dropshipping: loja vende R$ 1.000,00 com produto vindo de fora direto ao cliente: se a loja é a importadora, embute a entrada (26,5% sobre o custo) e emite nota própria; se o cliente é o importador, os R$ 265,00 cobram-se na entrada da remessa dele — o preço final ao consumidor muda de caminho, não de tamanho.',
    pontos_atencao:
      'O tratamento específico do DROPSHIPPING (se o vendedor é sempre o importador, ou se pode ser o consumidor) e o papel da PLATAFORMA digital responsável dependem de regulamentação — art. 22 (substituto/responsáveis) e atos do Comitê Gestor ainda vão definir; NÃO dar parecer definitivo sobre dropshipping sem conferir o texto vigente. Importação por encomenda: rateio do crédito entre contratada e encomendante segue as regras gerais de crédito (arts. 47-56) — validar com o contrato. Desembaraço: momento e documento dependem de ato da RFB.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art448-zfm-alc-regimes-especiais',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 448 a 452',
    livro: 'LC 214/2025',
    bloco: 'Importação',
    tema: 'Zona Franca de Manaus e Áreas de Livre Comércio: regimes diferenciais preservados — crédito presumido de IBS para o adquirente de bem manufaturado na ZFM/ALC, com percentuais crescentes',
    titulo: 'ZFM e ALC: o incentivo vira crédito presumido do comprador',
    explicacao_simples:
      'O desenho de incentivo da Zona Franca de Manaus e das Áreas de Livre Comércio mudou de formato: em vez de isenção na fábrica, o adquirente de bem MATERIAL manufaturado na ZFM/ALC ganha um CRÉDITO PRESUMIDO de IBS — um percentual da operação devolvido como crédito a quem compra, com percentuais que crescem ao longo da transição. A importação com desembaraço na ZFM segue os regimes aduaneiros especiais que já existem, agora com o IBS/CBS por cima nas regras gerais da importação.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria'],
    },
    na_pratica:
      'Indústria/manipulador na ZFM: mapear quais produtos entram no crédito presumido e a fruição pelo adquirente — precificar considerando o incentivo na ponta do cliente. Comprador nacional (distribuidor/indústria fora da ZFM): conferir se o fornecedor ZFM entrega o documento que habilita o crédito presumido — sem o documento certo, o incentivo não chega. Importação via ZFM: somar as regras aduaneiras + IBS/CBS da importação (arts. 65-94). Exemplo: compra de bem manufaturado da ZFM credita presumido sobre a operação, além do crédito normal da nota.',
    exemplo_numerico:
      'Distribuidor compra bem manufaturado na ZFM de R$ 400.000,00 em 2033: crédito normal da nota = 400.000 × 26,5% = R$ 106.000,00 (se com destaque cheio) + crédito presumido de IBS do art. 448 conforme percentual vigente do ano (percentual da tabela legal — ilustrativo aqui: se 5% da operação, soma R$ 20.000,00 de crédito presumido). O incentivo mora no CRÉDITO do adquirente, não na alíquota da nota.',
    pontos_atencao:
      'Os PERCENTUAIS do crédito presumido da ZFM/ALC por ano e a lista de bens alcançados dependem da redação consolidada dos arts. 448-452 e de atos do Comitê Gestor — o valor do exemplo é ilustrativo; conferir a tabela vigente antes de simular. Alcance: bem MATERIAL manufaturado na ZFM/ALC — serviço e mercadoria importada direto não entram no mesmo desenho. ALC: listas de produtos por área podem divergir da ZFM. Convivência com os incentivos atuais (isenção de IPI, reduções) na transição: acompanhar a regulamentação ano a ano.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-importacao-checklist-bloco-a',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 65 a 94 e 448 a 452',
    livro: 'LC 214/2025',
    bloco: 'Importação',
    tema: 'Checklist do bloco Importação: enquadramento do importador, fato gerador na liberação, base, alíquota do destino, isenções (bagagem/remessas), responsáveis, encomenda/dropshipping e ZFM/ALC',
    titulo: 'Checklist: meu cliente importa? Confira estes 7 pontos antes de precificar',
    explicacao_simples:
      'Fechando o bloco com a leitura prática: para cada cliente que toca o exterior — (1) QUEM importa (PJ com inscrição, PF eventual, encomendante?); (2) QUANDO o imposto fica devido (liberação da mercadoria); (3) BASE certa (valor aduaneiro + tributos + despesas até a entrega); (4) ALÍQUOTA do destino, igual à interna (alíquota de teste em 2027-2032); (5) ISENÇÃO aplicável (bagagem ou remessa PF→PF sem plataforma) ou não; (6) RESPONSÁVEIS extras (entrepostada, transportador, depositário, plataforma); (7) INCENTIVO (ZFM/ALC = crédito presumido do adquirente). Importação paga na porta e credita depois — quem não confere a base paga imposto duas vezes.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'transporte'],
    },
    na_pratica:
      'Rodar por cliente: 1) há importação direta, por encomenda ou dropshipping na operação? 2) o landed cost inclui IBS/CBS da entrada? 3) a base do documento de importação foi conferida (II, despesas)? 4) o crédito da entrada foi escriturado (art. 63)? 5) PF da carteira compra de site internacional — orientou sobre a cobrança na entrada? 6) há fornecedor ZFM/ALC com crédito presumido a capturar? 7) operação passa por entreposto/regime aduaneiro — quem responde? Documentar e revisar a cada ato da RFB/Comitê Gestor.',
    exemplo_numerico:
      'Cliente comércio PJ (Lucro Presumido) em 2033: importa insumo R$ 100.000,00 (base com II e despesas = R$ 107.000,00 → IBS/CBS = R$ 28.355,00 na liberação, creditado); revende por R$ 160.000,00 com destaque de R$ 42.400,00; crédito presumido ZFM de R$ 5.350,00 capturado no insumo (ilustrativo). Imposto líquido do ciclo = 42.400 − 28.355 − 5.350 = R$ 8.695,00 — sem o checklist, a empresa pagaria a entrada sem creditar e perderia o presumido.',
    pontos_atencao:
      'Este registro é guia prático, não norma nova: as regras são as dos arts. citados. Pendências de regulamentação: mecânica de cobrança da PF/remessas (conversão ~20% em discussão), tratamento do dropshipping e da plataforma responsável, leiaute do documento de importação, percentuais do crédito presumido ZFM/ALC e composição final da base. Fichas dos arts. 63 (crédito) e 134-135 (obrigações/PF) já existem de lotes anteriores — usar em conjunto, sem duplicar.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art10-antecipacao-interestadual',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 10, §§ 5º a 7º',
    livro: 'LC 214/2025',
    bloco: 'Substituição Tributária e Antecipação',
    tema: 'Antecipação interestadual: nas operações interestaduais com bem material o recolhimento do IBS/CBS pode ser ANTECIPADO na origem para o ente de destino — e a lei pode ampliar as hipóteses',
    titulo: 'Vendeu para outro estado: o imposto pode sair adiantado',
    explicacao_simples:
      'A lei prevê antecipação de recolhimento: em operações interestaduais com BEM MATERIAL, o IBS/CBS pode ser recolhido ANTECIPADAMENTE pelo remetente na origem, destinado ao estado de destino — o imposto da operação sai na nota de remessa, antes mesmo da venda final dentro do estado. O art. 10 ainda permite que a regulamentação amplie as hipóteses de antecipação. Para o remetente é questão de CAIXA: o imposto sai adiantado, mas o crédito da operação segue as regras gerais.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'agro'],
    },
    na_pratica:
      'Empresa que vende para outros estados: provisionar o caixa da antecipação (imposto sai no envio, não no fechamento do mês) e conferir o rateio do IBS ao estado de destino na escrituração. Revisar precificação de venda interestadual: antecipação trava capital de giro — comparar com venda interna. Em 2026-2028 a antecipação convive com o ICMS-ST atual: apurar as duas réguas em paralelo. Exemplo: remessa interestadual de R$ 100.000,00 em 2033 antecipa o IBS/CBS da operação na origem.',
    exemplo_numerico:
      'Indústria remete mercadoria de R$ 100.000,00 a distribuidor de outro estado em 2033, com antecipação aplicável: IBS/CBS antecipado na origem = 100.000 × 26,5% = R$ 26.500,00, recolhido para o ente de destino no ato da remessa. O remetente credita normalmente suas entradas (ex.: R$ 15.900,00) e liquida a diferença na apuração; o adquirente credita o destaque da nota (R$ 26.500,00) na compra — a antecipação muda o QUANDO do caixa, não o QUANTO do imposto.',
    pontos_atencao:
      'As HIPÓTESES e a FORMA da antecipação (quais operações, qual momento, compensação com saldos) dependem de regulamentação do Comitê Gestor (IBS) e do regulamento da CBS — o art. 10, § 5º, é a regra-mãe; conferir a redação consolidada e os atos antes de afirmar que a operação do cliente antecipa. Com a LC 227/2026, verificar se a redação do § 5º foi alterada. Antecipação NÃO é substituição tributária: não há substituído nem cobrança da cadeia posterior — é o recolhimento adiantado da própria operação. Não confundir com o regime do combustível (monofasia, Lote 7).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art22-substituto-plataformas',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 22',
    livro: 'LC 214/2025',
    bloco: 'Substituição Tributária e Antecipação',
    tema: 'Substituto tributário na LC 214: plataformas digitais/marketplaces e outros ELEITOS respondem pela INTEGRALIDADE das obrigações — o imposto de toda a cadeia posterior é cobrado de um só responsável',
    titulo: 'Substituto: um responsável paga o imposto de toda a cadeia',
    explicacao_simples:
      'Substituto tributário é quem responde pelo imposto NO LUGAR dos outros elos da cadeia: a lei aponta uma pessoa (tipicamente a plataforma digital/marketplace ou ator economicamente dominante) e ela responde pela INTEGRALIDADE das obrigações — cobra e recolhe o IBS/CBS das operações dos vendedores que usa, num recolhimento só. O substituído (lojista pequeno na plataforma) sai da conta: não apura, não recolhe — o imposto da venda dele já foi resolvido pelo substituto.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'servicos'],
    },
    na_pratica:
      'Lojista que vende em marketplace: mapear se a plataforma é o responsável pelas obrigações da venda (quem destaca, quem recolhe) — ajustar a nota e a conciliação (o líquido vem sem imposto ou com destaque do substituto). Plataforma/marketplace: estruturar o recolhimento centralizado e a segregação por vendedor. Empresa que atua como agente dominante da cadeia: risco de ser eleita responsável — monitorar os atos do Comitê Gestor. Exemplo: venda de R$ 1.000,00 via marketplace em 2033: o imposto da cadeia é resolvido pela plataforma.',
    exemplo_numerico:
      'Lojista do Simples vende R$ 1.000,00 via marketplace em 2033, com a plataforma eleita responsável pela integralidade: a plataforma recolhe o IBS/CBS da operação = 1.000 × 26,5% = R$ 265,00 (do valor devido pela operação, conforme a mecânica de transição do Simples). O lojista NÃO apura IBS/CBS dessa venda além da fatia do DAS prevista na transição — o recolhimento "de cadeia" mora na plataforma, não nele.',
    pontos_atencao:
      'A LISTA de quem é eleito substituto/responsável pela integralidade (plataformas, outros atores) e o alcance por setor dependem de atos do Comitê Gestor — o art. 22 é a porta; conferir os atos vigentes antes de afirmar que a plataforma do cliente já é responsável. Regime do Simples: a responsabilidade da plataforma convive com a fatia do DAS da transição (Lote 4) — conciliar. Diferença para o monofásico (combustíveis, Lote 7): lá o imposto único é por QUANTIDADE na lei; aqui a responsabilidade integral é por VALOR e por eleição regulamentar.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art10-22-st-cadeia-posterior',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 10 e 22 (e atos do Comitê Gestor)',
    livro: 'LC 214/2025',
    bloco: 'Substituição Tributária e Antecipação',
    tema: 'Caso típico do substituto: fabricante/distribuidor que recolhe ANTECIPADAMENTE o imposto de toda a cadeia posterior até o consumidor final — substituído sai da apuração',
    titulo: 'O fabricante recolhe e a cadeia inteira fica quita: como funciona o caso típico',
    explicacao_simples:
      'No desenho clássico de substituição: o FABRICANTE (ou distribuidor) vende para o varejo e, além do imposto da própria operação, recolhe ANTECIPADAMENTE o imposto das vendas seguintes — do varejista até o consumidor final. Para isso a regulamentação define uma MARGEM (o valor estimado de revenda) sobre a qual o imposto da cadeia é calculado. O varejista (substituído) não apura nem recolhe: comprou com o imposto da cadeia já pago. Hoje isso existe no ICMS-ST; no IBS/CBS a hipótese depende de eleição pelo Comitê Gestor.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria'],
    },
    na_pratica:
      'Fabricante/distribuidor candidato a substituto: apurar se o produto da carteira entra na lista setorial do Comitê Gestor; estruturar cálculo da margem por produto e o recolhimento da cadeia na nota de saída. Varejista substituído: conferir na compra se o imposto da cadeia veio pago (nota do substituto) — não apurar IBS/CBS sobre revenda da mercadoria substituída. Monitorar a lista setorial: produto entra ou sai da ST muda precificação de um dia para o outro. Exemplo: fabricante que embute o imposto até o consumidor no preço de tabela.',
    exemplo_numerico:
      'Fabricante vende ao varejo por R$ 100.000,00 (2033), produto em lista de ST com margem regulamentar de 30%: preço de revenda estimado = 130.000 → IBS/CBS da cadeia posterior = 130.000 × 26,5% = R$ 34.450,00, recolhidos antecipadamente pelo fabricante (além do imposto da própria operação: 100.000 × 26,5% = R$ 26.500,00). O varejista revende por R$ 130.000,00 SEM novo IBS/CBS — o imposto da cadeia já foi resolvido na fábrica. Valores ilustrativos: margem e lista dependem de regulamentação.',
    pontos_atencao:
      'PENDÊNCIA CENTRAL: a lista setorial de produtos sujeitos a ST no IBS/CBS NÃO está definida integralmente pelo Comitê Gestor — sem lista publicada, não existe ST "de fato" para o produto do cliente; os PERCENTUAIS de margem (MVA do ICMS como analogia) também dependem de ato. A LC 214 não criou regime geral de ST — o desenho depende de eleição regulamentar (art. 22) e de hipóteses de antecipação (art. 10). Na transição 2026-2032 o ICMS-ST atual CONTINUA em paralelo: apurar as duas réguas. Responsabilidade por mercadoria descaracterizada/desgarrada: ver ficha própria do bloco.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-st-descaracterizada-desgarrada',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 10 e 22 (remissão) — hipótese a regulamentar',
    livro: 'LC 214/2025',
    bloco: 'Substituição Tributária e Antecipação',
    tema: 'Mercadoria descaracterizada ou desgarrada da cadeia: quem adquire/recebe bem sem documento fiscal ou fora da operação documentada responde pelo IBS/CBS — lógica do ICMS (Kandir, art. 6º, § 6º) por remissão, pendente de regulamentação',
    titulo: 'Mercadoria sem nota ou "sumiu da cadeia": alguém responde pelo imposto',
    explicacao_simples:
      'No ICMS de hoje, a mercadoria que se DESCARACTERIZA (perde o caráter de produto da cadeia documentada) ou se DESGARRA (aparece sem documento fiscal, sem origem provada) faz o imposto recair em quem a tem — a lógica é: sem nota, o imposto da operação não foi recolhido, e quem detém o bem responde. No IBS/CBS a lógica é a mesma: mercadoria sem documento hábil desqualifica o crédito (arts. 167-168, Lote 2) e a responsabilidade pode alcançar quem adquire ou recebe o bem — mas a hipótese ESPECÍFICA para o IBS/CBS depende da regulamentação que acompanhar a substituição.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'agro', 'transporte'],
    },
    na_pratica:
      'Regra de ouro para o cliente: NÃO comprar mercadoria sem nota — além de desqualificar o crédito (art. 167), pode fazer a empresa virar responsável pelo imposto da operação que não aconteceu. Logística/transportador: controle documental de posse (o que carrega, para quem) — desgarramento físico é o risco. Inventário: conciliar estoque × notas de origem; divergência = exposição. Exemplo: lote comprado "de caminhão" sem nota vira responsabilidade integral do imposto da cadeia nas mãos do comprador.',
    exemplo_numerico:
      'Comerciante adquire lote de mercadoria de R$ 50.000,00 SEM documento fiscal em 2033: crédito ZERO (nota inábil, arts. 167-168) e, se a operação de origem desgarrar da cadeia, a responsabilidade pelo IBS/CBS da operação pode alcançá-lo: 50.000 × 26,5% = R$ 13.250,00 pagos "de novo" por uma compra que já tinha custo cheio — o documento hábil é a única defesa.',
    pontos_atencao:
      'A hipótese específica de responsabilidade por descaracterização/desgarramento no IBS/CBS DEPENDE DE REGULAMENTAÇÃO (atos do Comitê Gestor que estruturarem a substituição; possíveis remissões na LC 227/2026) — esta ficha grava a LÓGICA (por analogia ao art. 6º, § 6º da Lei Kandir) e NÃO afirme responsabilidade automática antes do ato regulamentar. Responsabilidade solidária geral: ficha do art. 133 (Lote 5). Crédito desqualificado por documento inábil: fichas dos arts. 167-168 (Lote 2). Desgarramento na importação: ver ficha de sujeição passiva do bloco A.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-st-versus-monofasia',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 22 e 172 a 180',
    livro: 'LC 214/2025',
    bloco: 'Substituição Tributária e Antecipação',
    tema: 'Substituição tributária X regime monofásico: os dois concentram o recolhimento, mas a base e quem credita mudam — ST por valor com margem regulamentar; monofásico ad rem por quantidade na lei',
    titulo: 'ST e monofásico não são a mesma coisa: base diferente, crédito diferente',
    explicacao_simples:
      'Os dois desenhos concentrarão o recolhimento num ponto só da cadeia, mas funcionam diferente. SUBSTITUIÇÃO: o imposto é cobrado por VALOR — calcula-se a operação do substituto MAIS uma margem estimada de revenda; se a revenda real for maior que a estimada, o imposto "faltou" e a diferença é ganho não tributado na cadeia (ou cobrado a mais). MONOFÁSICO (combustíveis): o imposto é por QUANTIDADE — reais por litro definidos em lei, igual para todos; não depende de preço nem de margem. E o crédito: na ST a cadeia posterior não apura; na monofasia ad rem a revenda nem tem IBS/CBS destacado.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'transporte'],
    },
    na_pratica:
      'Cliente em setor com possibilidade dos dois desenhos (ex.: distribuidor de bebida/combustível): identificar qual régua vale para cada produto — ad rem (tabela legal) ou ST (margem regulamentar) — e não misturar as contas. Precificação: na ST, margem real acima da estimada aumenta lucro líquido (imposto já recolhido); na ad rem, o imposto é fixo por unidade. Revisar contratos de revenda conforme o desenho. Exemplo comparativo: mesmo produto nas duas réguas dá imposto diferente.',
    exemplo_numerico:
      'Produto com operação de R$ 1.000.000,00/ano na cadeia em 2033: (a) ST com margem de 30%: imposto da cadeia = base estimada × 26,5% calculado na mão do substituto — se a revenda real for 20% acima da margem, o excedente não sofre novo imposto (ganho do varejo). (b) Monofásico ad rem (analogia combustível): imposto = quantidade × R$ por unidade — se o preço subir, o imposto NÃO sobe junto (sobe só na revisão da tabela). Contas diferentes: uma segue valor, a outra segue quantidade.',
    pontos_atencao:
      'NÃO chamar o regime dos combustíveis de "substituição tributária": é monofasia ad rem (Lote 7, arts. 172-180) — a base é quantidade e não existe margem estimada. A ST do IBS/CBS depende de lista e margem publicadas pelo Comitê Gestor (pendência do bloco). Na dúvida de enquadramento do produto do cliente: procurar o produto na lista setorial (ST) e na lista ad rem (monofásico) antes de simular — produto pode trocar de régua por ato regulamentar.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-st-credito-adquirente-substituto',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 22 e 47 a 56',
    livro: 'LC 214/2025',
    bloco: 'Substituição Tributária e Antecipação',
    tema: 'Crédito do adquirente na compra de substituto/substituído: nota do substituto destaca a integralidade; crédito presumido quando previsto — adquirente credita pelas regras gerais',
    titulo: 'Comprei de substituto: tenho crédito? Sim — pela nota e conforme a regra',
    explicacao_simples:
      'Quando o adquirente compra de quem está no regime de substituição, a conta do crédito segue a NOTA: o substituto destaca na nota o imposto da operação (e da cadeia, quando cobrar) e o adquirente credita conforme as regras gerais dos arts. 47-56 — inclusive crédito PRESUMIDO quando a regulamentação prever para compras de substituído. O substituído (quem comprou do substituto) não apura nem recolhe a revenda substituída — mas o crédito da COMPRA dele depende do destaque correto na nota que recebeu.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'agro', 'transporte'],
    },
    na_pratica:
      'Adquirente (indústria/distribuidor): conferir na nota do fornecedor substituto o destaque correto da operação — sem destaque hábil, o crédito cai (regra do documento). Parametrizar o sistema: compra de substituto = crédito conforme nota, sem apuração de revenda sobre o bem substituído. Fornecedor do Simples que é substituído: crédito do adquirente segue a percentagem do ano (tabela CGSN 196 — Lote 4). Exemplo: distribuidor compra R$ 100.000,00 de substituto com destaque de R$ 26.500,00 — credita pela nota.',
    exemplo_numerico:
      'Distribuidor compra de fabricante substituto R$ 100.000,00 em 2033 com destaque de IBS/CBS de R$ 26.500,00: crédito integral = R$ 26.500,00 (insumo do negócio). Na revenda por R$ 130.000,00 (dentro da cadeia substituída): sem novo IBS/CBS a apurar. Se a regulamentação prever crédito presumido adicional na compra de substituído, soma-se ao crédito da nota — percentual depende de ato (ilustrativo: presumido de 5% = R$ 5.000,00 a mais).',
    pontos_atencao:
      'O leiaute do documento fiscal do SUBSTITUTO (como separar o imposto da operação do imposto da cadeia na nota) e a mecânica do crédito presumido do adquirente dependem de regulamentação — conferir o leiaute publicado antes de parametrizar o ERP; sem separação clara, o crédito corre risco de glosa. Crédito do adquirente de fornecedor do SIMPLES segue regra própria (percentuais por ano, CGSN 196/Lote 4) — não aplicar a regra geral do substituto ao Simples. Antecipação (art. 10) não muda o crédito: muda só o momento do recolhimento.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art10-22-checklist-st-antecipacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 10 e 22 (e atos do Comitê Gestor)',
    livro: 'LC 214/2025',
    bloco: 'Substituição Tributária e Antecipação',
    tema: 'Checklist do bloco ST e Antecipação: sou substituto, substituído ou adquirente? Há antecipação interestadual? O produto está na lista? A nota habilita o crédito?',
    titulo: 'Checklist: quem recolhe a cadeia — e o que isso muda para o meu cliente',
    explicacao_simples:
      'Fechando o bloco com a leitura prática: para cada cliente — (1) o produto entra em regime com recolhimento concentrado (monofásico ad rem ou ST eleita pelo Comitê Gestor)? (2) sou o SUBSTITUTO (recolho a cadeia: fabricante/distribuidor/plataforma)? (3) sou SUBSTITUÍDO (compro com imposto da cadeia pago: não apuro a revenda)? (4) há ANTECIPAÇÃO interestadual na minha operação (caixa sai na remessa)? (5) a NOTA que recebo/emitio habilita o crédito (destaque da integralidade)? 6) mercadoria desgarrada/sem nota na operação — risco de responsabilidade. A resposta muda caixa, preço e crédito.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'transporte'],
    },
    na_pratica:
      'Rodar por cliente todo trimestre: 1) produto está em lista setorial de ST publicada pelo Comitê Gestor? 2) a operação interestadual sofre antecipação (provisionar caixa na remessa)? 3) nota do substituto com destaque correto → crédito registrado? 4) revenda de mercadoria substituída fora da apuração? 5) plataforma/marketplace é o responsável pela integralidade da venda (art. 22)? 6) há mercadoria sem documento hábil circulando — tratar ANTES de virar responsabilidade. Documentar e revisar a cada ato do Comitê Gestor.',
    exemplo_numerico:
      'Grupo com 3 clientes em 2033: fabricante eleito substituto em produto listado (recolhe a própria operação + cadeia estimada: R$ 26.500,00 + R$ 34.450,00 na venda de R$ 100.000,00 com margem de 30%); varejista substituído (compra com imposto da cadeia pago — apura zero na revenda, credita R$ 26.500,00 da nota); atacadista com venda interestadual de R$ 200.000,00 (antecipa 200.000 × 26,5% = R$ 53.000,00 na remessa para o destino). Três papéis, três contas de caixa — é esse mapa que fecha o bloco.',
    pontos_atencao:
      'Este registro é guia prático, não norma nova: as regras são as dos arts. citados e dos atos do Comitê Gestor. Pendências que travam o bloco: lista setorial de produtos sujeitos a ST não definida integralmente, percentuais de margem não publicados, leiaute da nota do substituto e mecânica do crédito presumido do adquirente por regulamentar — NÃO parametrizar ERP com valores definitivos até sair o ato. Na transição 2026-2032, o ICMS-ST atual continua em paralelo: apurar as duas réguas e não somar. Monofásico (combustíveis) é régua própria — ver Lote 7.',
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

    for (const a of ARTIGOS_LOTE8_IMPORTACAO_ST) {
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
      for (const a of ARTIGOS_LOTE8_IMPORTACAO_ST) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
