/**
 * Consulta Artigo a Artigo — 0097: recorte FINANCEIRO na coleção matriz_artigos
 * (criada pela 0094; padrão de seeds idempotentes da 0095/0096).
 *
 * 7 artigos-chave do recorte financeiro: operações financeiras fora do campo
 * (art. 4º LC 214), juros de mora fora da base (art. 46), e as disciplinas do
 * Decreto 13.194/2026 (securitização, arranjos de pagamento, fidelização,
 * proteção patrimonial mutualista, aplicações financeiras e seguradoras).
 * Todos com selo de setor "financeiro" (chave já aceita no json selos).
 *
 * Chaves de norma_relacionada conferidas no banco (radar_normas_fichas):
 *  - cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026
 * Artigos que citam só a LC 214/2025 ficam com norma_relacionada vazio (a LC
 * não tem ficha própria na /legislacao). 'Decreto 13.075/2026' NÃO é valor do
 * enum do campo lei — quando citado, vai no campo livro/numero_artigo (padrão 0096).
 */
const ARTIGOS_FINANCEIRO = [
  {
    chave: 'lc214-art4-operacoes-financeiras-fora-do-campo',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 4º',
    livro: 'LC 214/2025',
    bloco: 'Recorte financeiro',
    tema: 'Operações financeiras fora do campo do IBS/CBS',
    titulo: 'Juros, aplicações e ativos financeiros não são consumo',
    explicacao_simples:
      'O IBS/CBS é imposto sobre consumo. Por isso, não incide sobre juros de operações financeiras, aplicações financeiras, operações com ativos financeiros, títulos e derivativos — quem recebe juros ou ganha numa aplicação não está vendendo bem nem serviço, então fica fora do campo do imposto.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['financeiro'],
    },
    na_pratica:
      'Segregar na contabilidade a receita financeira (juros, rendimentos, ganhos com títulos) das receitas de consumo — a parte financeira entra fora da base do IBS/CBS. E acompanhar a regulamentação específica: a regra muda quando sair o regime próprio.',
    exemplo_numerico:
      'Banco com receita de R$ 10.000.000,00, sendo R$ 9.000.000,00 de juros de empréstimos e aplicações e R$ 1.000.000,00 de tarifas de serviços: só a parte de tarifas (R$ 1.000.000,00) entra na base do IBS/CBS — a 26,5%, o imposto potencial é R$ 265.000,00, não R$ 2.650.000,00.',
    pontos_atencao:
      'O art. 4º, §§4º e 5º da LC 214 prevê que seguradoras e operações financeiras terão TRIBUTAÇÃO PRÓPRIA — a isenção de hoje pode virar regime específico com regulamentação futura ainda pendente. Não parameterizar o sistema financeiro como "sempre sem imposto": a regra é transitória até o regime próprio sair.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art46-juros-mora-fora-da-base',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 46',
    livro: 'LC 214/2025',
    bloco: 'Recorte financeiro',
    tema: 'Juros de mora e encargos fora da base de cálculo',
    titulo: 'Juros de atraso não engordam a base do IBS/CBS',
    explicacao_simples:
      'Quando um cliente paga atrasado e cobra-se juros de mora ou encargos, esses valores NÃO integram a base de cálculo do IBS/CBS — a base continua sendo a da operação original. A exceção é o parcelamento do próprio tributo: os juros do parcelamento de IBS/CBS é que entram na base.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj', 'pf'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['financeiro', 'comercio', 'servicos'],
    },
    na_pratica:
      'Conferir se o ERP soma juros de mora na base da nota — não deve: os juros de atraso são lançados fora da apuração do IBS/CBS. Só os juros do parcelamento do próprio tributo é que entram na base, seguindo regra específica.',
    exemplo_numerico:
      'Venda de R$ 10.000,00 vencida em 30/06 com IBS/CBS de 26,5%: o cliente pagou em 31/07 com juros de mora de R$ 150,00. A base do IBS/CBS segue R$ 10.000,00 (imposto de R$ 2.650,00) — os R$ 150,00 de juros NÃO entram na base e não geram imposto novo.',
    pontos_atencao:
      'A exceção é o parcelamento do PRÓPRIO tributo: juros do parcelamento de IBS/CBS integram a base — cuidado para não generalizar "juro é sempre fora". Empresas de crédito também precisam separar juros de mora da operação de juros remuneratórios (que seguem a regra do art. 4º).',
    norma_relacionada: '',
  },
  {
    chave: 'dec13194-securitizacao-creditos',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Securitização de créditos',
    livro: 'Decreto 13.194/2026',
    bloco: 'Recorte financeiro',
    tema: 'Cessão de créditos a securitizadoras',
    titulo: 'Vender o crédito de nota não vira venda de serviço',
    explicacao_simples:
      'O Decreto 13.194/2026 disciplinou a securitização: quando uma empresa cede/vende seus créditos (duplicatas, recebíveis) para uma securitizadora, a cessão em si não é nova operação de consumo tributável — a operação de origem (a venda que gerou o crédito) é que já teve IBS/CBS.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['financeiro'],
    },
    na_pratica:
      'Para empresas que antecipam recebíveis: documentar a cessão como operação financeira e não emitir documento fiscal de venda sobre ela — o IBS/CBS já foi destacado na nota de origem. A securitizadora observa a disciplina própria do regulamento.',
    exemplo_numerico:
      'Indústria vendeu mercadoria de R$ 100.000,00 (com IBS/CBS de R$ 26.500,00 destacado) e cede o crédito por R$ 95.000,00 a uma securitizadora: a cessão de R$ 95.000,00 não gera IBS/CBS novo — o imposto da operação permanece o da venda original (R$ 26.500,00).',
    pontos_atencao:
      'O desconto da cessão (diferença entre valor do crédito e valor pago) é renda de natureza financeira, não receita de consumo — segregá-la na contabilidade. O deságio alto pode atrair questionamento: manter registro do valor da operação de origem para comprovar que o IBS/CBS já incidiu lá.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec13194-arranjos-pagamento-intermediacao',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Arranjos de pagamento',
    livro: 'Decreto 13.194/2026',
    bloco: 'Recorte financeiro',
    tema: 'Intermediação de pagamentos, adquirentes e split',
    titulo: 'Quem é o contribuinte quando há intermediador de pagamento',
    explicacao_simples:
      'Em cadeias com intermediadores de pagamento (adquirentes, bandeiras, wallets, split de pagamento), o Decreto 13.194/2026 definiu quem é o contribuinte: quem fornece o bem ou serviço ao consumidor final continua sendo o contribuinte do IBS/CBS — o intermediador de pagamento não vira contribuinte por manusear o dinheiro.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['financeiro', 'servicos'],
    },
    na_pratica:
      'Mapear o fluxo de recebimento dos clientes que vendem por marketplace/gateway com split: a obrigação do IBS/CBS fica com o fornecedor do bem/serviço, e o intermediador tem papel de informação/repasse — conferir se o contrato de adquirente reflete esse desenho.',
    exemplo_numerico:
      'Compra de R$ 1.000,00 em marketplace paga por wallet: o vendedor (fornecedor do bem) é o contribuinte — o IBS/CBS de R$ 265,00 é dele. O intermediador que retém e reparte via split não apura o imposto como se fosse dele: apenas movimenta a parte do vendedor ao fisco conforme o mecanismo do split.',
    pontos_atencao:
      'Confundir intermediador com fornecedor leva a apuração duplicada (imposto nos dois elos). O split payment regulamentado (Decreto 12.955/2026) tem cronograma e operadores próprios — verificar quando o intermediador entra como operador. Cadeias com subadquirente ainda podem ser detalhadas.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec13194-programas-fidelizacao',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Programas de fidelização',
    livro: 'Decreto 13.194/2026',
    bloco: 'Recorte financeiro',
    tema: 'Programas de pontos e milhas',
    titulo: 'Ponto/milha de brinde não tributa; ponto vendido a parceiro, sim',
    explicacao_simples:
      'O Decreto 13.194/2026 definiu o tratamento de programas de fidelização: quando a recompensa (pontos, milhas, cashback em programa) é concedida ao consumidor como benefício do programa, isso não é fato gerador do IBS/CBS. Mas quando a empresa VENDE os pontos para parceiros (bancos, companhias aéreas que compram milhas), essa venda a parceiro incide.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['financeiro'],
    },
    na_pratica:
      'Separar na contabilidade o fluxo do programa de fidelidade: pontos concedidos ao cliente (sem IBS/CBS) e pontos transferidos/vendidos a parceiro (com IBS/CBS sobre a receita da transferência) — sem essa separação, a apuração fica errada nos dois lados.',
    exemplo_numerico:
      'Companhia aérea concede 10.000 milhas a um passageiro fiel: sem IBS/CBS (benefício do programa). Depois vende 1.000.000 de milhas a um banco emissor de cartão por R$ 2.000.000,00: essa venda ao parceiro incide — a 26,5%, IBS/CBS de R$ 530.000,00 sobre a receita da venda de milhas.',
    pontos_atencao:
      'O ponto resgatado por terceiro (o banco que deu a milha ao cliente final) pode ter tratamento próprio de crédito/encargo — conferir como o regulamento trata o parceiro que "remunera" o ponto. Programa com cashback em dinheiro tem nuances — o regulamento ainda pode ser detalhado.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec13194-protecao-patrimonial-mutualista',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Proteção patrimonial mutualista',
    livro: 'Decreto 13.194/2026',
    bloco: 'Recorte financeiro',
    tema: 'Condomínios/entidades de proteção e fundos mutualistas',
    titulo: 'Contribuição mutualista não é preço de serviço',
    explicacao_simples:
      'O Decreto 13.194/2026 tratou das estruturas de proteção patrimonial mutualista (entidades de proteção de veículos, condomínios de proteção, fundos mutualistas): quando a contribuição do participante não tem contraprestação direta — todos pagam para o fundo cobrir eventuais perdas do grupo — não há fato gerador do IBS/CBS conforme a estrutura da entidade.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['financeiro'],
    },
    na_pratica:
      'Para clientes em entidades de proteção veicular ou fundos mutualistas: analisar se a contribuição tem contraprestação direta (serviço individualizado) ou é mutualista de verdade — a estrutura estatutária e a forma de rateio é que definem o enquadramento, não o nome.',
    exemplo_numerico:
      'Associação de proteção veicular que cota mensal de R$ 300,00 usada exclusivamente para cobrir sinistros do grupo (sem serviço individualizado a cada associado): a contribuição não é fato gerador do IBS/CBS. A 26,5%, isso evita R$ 79,50 de imposto por associado/mês sobre a cota.',
    pontos_atencao:
      'Se a entidade cobra "cota" que na prática é preço de serviço (assistência 24h individualizada, guincho dedicado), a regra muda — pode incidir IBS/CBS como serviço. A regulamentação exige análise da estrutura real, não do rótulo; entidades que miscirem mutualismo com serviço devem segregar receitas.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec13194-aplicacoes-financeiras-seguradoras',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Aplicações financeiras e seguradoras',
    livro: 'Decreto 13.194/2026',
    bloco: 'Recorte financeiro',
    tema: 'Disciplina do art. 4º §§4º/5º da LC 214',
    titulo: 'Regime próprio de seguradoras e financeiras ainda pendente',
    explicacao_simples:
      'O Decreto 13.194/2026 tocou nas operações de aplicações financeiras e de seguradoras previstas no art. 4º §§4º/5º da LC 214: esses setores terão tributação por REGIME PRÓPRIO — diferente do regramento geral do IBS/CBS — mas a regulamentação completa desse regime ainda é futura e depende de nova norma.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['financeiro'],
    },
    na_pratica:
      'Para clientes do setor financeiro e de seguros: não travar parametrização fiscal definitiva — desenhar cenários (situação atual fora do campo vs. regime próprio futuro) e monitorar a regulamentação que definirá a base e a alíquota do regime especial.',
    exemplo_numerico:
      'Seguradora com prêmios de R$ 5.000.000,00 em 2026: hoje, conforme o art. 4º §§4º/5º da LC 214, a operação não segue o regime geral do IBS/CBS — fica à espera do regime próprio. Se ele vier com base de 50% e alíquota de 26,5%, o imposto potencial seria 5.000.000 × 50% × 26,5% = R$ 662.500,00 (cenário ilustrativo, não valor vigente).',
    pontos_atencao:
      'A pendência regulamentar é o ponto central: qualquer apuração definitiva hoje é prematura. Não aplicar o regime geral (com créditos cheios) a seguradora/financeira por falta de regra — nem assumir isenção eterna: o §§4º/5º prevê regime próprio, não ausência de tributo para sempre.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
]

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('matriz_artigos')

    for (const a of ARTIGOS_FINANCEIRO) {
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
    const col = app.findCollectionByNameOrId('matriz_artigos')
    for (const a of ARTIGOS_FINANCEIRO) {
      try {
        const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
        if (rec) app.delete(rec)
      } catch (_) {}
    }
  },
)
