// 0102 — LOTE 4 (Simples Nacional, LC 214/2025) — continuação da matriz artigo a artigo.
// Bloco dos arts. 140 a 153: exclusão do Simples do regime regular, apuração pelo DAS
// com fatia de IBS/CBS crescente por ano, crédito do adquirente de fornecedor do Simples,
// exportação, MEI, escrituração dispensada e transição 2033→2035.
//
// Já existiam de lotes anteriores (não recriar): arts. 41–45 (crédito do adquirente e
// redução a 60%), tabelas do DAS 2027–2033 (CGSN 196), arts. 50/57 (vedação de crédito
// de uso pessoal, válido a todos os regimes inclusive Simples/MEI).
//
// Alíquota de referência para exemplos: 26,5% (CBS 8,8% + IBS 17,7%, teste do art. 138).
// Exemplos do Simples usam fatia do DAS ilustrativa: a partilha exata por anexo/faixa
// e o percentual creditável por ano estão nas tabelas da CGSN 196 e dependem de ato
// regulamentador por ano — marcado em pontos_atencao.
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é
// API do client SDK — NÃO existe aqui). Idempotente: pula a chave existente.

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]
const ANOS_REGIME = [2027, 2028, 2029, 2030, 2031, 2032, 2033]

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const ARTIGOS_LOTE4_SIMPLES = [
  {
    chave: 'lc214-art140-simples-fora-regime-regular',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 140',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'O contribuinte do Simples NÃO entra no regime regular do IBS/CBS: segue no DAS, com fatia crescente de IBS/CBS',
    titulo: 'Simples fica de fora da apuração "normal" do IBS/CBS',
    explicacao_simples:
      'A empresa optante do Simples Nacional não passa a apurar IBS e CBS como as demais (nota a nota, débito menos crédito). Ela continua pagando um único imposto mensal, o DAS — e, dentro dele, a parte que corresponde a IBS/CBS cresce ano a ano até chegar ao fim da transição, em 2033. Na prática: nada de livro de apuração de IBS/CBS, nada de crédito a compensar — o cliente simplesmente paga o DAS como sempre pagou, com o imposto novo embutido aos poucos. O que muda de verdade é (1) o valor do DAS e (2) o crédito que o CLIENTE dele consegue tomar nas compras.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Manter o fluxo atual do Simples (PGDAS-D + DAS) — não implantar apuração própria de IBS/CBS para o optante. O trabalho do escritório vira ACOMPANHAR o ano da transição: o mesmo faturamento gera DAS maior em 2030 do que em 2027, e isso precisa entrar no reajuste de honorários e no aviso ao cliente. Exemplo: comércio com DAS de R$ 1.000,00 por mês — se a fatia de IBS/CBS dentro do DAS passa de 20% para 30% de um ano para o outro, a parte do IBS/CBS salta de R$ 200,00 para R$ 300,00 (ilustrativo: a partilha exata segue a tabela do anexo/faixa do ano).',
    exemplo_numerico:
      'Comércio no Anexo I, DAS mensal de R$ 1.000,00 (ilustrativo). Se a tabela do ano destina 20% do DAS a IBS/CBS: R$ 200,00 do tributo novo; dois anos depois, com fatia de 45%: R$ 450,00. O total pago sobe — a empresa não emite "nota de IBS/CBS" para se proteger disso: o custo vem embutido no DAS e na perda relativa de competitividade frente ao comprador que credita menos.',
    pontos_atencao:
      'A partilha exata do DAS entre IBS, CBS e os tributos antigos depende das tabelas da CGSN 196 por ano/anexo/faixa e de atos regulamentadores posteriores — valores aqui são ilustrativos. O optante que recebeu ressarcimento/estimativa na transição pode ter restrição para deixar o regime (regra de regulamentação). Não confundir: o Simples não credita a si mesmo, mas é a fonte de crédito do adquirente (art. 149).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art140-simples-exportacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 140, § 1º',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Exportação: o optante do Simples sai desonerado (sem IBS/CBS) e os créditos que teria são ressarcidos ou compensados',
    titulo: 'Simples que exporta também vende com zero de IBS/CBS',
    explicacao_simples:
      'Mesmo pagando pelo DAS, o optante do Simples que EXPORTA (bem ou serviço) recebe o mesmo tratamento do exportador do regime regular: a operação para o exterior não sofre IBS/CBS e o valor do imposto embutido no DAS daquela receita exportada é devolvido — por ressarcimento ou compensação. Ou seja: o Simples exporta em pé de igualdade com a indústria do Lucro Real, sem precisar sair do regime para isso.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['simples'],
      setores: ['comercio', 'industria', 'agro', 'servicos'],
    },
    na_pratica:
      'Segregar no PGDAS-D a receita de exportação (incluindo venda à trading/exportadora e à ZFM/ALC quando aplicável) e calcular o imposto correspondente dentro do DAS para pedir o ressarcimento/compensação. Guardar o comprovante de embarque/contrato — é a prova do destino externo que sustenta a devolução. Exemplo: exportação de R$ 50.000,00 com fatia de IBS/CBS do DAS de 25% e alíquota efetiva de 6% → R$ 3.000,00 do DAS; o valor do IBS/CBS embutido (R$ 750,00) volta ao cliente.',
    exemplo_numerico:
      'Firma de calçados no Simples fatura R$ 200.000,00 no mês, sendo R$ 50.000,00 de exportação. DAS do mês ≈ R$ 12.000,00; fatia de IBS/CBS do ano = 25% → R$ 3.000,00. A parte vinculada à exportação (25% da receita) ≈ R$ 750,00 é ressarcível/compensável conforme o mecanismo do ano — a venda para fora não carrega imposto nacional.',
    pontos_atencao:
      'O mecanismo de fruição (como pedir, em que prazo, se compensa no próprio DAS) depende de regulamentação do Comitê Gestor — o pedido precisa de documentação do destino externo. Exportação de serviços pelo Simples exige prova do resultado/pagamento no exterior (mesma lógica do regime regular). Venda interna à ZFM não é automaticamente exportação.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art140-par2-2026-teste-cbs',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 140, § 2º',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: '2026, ano-teste: o optante do Simples pode ficar DESOBRIGADO de recolher a CBS de teste se as alíquotas do próprio Simples já cobrirem o tributo',
    titulo: '2026: o DAS pode já cobrir a CBS de teste — sem recolher de novo',
    explicacao_simples:
      'Em 2026 vigora só a CBS de teste (0,9% da receita). Para quem está no Simples, a lei permite que esse recolhimento fique DENTRO do DAS normal — ou seja, em muitos casos o optante não precisa recolher a CBS de teste "por fora": a própria alíquota efetiva do Simples já embute o tributo. É uma desobrigação, não um benefício extra: o objetivo é não dobrar o recolhimento do pequeno empresário no ano-teste.',
    vigencia_anos: [2026],
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Conferir, cliente por cliente, se houve exigência de recolhimento da CBS de teste em 2026 e qual a regra aplicável ao anexo/faixa do cliente — o padrão esperado é a desobrigação com embutimento no DAS, mas a sistemática exata depende da regulamentação. Manter a declaração (PGDAS-D) em dia: é dela que sai o controle do embutimento.',
    exemplo_numerico:
      'Serviços no Simples com receita de R$ 80.000,00 no mês e CBS de teste de 0,9%: o "imposto de teste" seria R$ 720,00 se recolhido à parte. Pela desobrigação com embutimento no DAS, o cliente paga o DAS normal e a CBS de teste é considerada coberta — sem segundo boleto. (Ilustrativo: o enquadramento exato por anexo/faixa depende da regulamentação.)',
    pontos_atencao:
      'A forma exata de embutimento e as situações de desobrigação dependem de regulamentação (CGSN/Comitê Gestor) — não presuma que todo optante está coberto automaticamente: validar com a norma e o PGDAS-D do período. A CBS de teste NÃO gera crédito normal ao adquirente; as regras de crédito de 2026 seguem o desenho do art. 140 da LC (0,9% da CBS, aproveitável segundo ato regulamentador).',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art141-simples-exclusao-obrigatoria',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 141',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Exclusão do Simples obriga a apuração pelo regime regular nas operações do mês — inclusive com crédito cheio do ativo e insumos',
    titulo: 'Saiu do Simples? Apura IBS/CBS pelo regime regular no mês',
    explicacao_simples:
      'Quando a empresa sai do Simples (exclusão obrigatória por estouro de faturamento, vedação ou desenquadramento), ela passa a apurar IBS/CBS pelo regime regular nas operações do período — vale a regra geral: débito cheio na venda, crédito integral nos insumos e no imobilizado. O mês da exclusão é a fronteira: até ali, DAS; a partir daí, apuração normal. O escritório precisa preparar o cliente para essa "virada de regime" sem buraco de apuração.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj'],
      regimes: ['simples', 'lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Antes da exclusão: fechar o PGDAS-D até a data-limite, listar estoque e ativo e identificar o crédito que o cliente passa a tomar no regime regular (insumos e ativo comprados com IBS/CBS destacado). Depois: implantar apuração mensal do regime novo (nota a nota) e revisar a formação de preço — a alíquota cheia de 26,5% de referência agora aparece na nota do cliente.',
    exemplo_numerico:
      'Comércio excluído em julho/2030 compra R$ 100.000,00 de estoque com IBS/CBS destacadíssimo de R$ 26.500,00 e vende por R$ 140.000,00 no mês: débito cheio (26,5%) = R$ 37.100,00; crédito = R$ 26.500,00; imposto a pagar ≈ R$ 10.600,00. No Simples ele pagaria o DAS — no regime regular passa a creditar compras e ativo (maior benefício, maior custo de controle).',
    pontos_atencao:
      'O tratamento do estoque e do ativo no momento da exclusão (se geram crédito, e em qual percentual) depende de regulamentação — verificar antes de prometer crédito. Exclusão obrigatória por estouro tem retroação para janeiro do ano seguinte no Simples clássico — conferir como o IBS/CBS trata o período da retroação (não assumir que muda). Enquanto o optante recebeu ressarcimento/estimativa na transição, pode haver restrição para deixar o regime.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art149-simples-credito-adquirente-percentual',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 149',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Crédito do comprador de fornecedor do Simples: percentual do DAS correspondente a IBS/CBS, crescente por ano (100% em 2033)',
    titulo:
      'Quem compra do Simples credita a fatia de IBS/CBS do DAS — e o percentual sobe até 2033',
    explicacao_simples:
      'O comprador (do regime regular ou do próprio Simples) toma crédito nas compras de fornecedor do Simples na medida em que o imposto novo está dentro do DAS — o percentual é a fatia da CGSN 196 do ano da operação e cresce ano a ano até o fornecedor estar 100% em IBS/CBS em 2033. A referência da LC: em 2026–2030, o percentual creditável acompanha a fatia crescente do imposto novo no DAS do fornecedor (a nota destaca o valor do crédito; não é o DAS inteiro — só a parte de IBS/CBS). Depois de 2033, o crédito é o IBS/CBS cheio da nota.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['simples', 'lucro_real', 'lucro_presumido'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Exigir do fornecedor do Simples a nota com destaque do valor do crédito (não o DAS inteiro) e aplicar a tabela do ano. Manter controle por fornecedor (faixa, anexo, ano) — o mesmo fornecedor gera crédito diferente em 2028 e em 2030. Exemplo: compra de R$ 10.000,00 em 2028, com fatia de IBS/CBS no DAS do fornecedor de 30% e alíquota efetiva de 6% → R$ 600,00 de DAS sobre a venda → crédito de 30% × 600 = R$ 180,00. Em 2033, o crédito tende ao IBS/CBS cheio.',
    exemplo_numerico:
      'Comprar de fornecedor do regime regular: crédito = 10.000 × 26,5% = R$ 2.650,00. Comprar o mesmo valor de fornecedor do Simples em 2028 (fatia ilustrativa de 30% do DAS sobre alíquota efetiva de 6%): crédito = 10.000 × 6% × 30% = R$ 180,00. É essa diferença que justifica renegociar fornecedores na transição — e o percentual sobe ano a ano até 2033.',
    pontos_atencao:
      'Percentual creditável por ano/faixa depende de regulamentação (CGSN/Comitê Gestor) — usar a tabela do ano da operação, não a do exercício anterior. Fornecedor que não destacar o crédito na nota impede o aproveitamento do comprador. A leitura "100% em 2026–2030" NÃO é a regra vigente: o crédito acompanha a fatia crescente do imposto novo no DAS, chegando ao valor cheio com o fim da transição em 2033 — valores aqui são ilustrativos, validar com a tabela vigente.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art146-simples-exportacao-credito-mantido',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 146',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Operações desoneradas (exportação etc.) do Simples: crédito correspondente é mantido/ressarcível também para o optante',
    titulo: 'Venda desonerada do Simples devolve a parte do imposto novo',
    explicacao_simples:
      'Assim como no regime regular, as vendas desoneradas do Simples (exportação e as demais hipóteses da LC) não geram imposto — e a parte de IBS/CBS que estava dentro do DAS daquela receita é devolvida ao optante (mantida como crédito a compensar ou ressarcida). É o espelho, no DAS, da regra do regime regular de manutenção de créditos nas operações sem débito.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['simples'],
      setores: ['comercio', 'industria', 'agro', 'servicos'],
    },
    na_pratica:
      'No fechamento mensal do PGDAS-D, segregar a receita desonerada (exportação e hipóteses equivalentes) e calcular a fatia de IBS/CBS vinculada a ela — é esse valor que se mantém/ressarc. Documentar cada operação (embarque, contrato, destinatário) porque é a prova do direito na fiscalização. Exemplo: receita desonerada de 25% do faturamento → 25% da fatia de IBS/CBS do DAS volta ao cliente.',
    exemplo_numerico:
      'Faturamento de R$ 120.000,00, sendo R$ 30.000,00 exportados (25%). DAS de R$ 7.200,00 com fatia de IBS/CBS de 25% → R$ 1.800,00 de imposto novo; a parte da exportação = 1.800 × 25% = R$ 450,00, mantida/ressarcível conforme o mecanismo do ano — a receita externa sai sem carregar IBS/CBS embutido.',
    pontos_atencao:
      'O mecanismo de compensação/ressarcimento para o optante (e o prazo) depende de regulamentação do Comitê Gestor — não programar caixa com esse valor antes da regra final. Rateio da receita desonerada segue a proporção do faturamento, salvo critério específico em regulamento. Confundir "desonerada" com "alíquota reduzida no Simples" é erro comum: são tratamentos diferentes.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art150-art153-simples-escrituracao-transicao',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 150 a 153',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Optante fica DESOBRIGADO de escrituração de IBS/CBS e das regras de transição não se aplicam a quem recolhe pelo DAS',
    titulo: 'Simples não precisa de escrituração de IBS/CBS nem entra nas regras de transição',
    explicacao_simples:
      'Enquanto recolhe pelo DAS, o optante do Simples fica desobrigado da escrituração e das demais obrigações do regime regular de IBS/CBS — e as regras de transição (cronograma de percentuais de débito/crédito do regime regular) não se aplicam a ele. O peso burocrático do imposto novo fica nas costas de quem está no regime regular; no Simples, continua tudo pelo PGDAS-D/DAS. A parte do imposto novo dentro do DAS é repassada às entidades executoras conforme regulamento — sem papel extra para o contribuinte.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Comunicar ao cliente Simples que ele NÃO precisa implantar SPED/fiscal de IBS/CBS nem apuração nota a nota enquanto permanecer no regime — mas SIM: (1) notas com destaque correto do crédito para o comprador e (2) controle de receita desonerada/exportada. O escritório cobra por isso: gestão do percentual creditável do ano e do DAS crescente.',
    exemplo_numerico:
      'Cliente Simples questiona "preciso de SPED de IBS/CBS em 2029?": resposta prática — não, enquanto optante; a obrigação dele continua sendo PGDAS-D + DAS com a fatia do ano. O que ele EMITE na nota é o destaque do crédito para o comprador (ex.: 10.000 × 6% × 30% = R$ 180,00 em 2028, ilustrativo) — e nada de livro de entrada/saída de IBS/CBS.',
    pontos_atencao:
      'A dispensa vale ENQUANTO optante — na saída do regime, valem as regras do regime regular (art. 141). A repartição interna do DAS entre União/Estados/Municípios e o detalhe do destaque na NFS-e dependem de regulamentação (Decreto 12.955/2026 e atos do CGSN). Empresas do Simples com filial no exterior ou operações de importação têm deveres específicos a conferir caso a caso.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art147-mei-simples-tratamento',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 147',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'MEI: mesma lógica do Simples — DAS mensal com fatia crescente de IBS/CBS, sem escrituração e sem apuração do regime regular',
    titulo: 'MEI paga o DAS mensal e fica de fora da apuração do IBS/CBS',
    explicacao_simples:
      'O MEI é tratado dentro da lógica do Simples: continua pagando seu DAS mensal (valor fixo), sem apuração nota a nota e sem escrituração de IBS/CBS — a parte do imposto novo entra no DAS conforme o cronograma da transição. Como o MEI não destaca crédito relevante na nota para o comprador, o impacto prático dele é: (1) custo mensal fixo que cresce com a transição e (2) clientes que compram dele passam a creditar pouco — o MEI pode perder competitividade de preço frente ao Simples de faixa superior.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'mei'],
      regimes: ['mei'],
      setores: ['comercio', 'industria', 'servicos'],
    },
    na_pratica:
      'Para clientes MEI: manter o DAS mensal e vigiar o teto de faturamento — estourar teto é a rota de "subir" para o Simples, que muda a faixa e o crédito que o comprador toma. Negociar preço com clientes que compram do MEI: a nota do MEI passa a valer menos crédito para o comprador que a de um Simples de faixa superior. Ajustar o valor fixo mensal a cada ano da transição.',
    exemplo_numerico:
      'MEI com DAS fixo atual de R$ 75,00 (ilustrativo): com a fatia de IBS/CBS crescendo, o valor fixo sobe ano a ano (ex.: +R$ 10,00 em 2028, +R$ 15,00 em 2030 — ilustrativos, o valor exato segue a tabela do ano). Cliente que compra R$ 2.000,00/mês do MEI credita quase nada; comprando de um Simples de faixa superior, credita 2.000 × 6% × fatia do ano.',
    pontos_atencao:
      'O valor exato do DAS do MEI por ano da transição depende de regulamentação (CGSN/Comitê Gestor) — os incrementos aqui são ilustrativos. MEI que exerce atividade com vedação de crédito relevante para o comprador (bebidas, combustíveis etc.) pode sofrer queda de demanda na transição — mapear por cliente. Vedação de crédito para bens de uso pessoal/consumo final (art. 50, § 2º da LC) já coberta em registro próprio do bloco de Créditos — não duplicar aqui.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art148-simples-vendas-estimativas-subsidios',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 148',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Estimativas, subsídios e ressarcimentos recebidos na transição: regras específicas para o optante — e restrição para sair do regime',
    titulo: 'Recebeu subsídio/ressarcimento na transição? Cuidado ao deixar o Simples',
    explicacao_simples:
      'Durante a transição, o optante do Simples pode receber estimativas, subsídios ou ressarcimentos ligados ao imposto novo — e a lei amarra: quem recebeu esses valores fica sujeito a regras específicas de restituição/recomposição e, em regra, não pode simplesmente sair do regime e ignorar o que recebeu. O objetivo é impedir que o pequeno empresário "leve" recursos da transição e mude de regime no meio do jogo.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples'],
      regimes: ['simples'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Levantar, cliente Simples por cliente, se houve recebimento de estimativa/subsídio/ressarcimento na transição — e registrar o compromisso correspondente antes de qualquer pedido de exclusão. Antes de planejar a saída do Simples (faturamento crescendo, mudança de regime), conferir essa pendência: ela pode segurar a mudança ou gerar restituição.',
    exemplo_numerico:
      'Cliente do Simples recebeu R$ 1.200,00 de subsídio/ressarcimento na transição e pretende migrar para o Presumido em 2031: antes do pedido, a pendência é apurada — o valor pode ser restituído ou abatido conforme a regra do período; sem esse acerto, o pedido de exclusão trava ou gera autuação.',
    pontos_atencao:
      'A sistemática exata de cálculo e de restituição desses valores depende de regulamentação (CGSN/Comitê Gestor) — não programe a saída do regime sem essa conferência. A restrição vale para o período de transição; após 2033, o desenho muda. Não confundir esse subsídio/estimativa com o crédito do adquirente (art. 149) — são coisas diferentes.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art140-153-checklist-simples',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 140 a 153',
    livro: 'LC 214/2025',
    bloco: 'Simples Nacional',
    tema: 'Checklist do bloco Simples/MEI: DAS crescente, crédito do adquirente, exportação, MEI e saída do regime',
    titulo: 'Checklist mensal do cliente Simples/MEI na reforma',
    explicacao_simples:
      'Fechando o bloco com a leitura prática: o cliente Simples/MEI na reforma tem QUATRO pontos de atenção — (1) DAS: o valor pago sobe ano a ano porque a fatia de IBS/CBS cresce dentro do DAS (tabela do ano da CGSN 196); (2) NOTA: emitir destaque correto do crédito para o comprador (a fatia do ano, não o DAS inteiro) — é o que sustenta o crédito do cliente dele; (3) DESONERADAS: exportação e vendas desoneradas devolvem a fatia de imposto novo — precisa de controle e documentação; (4) SAÍDA: exclusão do regime obriga apuração pelo regime regular e pode esbarrar em pendência de estimativa/subsídio. MEI: mesma lógica, com DAS fixo crescente e crédito quase nulo para o comprador.',
    vigencia_anos: ANOS_REGIME,
    selos: {
      perfil: ['pj', 'simples', 'mei'],
      regimes: ['simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro'],
    },
    na_pratica:
      'Implantar revisão anual da tabela de repartição do DAS por cliente (anexo/faixa/ano) e do percentual creditável que ele destaca na nota — planilha ou aba da ficha do cliente. Mensal: conferir receita desonerada/exportada e o respectivo valor de IBS/CBS a manter/ressarc. Na aproximação da exclusão do Simples, checar pendência de estimativa/subsídio antes do pedido.',
    exemplo_numerico:
      'Comércio Simples, faturamento R$ 150.000,00/mês, DAS de R$ 9.000,00, fatia de IBS/CBS do ano de 30% → R$ 2.700,00 de imposto novo dentro do DAS. Exportou R$ 15.000,00 (10%) → R$ 270,00 mantidos/ressarcíveis. Crédito que ele destaca para o comprador: 10.000 × 6% × 30% = R$ 180,00 por nota de R$ 10.000,00 (ilustrativo; percentuais seguem a tabela do ano).',
    pontos_atencao:
      'Este artigo é guia prático do bloco, não norma nova: as regras são as dos arts. 140 a 153. Tabelas de repartição do DAS e percentuais creditáveis por ano dependem de ato regulamentador (CGSN 196 e refinos) — marcar como "ilustrativo" até a tabela do ano ser publicada. O mecanismo de ressarcimento para o optante e as regras de saída com subsídio recebido dependem de regulamentação. Art. 50, § 2º (vedação de uso pessoal/consumo final) já tem registro no bloco de Créditos — este checklist não o repete.',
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

    for (const a of ARTIGOS_LOTE4_SIMPLES) {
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
      for (const a of ARTIGOS_LOTE4_SIMPLES) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
