/**
 * Consulta Artigo a Artigo (Fase 1) — 0094: coleção matriz_artigos + seed da LC 214/2025.
 *
 * Material PRÓPRIO da casa (não copiado de nenhuma matriz externa): um registro por
 * artigo-chave, com os 5 campos do pedido do usuário — explicacao_simples, vigencia_anos,
 * selos (json com chaves fixas: perfil/regimes/setores — prontos para o cruzamento da
 * Fase 2 com regime/segmento da aba 01 do relatório consolidado), na_pratica +
 * exemplo_numerico e pontos_atencao.
 *
 * Campos:
 *  - chave: texto único (índice) — chave de idempotência do seed;
 *  - lei: select (LC 214/2025, LC 227/2026, Decreto 12.955/2026, Decreto 13.194/2026,
 *    Resolução CGIBS 23/2026, CGSN 196);
 *  - norma_relacionada: chave_norma em radar_normas_fichas (só quando a ficha existe —
 *    verificado no banco: cbs-decreto-n-12-955-2026-..., cbs-decreto-n-13-194-2026-...,
 *    ibs-resolucao-cgibs-n-23-2026-...).
 *
 * Acesso (mesmo padrão dos casos_reforma): leitura para qualquer usuário logado;
 * escrita master/analista + e-mail do Marco.
 *
 * Seed idempotente: app.findFirstRecordByFilter + rec.set + app.save — pula a chave que
 * já existe; nunca usa db.collection().getFirstListItem() (API do client SDK).
 */

const REGRA_LEITURA = "@request.auth.id != ''"
const REGRA_ESCRITA =
  "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const ARTIGOS_LC214 = [
  {
    chave: 'lc214-art3-fato-gerador',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 3º a 8',
    livro: 'LC 214/2025',
    bloco: 'Incidência',
    tema: 'Fato gerador do IBS e da CBS',
    titulo: 'Quando o imposto é devido',
    explicacao_simples:
      'O IBS/CBS nasce quando a empresa entrega um bem, presta um serviço ou cede um direito para alguém — de graça ou não, dentro ou fora do site/loja. Não importa mais o nome do imposto antigo: a regra é uma só para o consumo.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Mapear com o cliente todas as saídas que hoje geram nota fiscal (venda, brinde, amostra, retirada para uso próprio, comodato de bem) e conferir se o sistema fiscal as trata como fato gerador — inclusive operações sem dinheiro entrando no caixa.',
    exemplo_numerico:
      'Venda de R$ 10.000,00 (alíquota total de teste 26,5%): a entrega da mercadoria gera R$ 2.650,00 de IBS/CBS destacados na nota — mesmo que o cliente pague em 3x. Um brinde de R$ 500,00 também é fato gerador: R$ 132,50 de imposto, com crédito do custo correspondente.',
    pontos_atencao:
      'Operações sem contraprestação (brindes, amostras, retiradas) continuam sendo fato gerador — a "sensação" de que não há venda não impede o imposto. Regulamentação de casos especiais (uso próprio, comodato) ainda pode ser detalhada; revisar antes de fechar parametrização.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art4-nao-incidencia',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 4º',
    livro: 'LC 214/2025',
    bloco: 'Incidência',
    tema: 'Não incidência: exportação e bens fora do consumo',
    titulo: 'Quando NÃO há imposto',
    explicacao_simples:
      'A lista de não incidência diz onde o IBS/CBS não chega: venda para o exterior (exportação), operações com bens imóveis e certas operações financeiras. Fora dessas situações, praticamente tudo que envolve consumo pode ser tributado.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Confirmar, cliente por cliente, quais receitas caem fora do IBS/CBS (exportação, venda de imóvel, juros/financeiro) e segregá-las na contabilidade — isso evita pagar imposto sobre receita que não é consumo.',
    exemplo_numerico:
      'Empresa com receita de R$ 1.000.000,00, sendo R$ 300.000,00 de exportação e R$ 100.000,00 de venda de imóvel próprio: a base potencial do IBS/CBS é R$ 600.000,00 — os outros R$ 400.000,00 ficam de fora e não geram imposto (nem crédito).',
    pontos_atencao:
      'Receita fora do campo gera imposto sem crédito do lado de lá — se a segregação for errada, o preço fica distorcido. A definição final de "financeiro" e de operações com imóveis depende da regulamentação e de jurisprudência que ainda está se formando.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art47-base-calculo',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 43 a 47',
    livro: 'LC 214/2025',
    bloco: 'Base de cálculo',
    tema: 'Base de cálculo e descontos',
    titulo: 'Sobre quanto se calcula o imposto',
    explicacao_simples:
      'A base é o valor total pago ou cobrado pela operação, incluindo o próprio IBS/CBS. Desconto comercial que aparece na nota sai da base; desconto concedido por fora, não. Juros e encargos de atraso não entram; frete cobrado pelo mesmo fornecedor entra.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Rever a política de desconto do cliente: desconto "condicional" só reduz a base se constar do documento fiscal na data da operação. Conferir como o ERP soma frete, seguro e juros na composição da nota.',
    exemplo_numerico:
      'Venda de R$ 10.000,00 com desconto em nota de R$ 500,00 e frete cobrado de R$ 300,00: base = 9.500 + 300 = R$ 9.800,00. Com alíquota de teste de 26,5%, o IBS/CBS é R$ 2.597,00. Se o desconto fosse "por fora", a base seria R$ 10.300,00 e o imposto, R$ 2.729,50.',
    pontos_atencao:
      'Imposto dentro do imposto (cálculo "por dentro") engorda a base — o preço anunciado ao consumidor precisa refletir isso. Descontos por fora e bonificações mal documentadas são a pegadinha clássica da fase de transição.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art31-split-payment',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 31',
    livro: 'LC 214/2025',
    bloco: 'Split Payment',
    tema: 'Split payment: imposto retido no pagamento',
    titulo: 'O imposto sai no ato do pagamento',
    explicacao_simples:
      'No split payment, quando o cliente paga a nota, o sistema separa automaticamente a parte do IBS/CBS e envia direto ao fisco — o vendedor recebe o líquido. Ele não "apura" aquele imposto depois: já foi recolhido por quem pagou.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Reprojetar o fluxo de caixa: parte do imposto deixa de ficar "parada" no mês e sai no dia do recebimento. Testar conciliação bancária com o líquido recebido x nota emitida e acompanhar o cronograma oficial de quem será obrigado por operador.',
    exemplo_numerico:
      'Nota de R$ 10.000,00 com 26,5% (R$ 2.650,00) e recebimento via split: o cliente paga R$ 10.000,00, mas chega à empresa R$ 7.350,00 — os R$ 2.650,00 já foram para o fisco. Saldo a apurar no mês: zero para essa nota (só conferência).',
    pontos_atencao:
      'Fluxo de caixa muda de perfil: quem trabalha com prazo longo de recebimento sente menos; quem recebia e apurava depois, mais. Exceções, operadores e datas do cronograma ainda dependem de regulamentação — planejar com cenários, não com data fixa.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art48-creditos',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 48 a 58',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Créditos: tudo que entra vira crédito integral',
    titulo: 'O crédito do que você compra',
    explicacao_simples:
      'A não cumulatividade é plena: compras ligadas à atividade (mercadoria, insumo, máquina, aluguel, energia, serviço de TI, até combustível do veículo da empresa) geram crédito integral do IBS/CBS pago na compra. O imposto que sobra é só o do valor agregado.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Inventar TODAS as compras do cliente e classificar: gera crédito integral, parcial (setor beneficiado) ou vedado. Ajustar o plano de contas e a apuração para não deixar crédito na mesa — e guardar os documentos fiscais em dia.',
    exemplo_numerico:
      'Compra de insumos R$ 6.000,00 (crédito de R$ 1.590,00 a 26,5%) e energia R$ 1.000,00 (crédito de R$ 265,00): crédito total R$ 1.855,00. Venda no mês R$ 12.000,00 com débito de R$ 3.180,00: imposto a pagar = 3.180 − 1.855 = R$ 1.325,00 (só o valor agregado).',
    pontos_atencao:
      'Créditos de 2026 (0,9% da CBS) não podem ser creditados antes da época própria — quem acelerar perde. Despesas vedadas (arts. 88-97) e a lista de bens/serviços com crédito negado pela regulamentação precisam ser conferidas uma a uma.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art88-vedacoes-credito',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 88 a 97',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Vedações e exclusões de crédito',
    titulo: 'Compras que NÃO dão crédito',
    explicacao_simples:
      'Nem toda compra gera crédito. Ficam de fora despesas de uso pessoal dos sócios e empregados, certas aquisições para revenda isenta/sem tributo, e bens e serviços de uma lista específica — como veículos de passeio (salvo locação/frota), combustíveis com carga embutida, somas pagas a terceiros classificadas na lei.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Fazer checklist de compras sem crédito com o cliente (carro de diretoria, clube, alimentação não obrigatória, presentes) e excluir da apuração. Documentar o motivo de cada exclusão para defesa em fiscalização.',
    exemplo_numerico:
      'Compra de carro de passeio R$ 120.000,00 (26,5% = R$ 31.800,00) e de equipamento de produção R$ 50.000,00 (crédito R$ 13.250,00): só o equipamento gera crédito — o carro não, mesmo sendo usado no negócio.',
    pontos_atencao:
      'A lista de vedação muda por decreto/regulamentação — revisar a cada edição. Compra "sem crédito" não é prejuízo sócio-econômico: é regra — o erro é creditar indevidamente e ser autuado. Pessoas físicas (PF) não geram crédito para o fornecedor.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art66-exportacao-bens',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 66 a 68',
    livro: 'LC 214/2025',
    bloco: 'Exportação',
    tema: 'Exportação de bens: imune e com crédito preservado',
    titulo: 'Vender para fora: zero imposto e crédito de volta',
    explicacao_simples:
      'Exportação de bens é imune: não sai IBS/CBS na venda, e os créditos gerados para produzi-la continuam valendo — podem ser compensados ou ressarcidos. A regra vale para venda direta e para intermediada por trading/comissão.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'agro', 'comercio'],
    },
    na_pratica:
      'Segregar receita de exportação na contabilidade e no fiscal, documentar o desembaraço/comprovante e mapear os créditos vinculados à exportação para pedir compensação ou ressarcimento conforme a regra de cada ano.',
    exemplo_numerico:
      'Produção com insumos de R$ 100.000,00 (crédito R$ 26.500,00) vendida por R$ 180.000,00 para o exterior: imposto na venda = R$ 0,00 e crédito de R$ 26.500,00 mantido — pode ser compensado com débitos do mercado interno ou ressarcido conforme cronograma.',
    pontos_atencao:
      'Crédito não aproveitado no mercado interno vira ressarcimento, mas o prazo/meio depende de regulamentação faseada — a ordem de resgate muda com os anos. Documentação de exportação (comprovante de embarque, SISCOMEX) precisa estar impecável.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art300-exportacao-servicos',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 300 a 305',
    livro: 'LC 214/2025',
    bloco: 'Exportação',
    tema: 'Exportação de serviços e intangíveis',
    titulo: 'Serviço para fora também é imune',
    explicacao_simples:
      'Serviço e intangível (software, licença, assinatura, streaming) destinados ao exterior são imunes, com crédito preservado. A condição é o resultado "no exterior": o pagamento recebido por meios que a lei admite e o consumidor final fora do país.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos'],
    },
    na_pratica:
      'Mapear contratos de clientes no exterior, conferir quem é o consumidor final e como o dinheiro entra (bancos autorizados), e registrar o enquadramento na contabilidade antes de emitir a nota sem IBS/CBS.',
    exemplo_numerico:
      'Consultoria cobrada de cliente dos EUA por R$ 50.000,00 recebidos por transferência bancária autorizada: sem IBS/CBS na nota (imune), mantendo créditos dos insumos usados no serviço — se R$ 10.000,00 de custos deram crédito de R$ 2.650,00, esse valor fica.',
    pontos_atencao:
      'Serviço prestado a empresa estrangeira mas consumido no Brasil NÃO é exportação — cuidado com call center e suporte remoto. "Consumidor final no exterior" precisa ser provado (endereço, contrato). Regras de comprovação de recebimento ainda podem ser detalhadas.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art41-simples-credito',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 41 a 45',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Simples Nacional: crédito do adquirente',
    titulo: 'Crédito de compra de fornecedor do Simples',
    explicacao_simples:
      'Quem compra de empresa do Simples também ganha crédito do IBS/CBS — o adquirente credita o imposto de acordo com a tabela de repartição do DAS, reduzido conforme a faixa de faturamento do fornecedor e o ano da transição. É o remédio para o cliente não perder crédito ao trocar de fornecedor.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Na compra de fornecedor do Simples, exigir a nota com o destaque do percentual creditável e registrar o crédito na apuração. Manter tabela anual de percentuais por faixa (regulamentação CGSN) para não creditar errado.',
    exemplo_numerico:
      'Compra de R$ 10.000,00 de fornecedor do Simples na faixa que dá crédito de 18%: crédito do adquirente = 10.000 × 18% = R$ 1.800,00. Compra igual de fornecedor do regime normal com 26,5% destacados: crédito R$ 2.650,00 — a diferença pesa na escolha de fornecedor.',
    pontos_atencao:
      'O percentual muda por faixa de faturamento E por ano da transição — tabela vencida = crédito errado. Fornecedor do Simples que não destacar corretamente na nota impede o crédito. MEI e faixas iniciais têm percentuais mais baixos ou zero.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art44-simples-reducao-credito',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 44',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Simples: redução do crédito a 60% nas aquisições do regime',
    titulo: 'Crédito menor de quem compra do Simples',
    explicacao_simples:
      'Em certas aquisições de contribuintes do Simples, o crédito do adquirente é reduzido a 60% do valor destacado — a lei usa essa trava para equilibrar a carga entre regimes durante a transição. O percentual exato depende do ano e da faixa.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['simples', 'pj'],
      regimes: ['simples', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Para clientes que compram muito de Simples, simular o custo líquido com e sem a redução — às vezes negociar com fornecedor do regime normal sai mais barato mesmo com preço nominal maior.',
    exemplo_numerico:
      'Compra de R$ 10.000,00 do Simples com crédito nominal de R$ 1.800,00 e redução de 60% aplicada no cenário: crédito efetivo = 1.800 × 60% = R$ 1.080,00. Fornecedor do regime normal daria R$ 2.650,00 — diferença de R$ 1.570,00 por nota de R$ 10 mil.',
    pontos_atencao:
      'A combinação faixa + ano + tipo de aquisição define o percentual — sem tabela atualizada, o cálculo erra. A redução vale para cenário específico da lei; não aplicar em toda compra de Simples sem conferir o enquadramento.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art160-imposto-seletivo',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 160 a 171',
    livro: 'LC 214/2025',
    bloco: 'Imposto Seletivo',
    tema: 'Imposto Seletivo (IS): o "imposto do pecado"',
    titulo: 'Produtos específicos pagam imposto extra',
    explicacao_simples:
      'O Imposto Seletivo incide sobre produtos escolhidos pela lei: cigarros, bebidas alcoólicas, bebidas açucaradas, veículos, bens de luxo e extrativismo prejudicial ao ambiente — na primeira venda ou importação. Não é sobre todo consumo: é um "pedágio" sobre itens específicos.',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['industria', 'comercio'],
    },
    na_pratica:
      'Identificar se o cliente produz, importa ou revende itens da lista do IS. Para indústria/importador: apurar e destacar o IS na nota; para revenda: saber que o IS já veio embutido na compra (sem crédito dele para revendedor).',
    exemplo_numerico:
      'Caixa de cigarro produzida por R$ 6,00 e vendida por R$ 10,00: IBS/CBS de 26,5% = R$ 2,65 + IS (alíquota específica do produto, ex.: 30% = R$ 3,00) → preço de tabela sobe para cerca de R$ 15,65 antes de margem. O IS entra no custo do produto, não é crédito.',
    pontos_atencao:
      'A lista do IS pode crescer por lei posterior e as alíquotas específicas são definidas em regulamentação — não fixar percentual em sistema sem fonte. O IS não gera crédito para quem revende. Empresas do Simples também pagam IS quando produzem/importam os itens da lista.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art319-transicao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 319 a 326',
    livro: 'LC 214/2025',
    bloco: 'Transição',
    tema: 'Cronograma de transição 2026-2033',
    titulo: 'A régua dos sete anos',
    explicacao_simples:
      'A troca de PIS/Cofins/IPI/ICMS/ISS pelos novos tributos é faseada: em 2026 é teste (CBS 0,9% e IBS-teste), 2027 estrega a CBS e zera PIS/Cofins, 2029 inicia a redução do ICMS/ISS com IBS real, e 2033 encerra a transição. Cada ano tem alíquota de referência própria.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Montar calendário fiscal do cliente por ano (2026 teste, 2027 CBS, 2029 IBS...) e revisar precificação/contratos a cada virada. Em 2026, apurar e guardar os créditos de teste — eles são compensáveis depois, na época própria.',
    exemplo_numerico:
      'Venda de R$ 100.000,00: em 2026, CBS de 0,9% = R$ 900,00 (crédito do comprador, compensável após 2027). Em 2027, CBS de referência 8,8% = R$ 8.800,00 (referência TCU para 2027: 11,3468% na deliberação de out/2026, a fixar pelo Senado). Em 2033, alíquota plena sem PIS/Cofins/ICMS/ISS.',
    pontos_atencao:
      'Alíquotas de referência podem ser ajustadas por resolução (Senado/CBS; CGIBS/IBS) — atualizar a régua a cada deliberação. Créditos de 2026 têm janela e forma própria de uso. Empresas em Simples seguem regra própria de repartição no DAS (ver CGSN 196).',
    norma_relacionada: '',
  },
]

migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('matriz_artigos')
    } catch (_) {}
    if (!col) {
      col = new Collection({
        name: 'matriz_artigos',
        type: 'base',
        listRule: REGRA_LEITURA,
        viewRule: REGRA_LEITURA,
        createRule: REGRA_ESCRITA,
        updateRule: REGRA_ESCRITA,
        deleteRule: REGRA_ESCRITA,
        fields: [
          { name: 'chave', type: 'text', required: true },
          {
            name: 'lei',
            type: 'select',
            required: true,
            maxSelect: 1,
            values: [
              'LC 214/2025',
              'LC 227/2026',
              'Decreto 12.955/2026',
              'Decreto 13.194/2026',
              'Resolução CGIBS 23/2026',
              'CGSN 196',
            ],
          },
          { name: 'numero_artigo', type: 'text', required: false },
          { name: 'livro', type: 'text', required: false },
          { name: 'bloco', type: 'text', required: false },
          { name: 'tema', type: 'text', required: false },
          { name: 'titulo', type: 'text', required: false },
          { name: 'explicacao_simples', type: 'text', required: false },
          { name: 'vigencia_anos', type: 'json', required: false },
          { name: 'selos', type: 'json', required: false },
          { name: 'na_pratica', type: 'text', required: false },
          { name: 'exemplo_numerico', type: 'text', required: false },
          { name: 'pontos_atencao', type: 'text', required: false },
          { name: 'norma_relacionada', type: 'text', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_matriz_artigos_chave ON matriz_artigos (chave)',
          'CREATE INDEX idx_matriz_artigos_lei ON matriz_artigos (lei)',
          'CREATE INDEX idx_matriz_artigos_bloco ON matriz_artigos (bloco)',
        ],
      })
      app.save(col)
    }

    for (const a of ARTIGOS_LC214) {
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
      for (const a of ARTIGOS_LC214) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
