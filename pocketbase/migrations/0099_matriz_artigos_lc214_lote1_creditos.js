// 0099 — LOTE 1 (créditos, LC 214/2025) — complemento da 0098.
// Arts. 43–88 da LC 214/2025 + correlatos de créditos: apuração, ativo imobilizado,
// perdas, importação, Simples (§ 9º), créditos presumidos (transporte, resíduos),
// estoque 9,25% (art. 381 + Decreto 12.955/2026) e sucessão de créditos.
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é client SDK — NÃO existe aqui).
// Idempotente: pula a chave existente; nunca sobrescreve conteúdo editado pelo usuário.

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]
const ANOS_APOS_IBS = [2029, 2030, 2031, 2032, 2033]
const ANOS_ESTOQUE = [2027, 2028]

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const ARTIGOS_LOTE1_CREDITOS = [
  {
    chave: 'lc214-art43-44-apuracao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 43 a 46',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Apuração mensal: saldo = débitos − créditos, IBS e CBS separados',
    titulo: 'Todo mês, a conta: o que saiu menos o que entrou',
    explicacao_simples:
      'A apuração do IBS e da CBS é mensal e SEPARADA: soma-se o imposto das vendas do mês (débitos), subtraem-se os créditos das compras e encerra-se o saldo. Débito maior = imposto a pagar; crédito maior = saldo a compensar no mês seguinte ou a pedir de volta. Prazo de apuração e vencimento seguem regulamento.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Fechar a apuração mensal com duas colunas distintas (IBS e CBS) desde o primeiro dia: misturar os saldos dos dois tributos é erro de lei — nenhum compensa o outro. Ajustar o ERP para gerar as apurações segregadas e o arquivo para o regime regular.',
    exemplo_numerico:
      'No mês, a empresa destaca R$ 50.000,00 de CBS nas vendas e toma R$ 35.000,00 de CBS nas compras: CBS a recolher = R$ 15.000,00. Em paralelo, IBS com débito de R$ 15.000,00 e crédito de R$ 18.000,00: saldo credor de R$ 3.000,00 de IBS — que NÃO pode abater a CBS a pagar.',
    pontos_atencao:
      'Prazos de conclusão da apuração e vencimento dependem de regulamento (Decreto 12.955/2026 para a CBS; Resolução CGIBS 6/2026 para o IBS) — conferir as datas vigentes a cada ano. Saldo credor de um tributo não paga débito do outro, em nenhuma hipótese.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art55-ativo-imobilizado',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 55 e 56',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Crédito integral e imediato no ativo imobilizado; saída do ativo gera débito',
    titulo: 'A máquina da fábrica dá crédito inteiro, na hora',
    explicacao_simples:
      'A compra de bens para o ativo imobilizado (máquinas, equipamentos, veículos de carga, computadores) gera crédito INTEGRAL e IMEDIATO — nada de estocar crédito e soltar em 48 meses como no PIS/Cofins antigo. Em troca, quando o bem sai do ativo (venda, uso pessoal, desapropriação), a empresa vira contribuinte daquele bem: incide imposto sobre a saída.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio', 'servicos', 'agro', 'transporte'],
    },
    na_pratica:
      'Planejar investimentos considerando o crédito imediato: o CAPEX fica até ~20% mais barato em caixa no ano da compra. Rever o cadastro do ativo — bem que sai do ativo para uso de sócio ou venda dispara débito, e o sistema precisa sinalizar isso no momento da baixa.',
    exemplo_numerico:
      'Indústria compra uma injetora de R$ 400.000,00 com 26,5% de IBS/CBS (R$ 106.000,00): credita o valor INTEIRO no mês da aquisição — o investimento líquido de caixa cai para R$ 294.000,00. Se vender a máquina em 2030 por R$ 250.000,00, incide IBS/CBS sobre a venda.',
    pontos_atencao:
      'O crédito integral vale no regime regular — empresa do Simples no DAS não credita ativo. Bem de uso pessoal (carro de passeio de diretoria) segue vedado pelo art. 57. Detalhes da baixa e do débito na saída do ativo dependem de regulamentação.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art59-perdas-roubo',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 59',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Perda, roubo e deterioração comprovados: o crédito se mantém',
    titulo: 'Mercadoria roubada não perde o crédito — se provar',
    explicacao_simples:
      'Se a mercadoria comprada se perde por causa fora do controle da empresa — roubo, furto com boletim, incêndio, deterioração comprovada —, o crédito tomado na compra NÃO precisa ser estornado. O que derruba o crédito é a perda sem comprovação ou o desaparecimento inexplicado do estoque.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'agro'],
    },
    na_pratica:
      'Montar com o cliente o dossiê de perdas: boletim de ocorrência, laudo técnico, registro contábil e fotografias — tudo na data do evento. Sem essa cadeia de prova, o fisco pode cobrar o estorno do crédito anos depois, com multa.',
    exemplo_numerico:
      'Distribuidora teve caminhão roubado com estoque de R$ 80.000,00 que gerou crédito de R$ 21.200,00. Com BO, laudo e escrituração: mantém os R$ 21.200,00. Se o sumiço fosse apenas "ajuste de inventário" de R$ 30.000,00 sem explicação, estornaria 30.000 × 26,5% = R$ 7.950,00.',
    pontos_atencao:
      'Deterioração por mau armazenamento descuidado pode ser tratada como consumo pessoal/negligência — caso a caso. A forma e o limite de comprovação dependem de regulamentação; art. 47, §§ 6º e 7º detalham as hipóteses. Guardar a documentação por 5 anos.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art63-importacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 63 ss.',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Importação: paga o imposto na entrada e credita normalmente',
    titulo: 'O que chega de fora paga e credita igual ao nacional',
    explicacao_simples:
      'Importação de bens ou serviços paga IBS/CBS na entrada, por pessoa física ou jurídica, mesmo sem inscrição no regime. Quem importa e é contribuinte do regime regular toma crédito do imposto pago na importação, como se a compra fosse nacional.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio', 'servicos'],
    },
    na_pratica:
      'Rever o custo landed dos clientes importadores: IBS/CBS entra no cálculo do custo da importação e volta como crédito — não é custo efetivo se o produto for revendido com imposto. Conferir o destaque do imposto pago no documento de importação para apropriar o crédito.',
    exemplo_numerico:
      'Importação de componente eletrônico por US$ 10.000,00 (R$ 55.000,00): IBS/CBS na entrada de, ilustrativamente, 26,5% = R$ 14.575,00, pagos no desembaraço. No mês seguinte, a montadora vende o produto final com R$ 60.000,00 de imposto: apropriou os R$ 14.575,00 como crédito.',
    pontos_atencao:
      'Importação por PF (compra de site do exterior) paga o imposto mas não gera crédito — PF não é contribuinte. Alíquotas e momento do recolhimento (split na importação) dependem de regulamentação; conferir o decreto da CBS para o procedimento vigente.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art47-par9-simples-fornecedor',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 47, §§ 9º e 10',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Compra de fornecedor do Simples: crédito do comprador por ano',
    titulo: 'Seu cliente comprou de empresa do Simples: tem crédito',
    explicacao_simples:
      'Comprar de empresa do Simples dá crédito ao comprador do regime regular, mas em valor MENOR: o equivalente ao imposto que o fornecedor efetivamente recolheu no DAS, conforme a alíquota informada no documento fiscal. O percentual do crédito muda por ano da transição (definido na LC 123/2006 e detalhado pela LC 227/2026) — na prática, começa alto e vai caindo.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Para cada fornecedor optante do Simples, extrair do documento fiscal a alíquota efetiva paga no DAS e o percentual de crédito do ano: o comprador só credita essa fatia. Negociar com fornecedores do Simples que escolheram o regime regular (crédito cheio) — a nota deles vale mais para o cliente.',
    exemplo_numerico:
      'Atacado compra R$ 10.000,00 de fornecedor do Simples que recolheu R$ 400,00 de IBS/CBS no DAS (4% efetivo). Se o percentual do ano garante crédito de 100% do cobrado, o comprador toma R$ 400,00 — não os R$ 2.650,00 que credita de um fornecedor do regime regular.',
    pontos_atencao:
      'Os percentuais por ano dependem da LC 123/2006 (art. 23, §§ 1º-A e seguintes) e da LC 227/2026 — conferir a tabela do ano antes de apurar. Fornecedor do Simples que optou pelo REGIME REGULAR transfere crédito cheio (destaque normal). Guardar o comprovante do DAS do fornecedor.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art169-transporte-carga',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 169',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Crédito presumido no frete de transportador autônomo (PF ou MEI)',
    titulo: 'Frete do caminhoneiro dá crédito presumido',
    explicacao_simples:
      'Cadeias que pagam frete para transportador autônomo pessoa física não contribuinte (ou MEI) recebem crédito presumido do IBS/CBS sobre esse frete. O percentual é fixado anualmente por ato do Ministério da Fazenda com o Comitê Gestor, e o crédito serve só para dedução — não dá saldo para pedir de volta.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['agro', 'industria', 'comercio', 'transporte'],
    },
    na_pratica:
      'Mapear quantos fretes do cliente são pagos a autônomos PF/MEI: cada um gera crédito presumido no documento fiscal da contratação. Acompanhar o ato anual que fixa o percentual — sem ele, qualquer cálculo é estimativa.',
    exemplo_numerico:
      'Usina paga R$ 300.000,00/mês de frete a caminhoneiros autônomos PF. Com percentual presumido ilustrativo de 5%, o crédito do mês seria R$ 15.000,00 — valor real depende do ato que fixa o percentual no ano.',
    pontos_atencao:
      'Percentual ainda depende de ato conjunto anual — todo cálculo hoje é ilustrativo. MEI transportador enquadra aqui; transportadora LTDA é contribuinte normal. Crédito é só de dedução: não compõe saldo ressarcível.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art170-residuos-solidos',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 170',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Crédito presumido na compra de resíduos de catadores',
    titulo: 'Comprar de catador dá crédito crescente até 2033',
    explicacao_simples:
      'Quem compra resíduos sólidos de coletores incentivados (catador pessoa física, associação ou cooperativa) recebe crédito presumido: 7% de CBS desde o início e IBS que sobe por degraus — 1,3% em 2029, 2,6% em 2030, 3,9% em 2031, 5,2% em 2032 e 13% a partir de 2033. O objetivo é formalizar e premiar a cadeia da reciclagem.',
    vigencia_anos: ANOS_APOS_IBS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio', 'servicos'],
    },
    na_pratica:
      'Recicladoras e indústrias que compram material de cooperativas devem formalizar o cadastro dos fornecedores como coletores incentivados e emitir documento fiscal que discrimine o crédito presumido — igual à regra do produtor rural (discriminar operação, crédito e líquido).',
    exemplo_numerico:
      'Recicladora compra R$ 50.000,00 de cooperativa de catadores em 2030: crédito de CBS = 7% × 50.000 = R$ 3.500,00 + crédito de IBS = 2,6% × 50.000 = R$ 1.300,00 → total R$ 4.800,00 no mês. Em 2033, o mesmo volume geraria 7% + 13% = R$ 10.000,00.',
    pontos_atencao:
      'O crédito de IBS só começa em 2029 (antes, só o de CBS); o cadastro de "coletor incentivado" e a lista de resíduos dependem de regulamentação. Crédito é apenas de dedução — sem ressarcimento. Verificar a regularidade da cooperativa (exigência de documentação).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art381-credito-estoque',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 381',
    livro: 'Decreto 12.955/2026',
    bloco: 'Créditos',
    tema: 'Crédito presumido sobre estoque em 31/12/2026: 9,25% em 12 parcelas',
    titulo: 'O estoque de virada de ano vira crédito',
    explicacao_simples:
      'Quem entra no regime regular da CBS em 2027 vindo do regime cumulativo de PIS/Cofins (em regra, lucro presumido) — ou tinha estoque com tributação monofásica/substituição — ganha crédito presumido de CBS sobre o estoque existente em 1º/01/2027: 9,25% para bens nacionais. Apropria até 30/06/2027 e usa em 12 parcelas mensais iguais, só compensando com CBS.',
    vigencia_anos: ANOS_ESTOQUE,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_presumido', 'lucro_real'],
      setores: ['comercio', 'industria', 'agro', 'saude'],
    },
    na_pratica:
      'Fazer o inventário de 31/12/2026 com rigor documental — ele é a base do crédito. Separar o estoque por origem do regime tributário de aquisição (cumulativo, monofásico, ST) e preparar a apuração com a documentação fiscal de cada lote. Agendar o uso das 12 parcelas no calendário de 2027/2028.',
    exemplo_numerico:
      'Comércio do lucro presumido com estoque nacional de R$ 800.000,00 em 31/12/2026: crédito presumido = 9,25% × 800.000 = R$ 74.000,00, apropriado até 30/06/2027 e usado em 12 parcelas de ~R$ 6.166,00/mês compensando com a CBS — sem poder pedir ressarcimento.',
    pontos_atencao:
      'Só compensa com CBS (nada de IBS, outros tributos ou ressarcimento). Bens importados, de uso pessoal e imóveis ficam fora. Percentual, prazos e detalhes de apropriação estão no Decreto 12.955/2026 e refinos no Decreto 13.194/2026 — conferir o regulamento vigente antes da apuração.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art273-sucessao-creditos',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 273 a 275',
    livro: 'LC 214/2025',
    bloco: 'Créditos',
    tema: 'Incorporação, fusão e cisão: os saldos de crédito viajam com a empresa',
    titulo: 'Fusão leva os créditos junto',
    explicacao_simples:
      'Nas transformações societárias — incorporação, fusão e cisão —, os saldos de créditos do IBS/CBS são transferidos para a sucessora, que passa a usá-los como se tivessem sido apropriados por ela. Débitos também seguem a responsabilidade sucessória.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'transporte'],
    },
    na_pratica:
      'Em reestruturações societárias de clientes, inventariar os saldos credores de IBS e CBS na data do evento e transportá-los na contabilidade da sucessora — o crédito é ativo e precisa aparecer no balanço da operação. Conferir a regularidade fiscal das partes antes (débito em atraso vira problema da sucessora).',
    exemplo_numerico:
      'Empresa A (saldo credor de R$ 120.000,00 de CBS) é incorporada pela B: a B passa a compensar os R$ 120.000,00 nos seus meses seguintes, no mesmo controle de lote e vencimento de 5 anos — o prazo não recomeça.',
    pontos_atencao:
      'O controle do lote transferido (data de apropriação e prazo de 5 anos do art. 54) segue o original — crédito "velho" transferido pode estar perto do vencimento. Prazo de validade da própria reestruturação e exigências documentais dependem de regulamentação.',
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

    for (const a of ARTIGOS_LOTE1_CREDITOS) {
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
      for (const a of ARTIGOS_LOTE1_CREDITOS) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
