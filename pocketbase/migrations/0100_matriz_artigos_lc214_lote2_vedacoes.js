// 0100 — LOTE 2 (vedações e exceções, LC 214/2025) — continuação da matriz artigo a artigo.
// Arts. 40–42 (hipóteses que NÃO conferem direito a crédito) e arts. 164–178
// (vedações ao aproveitamento de crédito, rateio de créditos comuns, vinculação
// e exceções). Arts. 169 (crédito presumido frete) e 170 (resíduos) JÁ existem
// da migração 0099 — não recriar. Arts. 88–97 (vedações gerais de crédito) e
// Arts. 41/44/45 (crédito do adquirente do Simples) já existem dos lotes anteriores.
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é client SDK — NÃO existe aqui).
// Idempotente: pula a chave existente; nunca sobrescreve conteúdo editado pelo usuário.

const ANOS_REGIME_REGULAR = [2027, 2028, 2029, 2030, 2031, 2032, 2033]

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const ARTIGOS_LOTE2_VEDACOES = [
  {
    chave: 'lc214-art40-42-vinculacao-atividade',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 40 e 42',
    livro: 'LC 214/2025',
    bloco: 'Vedações e Exceções',
    tema: 'Sem vínculo com a atividade, sem crédito: imóveis, combustíveis, material de construção e consumo dos sócios',
    titulo: 'Só credita o que sustenta a atividade',
    explicacao_simples:
      'A regra-mãe das vedações: dá crédito apenas a aquisição VINCULADA à atividade econômica da empresa. Fica sem crédito o que é uso pessoal dos sócios ou empregados, imóvel que não gera renda tributada, combustível/energia sem ligação com a operação e material de construção que não entra na obra incorporada ou no imobilizado. Não é punição: o bem não entra no preço do que a empresa vende, então não há imposto lá dentro para devolver.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario'],
    },
    na_pratica:
      'Separar, na conta contábil, o "consumo pessoal/sem vínculo" do insumo de verdade: carro de passeio de sócio, presente a cliente, reforma de casa de sócio. Cada exclusão de crédito registrada ganha um motivo documentado — é a defesa da empresa na fiscalização.',
    exemplo_numerico:
      'Construtora compra material de R$ 100.000,00: R$ 80.000,00 vão para a obra vendida (credita 80.000 × 26,5% = R$ 21.200,00) e R$ 20.000,00 reformam a casa do sócio (sem crédito). Se creditasse os 100%, o estorno na fiscalização seria de R$ 5.300,00, com multa.',
    pontos_atencao:
      'Imóvel que gera renda TRIBUTADA (locação de contribuinte) ou entra no imobilizado da operação ESCAPA da vedação. Material de construção incorporado ao imóvel vendido dá crédito. O que conta como "vinculado" tem detalhamento no regulamento — documentar caso a caso.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art41-alimentacao-fumo-bebidas',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 41',
    livro: 'LC 214/2025',
    bloco: 'Vedações e Exceções',
    tema: 'Alimentação, fumo e bebidas frias: crédito vedado — salvo revenda',
    titulo: 'Almoço, cigarro e refrigerante: sem crédito (quem revende, credita)',
    explicacao_simples:
      'Despesas de alimentação (refeições, lanches), produtos de fumo e bebidas frias (refrigerantes, cervejas, águas) comprados para CONSUMO da própria empresa ou de seus empregados não geram crédito de IBS/CBS. A exceção é simples: se o produto foi comprado para REVENDA ou é insumo de produto vendido (bar, restaurante, distribuidora), o crédito é normal — a vedação atinge o consumo interno, não o produto.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'No plano de contas, criar grupos específicos para "alimentação de colaboradores" e "bebidas de consumo interno" — entram sem crédito. Restaurante e conveniência que COMPRA para revender credita tudo: o destaque da nota decide, não o tipo de produto.',
    exemplo_numerico:
      'Restaurante compra R$ 10.000,00 de refrigerante para revenda: crédito = 10.000 × 26,5% = R$ 2.650,00. A mesma empresa compra R$ 2.000,00 de refrigerante para o refrigerador do refeitório dos funcionários: sem crédito — vedação do art. 41. Custo líquido do refeitório: R$ 2.000,00 cheios.',
    pontos_atencao:
      'A fronteira é o DESTINO da compra, provado pela nota e pela conta contábil. Alimentação de campanha/brinde pode ser questionada como consumo. A lista exata de bebidas frias e a situação de vale-alimentação dependem de regulamentação.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art164-166-vedacoes-aproveitamento',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 164 a 166',
    livro: 'LC 214/2025',
    bloco: 'Vedações e Exceções',
    tema: 'Vedado aproveitar crédito de aquisição não vinculada e de operação desonerada sem manutenção de créditos',
    titulo: 'Crédito não aproveitado não é crédito acumulável',
    explicacao_simples:
      'É vedado ao estabelecimento aproveitar crédito que não seja daquilo que se vincula às suas operações tributadas — e de operações que saíram desoneradas (isentas, imunes, com alíquota zero) SEM manutenção de créditos. Quando a desoneração foi dada COM manutenção (regra expressa na lei para o caso), o crédito se mantém; sem manutenção, é estorno. O crédito não fica "guardando" indefinidamente para uma hipótese futura.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Na transição, revisar a carteira de créditos de PIS/Cofins que migra para CBS: créditos ligados a operações desoneradas sem manutenção precisam ser segregados e estornados antes da virada — senão o fisco cobra depois, com juros e multa.',
    exemplo_numerico:
      'Indústria tem crédito de R$ 15.000,00 de insumos usados em produto que era comercializado com alíquota zero SEM manutenção de créditos: vedado aproveitar — estorna os R$ 15.000,00. Os demais créditos de R$ 45.000,00 ligados a operação tributada seguem normais na apuração de CBS.',
    pontos_atencao:
      'Cada desoneração tem regra própria: a lista de casos com manutenção de créditos (ex.: algumas hipóteses da Zona Franca de Manaus) está na própria LC 214 — conferir artigo por artigo antes de estornar (ou não) o crédito. Regulamento da CBS detalha o momento do estorno.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art167-168-documento-habil-desqualificado',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 167 e 168',
    livro: 'LC 214/2025',
    bloco: 'Vedações e Exceções',
    tema: 'Sem documento fiscal hábil e com inscrição desqualificada, crédito é vedado',
    titulo: 'Crédito sem nota hábil não existe',
    explicacao_simples:
      'O direito ao crédito depende de documento fiscal HÁBIL: nota com identificação correta das partes, do bem/serviço e do imposto destacado. Nota fria, documento com erros essenciais ou compra de fornecedor sem inscrição válida no regime não dão crédito. Na mesma linha, o estabelecimento com inscrição desqualificada (suspensa ou cancelada) não pode aproveitar crédito no período — a "porteira" se fecha até a regularização.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Rotina mensal de validação do cadastro do próprio cliente (inscrição ativa no regime do IBS/CBS) e dos fornecedores relevantes: situação cadastral irregular = crédito travado até regularizar. Checar destaque e consistência das notas antes de lançar o crédito.',
    exemplo_numerico:
      'Comércio compra R$ 50.000,00 de fornecedor cuja inscrição no regime foi suspensa naquele mês: crédito de 50.000 × 26,5% = R$ 13.250,00 fica VEDADO. Com a inscrição regularizada e nota retificada, o direito pode ser recuperado conforme o regulamento — sem a regularização, o custo vira R$ 13.250,00 cheios.',
    pontos_atencao:
      'Os requisitos exatos do "documento hábil" e o procedimento de reabilitação do crédito após regularização dependem de regulamentação (Decreto 12.955/2026 e refinos). Fraude ou inidoneidade do documento não se cura com retificação simples — tratar caso a caso.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art171-172-rateio-creditos-comuns',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 171 e 172',
    livro: 'LC 214/2025',
    bloco: 'Vedações e Exceções',
    tema: 'Rateio de créditos comuns entre operações tributadas e não tributadas',
    titulo: 'Crédito de uso comum se divide entre o que tributa e o que não tributa',
    explicacao_simples:
      'Compra que serve a operações tributadas E a operações não tributadas (isentas, imunes, aluguel residencial, exportação com regra própria) gera um crédito "comum": a empresa credita apenas a parte proporcional às operações tributadas, usando critério objetivo — em regra, a receita de cada grupo. O resto é vedado. O critério de rateio é fixado pela empresa, coerente e aplicado com consistência.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Montar a planilha de rateio no fechamento mensal: receita tributada ÷ receita total = % de crédito aproveitável dos gastos comuns (energia, aluguel, internet, consultoria). Formalizar o critério adotado em documento interno — trocar de critério sem justificativa atrai autuação.',
    exemplo_numerico:
      'Clínica tem receita de R$ 200.000,00: R$ 180.000,00 em operações tributadas e R$ 20.000,00 em operações desoneradas sem manutenção de créditos. Gasto comum do mês (energia + aluguel): R$ 30.000,00 com R$ 7.950,00 de crédito. Aproveitável = 7.950 × (180.000/200.000) = R$ 7.155,00; vedado = R$ 795,00.',
    pontos_atencao:
      'A receita usada no numerador é a de operações que GERAM débito — não a faturada bruta. Mudança de critério de rateio exige previsão e consistência; o detalhamento dos critérios admitidos depende de regulamentação. Rateio errado = crédito a menos (prejuízo) ou a mais (autuação).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art173-175-ajustes-rateio',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 173 a 175',
    livro: 'LC 214/2025',
    bloco: 'Vedações e Exceções',
    tema: 'Ajustes e critérios do rateio: mudança de proporção, saldo e revisão anual',
    titulo: 'O rateio se ajusta quando o mix de receita muda',
    explicacao_simples:
      'O percentual do rateio de créditos comuns não é eterno: quando a proporção de receitas tributadas muda, o crédito aproveitável se ajusta no período. Mudanças estruturais (entrada em nova linha, exportação, atividade desonerada) exigem recálculo do percentual — e eventuais sobras ou excessos creditados viram ajuste a favor ou contra a empresa.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Revisar o percentual de rateio a cada fechamento e sempre que o mix de receita variar de forma relevante (ex.: cliente que começa a exportar). Guardar a memória de cálculo de cada percentual usado — é ela que sustenta a apuração em fiscalização.',
    exemplo_numerico:
      'Distribuidora usava 90% de rateio (receita tributada). Em 2030 passa a exportar e o percentual cai para 70%: crédito comum de R$ 10.600,00 no mês → aproveita 10.600 × 70% = R$ 7.420,00. Os R$ 3.180,00 antes creditados a mais no trimestre são ajustados contra a empresa.',
    pontos_atencao:
      'Regras de periodicidade (mensal, trimestral ou anual) e de ajuste retroativo dependem de regulamentação — o regulamento da CBS e atos do Comitê Gestor detalham. Mudança de critério no meio do ano sem base objetiva é o erro mais autuado.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art176-177-vinculacao-presumida',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 176 e 177',
    livro: 'LC 214/2025',
    bloco: 'Vedações e Exceções',
    tema: 'Presunção de vinculação: energia elétrica, serviços e aluguéis ligados à operação dão crédito',
    titulo: 'Energia, internet e aluguel da operação: crédito presumido como vinculado',
    explicacao_simples:
      'A lei fecha a porta do "achismo" do fisco: aquisições tipicamente usadas pela atividade — energia elétrica, serviços de comunicação e internet, aluguéis de estabelecimento e equipamentos, insumos de uso geral — são PRESUMIDAS vinculadas à atividade econômica e geram crédito, salvo prova em contrário em caso específico (uso pessoal, benefício a sócio). A presunção inverte o ônus: quem nega o crédito precisa demonstrar.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'saude', 'transporte'],
    },
    na_pratica:
      'Creditar normalmente energia, internet, aluguel e serviços administrativos do estabelecimento (com rateio quando houver receita desonerada) — e só excluir item com prova documentada de uso pessoal/estranho à atividade. Reverter a cultura de "conta de luz não credita" herdada do PIS/Cofins.',
    exemplo_numerico:
      'Escritório paga R$ 5.000,00 de aluguel, R$ 2.000,00 de internet e R$ 3.000,00 de energia (total R$ 10.000,00): crédito = 10.000 × 26,5% = R$ 2.650,00, pois a vinculação é presumida. Só o celular pessoal do sócio na mesma conta (R$ 500,00) sai: crédito = 9.500 × 26,5% = R$ 2.517,50.',
    pontos_atencao:
      'A presunção cede quando o uso pessoal ou a finalidade estranha é o que predomina — e aí a empresa deve segregar. Exclusão de crédito por "não vinculação" desses itens sem prova é passível de revisão. Lista e limites da presunção podem ser detalhados em ato do Comitê Gestor.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art164-178-checklist-vedacoes',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 164 a 178',
    livro: 'LC 214/2025',
    bloco: 'Vedações e Exceções',
    tema: 'Checklist de vedações e exceções: o que estorna, o que mantém e o que rateia',
    titulo: 'Checklist mensal das vedações de crédito',
    explicacao_simples:
      'Fechar o bloco com a leitura prática: no fechamento mensal do IBS/CBS, cada crédito passa por três portas — (1) é VINCULADO à atividade? (2) o documento fiscal é HÁBIL e a inscrição está válida? (3) a operação de destino é tributada ou tem manutenção de créditos? Passou nas três, credita; falhou, estorna ou rateia. As exceções (presunção de vinculação, desoneração com manutenção, rateio proporcional) são os corredores legais que preservam parte do crédito.',
    vigencia_anos: ANOS_REGIME_REGULAR,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'transporte', 'saude'],
    },
    na_pratica:
      'Implantar o checklist de 3 portas como rotina do fechamento: planilha com cada compra relevante, status de vinculação, documento e operação de destino. O resultado alimenta a apuração (crédito integral, rateado ou vedado) e vira a evidência da boa-fé na fiscalização.',
    exemplo_numerico:
      'No mês: créditos integrais de R$ 30.000,00 (insumos de operação tributada); rateados de R$ 2.650,00 → aproveita R$ 2.120,00 (80%); vedados de R$ 1.590,00 (refeitório + carro de passeio). Crédito final = 30.000 + 2.120 = R$ 32.120,00 — com a planilha provando cada decisão.',
    pontos_atencao:
      'Este artigo é guia prático do bloco, não norma nova: as regras são as dos arts. 40–42 e 164–178. Itens ainda sem regulamentação final (lista de desonerações com manutenção, critérios de rateio admitidos, reabilitação de crédito) devem ser conferidos no regulamento vigente a cada fechamento.',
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

    for (const a of ARTIGOS_LOTE2_VEDACOES) {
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
      for (const a of ARTIGOS_LOTE2_VEDACOES) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
