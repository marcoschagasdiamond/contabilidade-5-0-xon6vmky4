/**
 * Consulta Artigo a Artigo — 0096: leva IMOBILIÁRIO na coleção matriz_artigos
 * (criada pela 0094; padrão de seeds idempotentes da 0095).
 *
 * 13 artigos-chave do recorte imobiliário (locação PF/PJ, condomínios, temporada,
 * alíquota fixa de contratos antigos, permuta/torna e valores estimados do
 * Decreto 13.194/2026), todos com selo de setor "imobiliário".
 *
 * Chaves de norma_relacionada conferidas no banco (radar_normas_fichas):
 *  - cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026
 *  - cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026
 * Artigos que citam só a LC 214/2025 ficam com norma_relacionada vazio (a LC
 * não tem ficha própria na /legislacao).
 *
 * NOTA DO RECORTE: o usuário chama de "laudo dos imóveis" — o termo "laudo" não
 * está na norma; o que existe é a disciplina dos valores estimados (avaliação) e
 * do redutor de ajuste. Registrado nos pontos de atenção do artigo da permuta.
 */
const ARTIGOS_IMOBILIARIO = [
  {
    chave: 'lc214-art251-locacao-pf-enquadramento',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 251',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Locação — quando a pessoa física é contribuinte',
    titulo: 'PF só paga IBS/CBS com 4+ imóveis e receita acima do limite',
    explicacao_simples:
      'Na locação, a pessoa física só vira contribuinte do IBS/CBS quando tem 4 (quatro) ou mais imóveis alugados E a soma dos aluguéis passa do limite anual — hoje R$ 240 mil, valor atualizado anualmente pelo IPCA (referência de R$ 260,5 mil até outubro de 2026). Com até 3 imóveis, não importa o valor: não é contribuinte.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf'],
      regimes: [],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Antes de classificar um cliente locador, contar os imóveis e somar os aluguéis do ano: 3 imóveis ou menos = segue como está (sem IBS/CBS); 4 ou mais + receita acima do limite = vira contribuinte e precisa de CNPJ e documento fiscal a partir de 2027 (ver artigo do Decreto 13.075/2026).',
    exemplo_numerico:
      'Locador com 5 apartamentos alugados a R$ 3.000,00 cada: receita anual = 5 × 3.000 × 12 = R$ 180.000,00 — abaixo do limite de R$ 240 mil, NÃO é contribuinte. Com 6 imóveis no mesmo aluguel: 6 × 3.000 × 12 = R$ 216.000,00 — ainda abaixo. Passando de R$ 240 mil (ou o teto IPCA do ano), vira contribuinte.',
    pontos_atencao:
      'Se a receita superar o limite anual em mais de 20% JÁ COM 4+ imóveis, o enquadramento acontece no próprio ano (não espera o exercício seguinte). O limite é atualizado pelo IPCA — usar a referência vigente (R$ 260,5 mil até out/2026). Copropriedade conta a fração ideal de cada condômino (ver artigo do Decreto 12.955/2026 sobre imóvel distinto).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-arts21-263-pj-sempre-regime-regular',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 21 e 263',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Pessoa jurídica sempre no regime regular',
    titulo: 'PJ locadora não tem caminho alternativo',
    explicacao_simples:
      'Pessoa jurídica que loca imóvel fica sempre no regime regular do IBS/CBS — mesmo que tenha um único imóvel e receita pequena. Não existe isenção por tamanho nem opção por regime simplificado para a PJ locadora.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'PJ locadora (mesmo com 1 imóvel) já entra no desenho de apuração do IBS/CBS: mapear receita de locação, créditos sobre despesas do imóvel e impacto no fluxo de caixa — não tratar como "pequeno porte sem IBS/CBS".',
    exemplo_numerico:
      'Empresa de um único sócio com 1 sala comercial alugada por R$ 5.000,00/mês: é contribuinte do regime regular como qualquer outra PJ — apura IBS/CBS sobre a receita de locação (com a redução do art. 261, ver artigo próprio), sem exceção por ser pequena.',
    pontos_atencao:
      'O regime regular da PJ vale independentemente de faturamento — cuidado com o contraste com a PF (que tem limite de 4 imóveis + R$ 240 mil). Simples Nacional/MEI têm regra própria (ver artigos do recorte Simples); a PJ fora do Simples fica no regime regular.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art261-reducao-70-locacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 261',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Alíquota reduzida em 70% para locação',
    titulo: 'Locação paga 30% da carga padrão',
    explicacao_simples:
      'A locação de imóveis tem alíquota reduzida em 70% em relação à padrão — na prática, a base de cálculo da locação é 30% da base cheia. É o benefício que impede a carga de IBS/CBS sobre aluguel de ficar proibitiva.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Aplicar o redutor de 70% em toda simulação de locação: alíquota efetiva da locação = alíquota padrão × 30%. Nas simulações da calculadora, parametrizar a base reduzida — não usar a alíquota cheia de 26,5% sobre o aluguel.',
    exemplo_numerico:
      'Aluguel de R$ 10.000,00 com alíquota padrão de 26,5%: sem redução seriam R$ 2.650,00. Com a redução de 70% (base = 30%): 10.000 × 30% × 26,5% = R$ 795,00 de IBS/CBS — a redução economiza R$ 1.855,00 na operação.',
    pontos_atencao:
      'A redução de 70% vale para locação em geral; a locação por temporada até 90 dias segue as regras de hotelaria (ver artigo próprio). O benefício não se confunde com o redutor social do art. 260 (R$ 600/mês por imóvel residencial) — podem conviver na mesma operação.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art260-redutor-social-residencial',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 260',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Redutor social de R$ 600/mês por imóvel residencial',
    titulo: 'R$ 600 de aluguel que não paga imposto',
    explicacao_simples:
      'Em cada imóvel residencial alugado, os primeiros R$ 600,00 do aluguel mensal saem da base de cálculo do IBS/CBS (redutor social). O imposto incide só sobre o que passa desse valor, depois da redução de 70% do art. 261.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Para cada imóvel residencial da carteira, subtrair R$ 600,00 do aluguel mensal antes de aplicar a alíquota reduzida — o redutor é por imóvel, não por contrato ou por locador.',
    exemplo_numerico:
      'Aluguel residencial de R$ 1.500,00/mês: base após o redutor social = 1.500 − 600 = R$ 900,00. Com a redução de 70% do art. 261 (base = 30%): 900 × 30% = R$ 270,00 → IBS/CBS a 26,5% = R$ 71,55/mês (efeito combinado: sobre o aluguel cheio seriam R$ 397,50).',
    pontos_atencao:
      'O redutor social vale para imóvel RESIDENCIAL — imóvel comercial não tem os R$ 600. Não se aplica ao contrato fixo de 3,65% (ver artigo próprio, que não tem redutor social nem créditos). Aluguel de R$ 600 ou menos: base zerada pelo redutor.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-arts253-281-temporada-90-dias',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 253 e 281',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Temporada até 90 dias = regras de hotelaria',
    titulo: 'Temporada curta entra na régua da hotelaria',
    explicacao_simples:
      'Locação por temporada com contrato de até 90 dias não segue as regras da locação comum: entra no tratamento das hospedagens (hotelaria), que tem redução de 40% na base. Passou de 90 dias, volta a ser locação comum.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario', 'servicos'],
    },
    na_pratica:
      'Separar na receita o que é temporada (estadias ≤ 90 dias, tipo Airbnb) do que é locação comum: temporada usa a régua de hospedagem (redução de 40%), locação comum usa a redução de 70% + redutor social. A mistura das duas na mesma conta distorce a apuração.',
    exemplo_numerico:
      'Estadia de temporada de R$ 3.000,00 (7 noites): base com redução de 40% = 3.000 × 60% = R$ 1.800,00 → IBS/CBS a 26,5% = R$ 477,00. A mesma receita como locação comum (redução de 70%, base 30%) daria 3.000 × 30% × 26,5% = R$ 238,50 — o enquadramento muda a carga.',
    pontos_atencao:
      'O corte dos 90 dias é por contrato/estadia — acumular estadias curtas no mesmo imóvel ao longo do ano não transforma a operação em locação comum (nem vice-versa). Plataformas de intermediação podem ter obrigação própria de informação/retenção — acompanhar a regulamentação.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art487-dec12955-art463-aliquota-fixa-365',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 487 LC 214 + art. 463 Decreto 12.955/2026',
    livro: 'Decreto 12.955/2026',
    bloco: 'Locação de imóveis',
    tema: 'Contratos antigos: opção pela alíquota fixa de 3,65%',
    titulo: 'Contrato até 16/01/2025 pode fixar 3,65%',
    explicacao_simples:
      'Contratos de locação assinados até 16/01/2025 podem optar por uma alíquota fixa de 3,65% sobre a receita de aluguel, em vez do regime regular com reduções. Em troca: SEM créditos e SEM o redutor social dos R$ 600. É uma opção por previsibilidade.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Inventariar contratos assinados até 16/01/2025 e simular as duas pontas: regime regular (alíquota reduzida + redutor social + créditos) versus fixa de 3,65% sem créditos nem redutor. A escolha é por contrato/locador conforme a opção regulamentar.',
    exemplo_numerico:
      'Aluguel de R$ 2.000,00/mês: pela fixa de 3,65% = R$ 73,00/mês. Pelo regime regular: base = (2.000 − 600) × 30% = R$ 420,00 → 420 × 26,5% = R$ 111,30 (sem contar créditos). Aqui a fixa ganha; com aluguéis altos e muitas despesas creditáveis, a conta pode inverter — simular caso a caso.',
    pontos_atencao:
      'A opção pela fixa abre mão dos créditos sobre despesas do imóvel e do redutor social — contratos novos (após 16/01/2025) não podem optar. A adesão tem forma e prazo no regulamento; documentar a opção por contrato.',
    norma_relacionada: 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec12955-arts382-383-imovel-distinto-copropriedade',
    lei: 'Decreto 12.955/2026',
    numero_artigo: 'Arts. 382 e 383',
    livro: 'Decreto 12.955/2026',
    bloco: 'Locação de imóveis',
    tema: '"Imóvel distinto" e copropriedade (fração ideal)',
    titulo: 'O que conta como imóvel separado',
    explicacao_simples:
      'Cada unidade autônoma (apartamento, sala, casa) é um "imóvel distinto" para o IBS/CBS. Quando o imóvel é em copropriedade, cada coproprietário considera a sua fração ideal: a receita e o número de imóveis entram proporcionalmente na conta de cada um (inclusive nos limites da PF do art. 251).',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Para locador em condomínio/casal/herança: apurar a fração ideal de cada imóvel e contar "imóveis × fração" — a fração soma no teste dos 4 imóveis da PF e a receita entra proporcional na verificação do limite de R$ 240 mil.',
    exemplo_numerico:
      'Pessoa física é coproprietária de 50% de 6 imóveis alugados: conta 6 × 50% = 3 imóveis próprios para o teste do art. 251 e recebe metade da receita. Com 3 imóveis equivalentes, não passa do enquadramento por número — mas se a fração somar 4+ (ex.: 50% de 8 imóveis = 4), o teste de receita passa a valer.',
    pontos_atencao:
      'A contagem por fração ideal muda o resultado do teste dos 4 imóveis — não contar o imóvel inteiro quando a fração é menor. Unidade autônoma é o critério de "distinto": um imóvel alugado por cômodos continua sendo 1 imóvel distinto.',
    norma_relacionada: 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026',
  },
  {
    chave: 'lc214-art252-operacoes-que-incidem',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 252',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Operações com imóveis que incidem IBS/CBS',
    titulo: 'O que é tributado no recorte imobiliário',
    explicacao_simples:
      'Incidem IBS/CBS as operações com imóveis que envolvem: alienação (venda), cessão de direitos, locação, administração de imóveis e construção. Venda de imóvel usado (particular para particular) e locação de PF pequena ficam de fora — a lista define onde o imposto entra.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf', 'pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Usar a lista do art. 252 como mapa de enquadramento: cada operação da carteira (venda, cessão, locação, administração, construção) entra com a regra própria — incorporação e parcelamento de solo têm regras adicionais no Decreto 13.194/2026 (ver artigo da permuta/torna).',
    exemplo_numerico:
      'Incorporadora que constrói e vende unidades: construção (serviço) e alienação (venda) incidem IBS/CBS nas duas pontas. Pessoa física que vende seu imóvel usado morando nele: fora da lista de incidência como operação habitual — sem IBS/CBS sobre a venda avulsa.',
    pontos_atencao:
      'Administração de imóveis de terceiros é serviço e incide — administradora de condomínios/aluguéis não está de fora. Cessão de direitos (ex.: cessão de promessa de compra e venda) também entra. Confundir as operações leva a cobrar imposto que não é devido (ou deixar de cobrar o que é).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art26-condominios',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 26, §2º',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Condomínios: em regra NÃO são contribuintes',
    titulo: 'Condomínio só vira contribuinte em caso especial',
    explicacao_simples:
      'O condomínio, em regra, NÃO é contribuinte do IBS/CBS — as cotas dos condôminos não são receita tributável. Ele só entra no imposto se optar pelo regime regular ou se as cotas forem menos de 80% da receita total (ou seja, mais de 20% vindo de aluguel de lojas do prédio, antenas, publicidade etc.). Nesse caso, é obrigado a se registrar e emitir NFS-e simplificada (esclarecimento RFB/CGIBS de 27/11/2026).',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Analisar a receita anual de cada condomínio cliente: se aluguel de lojas/antenas/publicidade passa de 20% do total, o condomínio é obrigado — cadastrar, emitir NFS-e simplificada e apurar. Se as cotas somam 80% ou mais, segue sem IBS/CBS.',
    exemplo_numerico:
      'Condomínio com receita anual de R$ 500.000,00: R$ 450.000,00 de cotas (90%) e R$ 50.000,00 de aluguel de lojas do térreo (10%) — cotas ≥ 80%, NÃO é contribuinte. Se o aluguel de lojas subir para R$ 120.000,00 (24%), as cotas caem para 76% — passa a ser OBRIGADO a apurar IBS/CBS sobre a receita.',
    pontos_atencao:
      'O teste é anual e a receita muda — reavaliar a cada fechamento. Quando obrigatório, o esclarecimento RFB/CGIBS de 27/11/2026 aponta a NFS-e simplificada como documento do condomínio. A opção pelo regime regular é facultativa (quem opta, apura tudo) — analisar se vale a pena antes de optar.',
    norma_relacionada: '',
  },
  {
    chave: 'dec13194-permuta-torna-valores-estimados',
    lei: 'Decreto 13.194/2026',
    numero_artigo: 'Permuta e valores estimados',
    livro: 'Decreto 13.194/2026',
    bloco: 'Alterações no Regulamento da CBS',
    tema: 'Permuta de imóveis, "torna" e valores estimados',
    titulo: 'Permuta, torna e laudo/avaliação na incorporação',
    explicacao_simples:
      'O Decreto 13.194/2026 disciplinou a permuta de imóveis (inclusive com "torna" — a parte em dinheiro que equilibra a troca), o redutor de ajuste e a proporcionalização do fator de ajuste por área na incorporação e no parcelamento de solo, além do uso de valores estimados (avaliação/laudo) quando não há preço praticado.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Na incorporação/parcelamento com permuta de terreno (solo-proprietário), montar a planilha com o fator de ajuste proporcionalizado por área e registrar a base de avaliação usada — a apuração precisa amarrar o valor estimado (laudo/avaliação) ao documento da operação.',
    exemplo_numerico:
      'Permuta de terreno avaliado em R$ 2.000.000,00 por 20% das unidades do empreendimento (valor estimado das unidades R$ 10.000.000,00): a "torna" em dinheiro, se houver, entra como receita à parte; o fator de ajuste da incorporação é proporcionalizado pela área permutada — a base de IBS/CBS de cada etapa sai dessa composição, não do preço de tabela.',
    pontos_atencao:
      'Termo de mercado: o usuário chama de "laudo dos imóveis" — a palavra "laudo" NÃO está na norma; o que existe é a disciplina dos valores estimados (avaliação) e do redutor de ajuste. O laudo serve como suporte documental do valor estimado, mas o enquadramento legal é de valores estimados. Regras de proporcionalização por área exigem controle técnico por unidade — sem isso a apuração da incorporação fecha errada.',
    norma_relacionada: 'cbs-decreto-n-13-194-2026-altera-o-regulamento-da-cbs-2026',
  },
  {
    chave: 'dec13075-pf-contribuinte-cnpj-2027',
    lei: 'Decreto 12.955/2026',
    numero_artigo: 'PF contribuinte — CNPJ e documento fiscal (Decreto 13.075/2026)',
    livro: 'Decreto 13.075/2026',
    bloco: 'Locação de imóveis',
    tema: 'PF contribuinte: CNPJ e documento fiscal a partir de 01/01/2027',
    titulo: 'Locador PF enquadrado precisa de CNPJ em 2027',
    explicacao_simples:
      'A pessoa física que se torna contribuinte do IBS/CBS (4+ imóveis e receita acima do limite) precisa de CNPJ e passa a emitir documento fiscal a partir de 01/01/2027. O CNPJ NÃO transforma o locador em empresa: ele continua pessoa física para os demais efeitos, e o aluguel PF → PF segue no Carnê-Leão (o IBS/CBS não substitui o Imposto de Renda).',
    vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf'],
      regimes: [],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Para locadores PF que passam do enquadramento: abrir o CNPJ, cadastrar o regime de IBS/CBS e programar a emissão de documento fiscal desde 01/01/2027 — e avisar que o Carnê-Leão continua: IR sobre aluguel segue como está, o IBS/CBS vem por cima.',
    exemplo_numerico:
      'Locadora PF com 5 imóveis e receita de R$ 300.000,00/ano (acima do limite): a partir de 01/01/2027 emite documento fiscal por imóvel/aluguel com CNPJ próprio. No IR, os mesmos R$ 300.000,00 continuam no Carnê-Leão da PF — se o IBS/CBS do aluguel foi R$ 900,00 no mês, o IRPF segue calculado em separado.',
    pontos_atencao:
      'CNPJ de contribuinte IBS/CBS não muda a natureza da PF — não confundir com abertura de empresa (a PJ sempre apura, ver artigo arts. 21/263). Carnê-Leão e IBS/CBS convivem: um não substitui o outro. Prazo de 01/01/2027 vem do Decreto 13.075/2026 — conferir a ficha da norma quando existir.',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-art251-limites-atualizacao',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 251 (limites atualizados)',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Limite de R$ 240 mil atualizado pelo IPCA',
    titulo: 'O limite não é fixo: acompanha o IPCA',
    explicacao_simples:
      'O limite de receita anual que enquadra a PF locadora (R$ 240 mil) é atualizado anualmente pelo IPCA — a referência divulgada é de R$ 260,5 mil até outubro de 2026. Todo teste de enquadramento deve usar o valor vigente no ano, não o da lei original.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf'],
      regimes: [],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Manter tabela do limite vigente por ano e usar no teste de enquadramento dos locadores PF — na dúvida entre dois anos, usar o limite do ano da receita verificada.',
    exemplo_numerico:
      'Locador com receita de R$ 250.000,00 em 2026: pela tabela original (R$ 240 mil) estaria enquadrado; pela referência vigente até out/2026 (R$ 260,5 mil), NÃO está — o IPCA mudou o resultado do teste.',
    pontos_atencao:
      'A atualização é anual e retroage ao ano-calendário — usar sempre a referência mais recente divulgada. O mesmo teste vale para o enquadramento no próprio ano quando a receita estoura o limite em 20%+ com 4+ imóveis (ver artigo principal do art. 251).',
    norma_relacionada: '',
  },
  {
    chave: 'lc214-locacao-pf-pf-carnel-leao-lei',
    lei: 'LC 214/2025',
    numero_artigo: 'Locação PF → PF',
    livro: 'LC 214/2025',
    bloco: 'Locação de imóveis',
    tema: 'Aluguel PF para PF segue no Carnê-Leão',
    titulo: 'IBS/CBS não substitui o IR do aluguel',
    explicacao_simples:
      'Quando quem aluga e quem paga o aluguel são ambos pessoas físicas fora do enquadramento do art. 251, nada muda no IBS/CBS (não há incidência) e o IR continua no Carnê-Leão do locador — a reforma tributária do consumo não mexe no Imposto de Renda sobre a locação.',
    vigencia_anos: [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033],
    selos: {
      perfil: ['pf'],
      regimes: [],
      setores: ['imobiliario'],
    },
    na_pratica:
      'Comunicar aos clientes que a reforma NÃO reduz o IR do aluguel: PF fora do enquadramento segue lançando aluguéis no Carnê-Leão normalmente; o IBS/CBS só entra quando o art. 251 enquadrar o locador como contribuinte.',
    exemplo_numerico:
      'Proprietário com 2 imóveis alugados por R$ 4.000,00 cada (R$ 96.000,00/ano): não é contribuinte de IBS/CBS (menos de 4 imóveis) — segue recolhendo IRPF pelo Carnê-Leão sobre os R$ 96.000,00, sem qualquer obrigação nova de IBS/CBS.',
    pontos_atencao:
      'A mudança só acontece se o locador passar do enquadramento (4+ imóveis E receita acima do limite atualizado). Não antecipar emissão de documento fiscal para locação PF-PF fora do enquadramento — não há obrigação.',
    norma_relacionada: '',
  },
]

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('matriz_artigos')

    for (const a of ARTIGOS_IMOBILIARIO) {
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
    for (const a of ARTIGOS_IMOBILIARIO) {
      try {
        const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
        if (rec) app.delete(rec)
      } catch (_) {}
    }
  },
)
