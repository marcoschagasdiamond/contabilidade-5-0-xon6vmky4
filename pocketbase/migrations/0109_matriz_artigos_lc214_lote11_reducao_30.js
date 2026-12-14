// 0109 — LOTE 11 (Capítulo II do Título IV — REDUÇÃO DE 30%, art. 127 da LC 214/2025) —
// o bloco que faltava entre as duas pontes: o Lote 9 (arts. 128-142, redução de 60%) e o
// Lote 10 (arts. 143-160, Capítulo IV — redução a ZERO) citavam o art. 127 sem ficha própria.
//
// Redação verificada nas fontes oficiais (texto compilado com LC 227/2026; normas.leg.br):
// o art. 127 reduz em 30% as alíquotas do IBS/CBS sobre a prestação de serviços de 18
// profissões intelectuais com conselho de classe (administradores a técnicos agrícolas).
// O § 1º estende o benefício à PJ de sócios habilitados com 5 requisitos cumulativos;
// o § 2º afasta impedimentos (natureza jurídica, união de profissões, forma de distribuição
// de lucros); o § 3º faz exceção para educação física PJ (não herda o § 1º/§ 2º).
// Importante: NÃO há lista de bens/serviços em anexo no art. 127 — o critério é QUEM presta
// (profissional com conselho) e a vinculação do serviço à habilitação.
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem é API do
// client SDK — NÃO existe em migrações). Idempotente: pula a chave existente.

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const BLOCO_LOTE11 = 'Redução de 30% (Art. 127)'

const ARTIGOS_LOTE11_REDUCAO_30 = [
  {
    chave: 'lc214-art127-reducao-30-hipotese-geral',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 127',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE11,
    tema: 'Hipótese geral da redução de 30%: prestação de serviços por profissionais que exercem atividade intelectual de natureza científica, literária ou artística, submetidos à fiscalização por conselho profissional — rol de 18 profissões (administradores a técnicos agrícolas)',
    titulo: 'Redução de 30%: serviço de profissional com conselho de classe paga 70% da alíquota',
    explicacao_simples:
      'Serviços prestados por uma lista de 18 profissões intelectuais — administradores, advogados, arquitetos e urbanistas, assistentes sociais, bibliotecários, biólogos, contabilistas, economistas, economistas domésticos, profissionais de educação física, engenheiros e agrônomos, estatísticos, médicos veterinários e zootecnistas, museólogos, químicos, profissionais de relações públicas, técnicos industriais e técnicos agrícolas — têm alíquota do IBS/CBS reduzida em 30%: paga-se 70% da alíquota cheia. Três condições fazem parte da regra: a atividade é intelectual (científica, literária ou artística) e o profissional é fiscalizado por conselho de classe. ATENÇÃO ao mapa das três faixas: esta é a faixa do 30% — a família de 60% está nos arts. 128-142 e a redução a ZERO nos arts. 143-160 (Lotes 9 e 10).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['servicos'],
    },
    na_pratica:
      'Profissional autônomo ou escritório do rol (advocacia, contabilidade, engenharia, arquitetura…): identificar no cadastro quais receitas vêm de serviço vinculado à habilitação do profissional e parametrizar a alíquota efetiva (70% da cheia) por item de serviço. Profissional PJ que também vende produto ou serviço de terceiro: segregar — a redução cobre só o serviço da profissão. Exemplo: honorário de R$ 10.000,00 em 2033 embute 10.000 × 18,55% = R$ 1.855,00; na cheia seriam R$ 2.650,00 — economia de R$ 795,00 por nota.',
    exemplo_numerico:
      'Escritório de advocacia fatura em 2033 R$ 1.000.000,00 em serviços do art. 127: IBS/CBS = 1.000.000 × 70% × 26,5% = R$ 185.500,00 (contra R$ 265.000,00 na cheia — economia de R$ 79.500,00). Se o mesmo escritório tiver R$ 200.000,00 de receita de curso comercial sem vínculo com a habilitação, esse pedaço sai cheio (26,5%): total = 185.500,00 + 200.000 × 26,5% = R$ 238.500,00. Percentuais ilustrativos (alíquota de teste 26,5% em 2033; na transição 2026-2032 o percentual é menor).',
    pontos_atencao:
      'O rol de 18 profissões é TAXATIVO — profissão fora dele não herda o benefício pelo caput (conferir se cabe em outra família: serviço de saúde/educação está nos arts. 128-130, Lote 9). A exigência de conselho profissional e o que conta como "atividade intelectual" seguem a redação consolidada — conferir o texto vigente antes de parecer definitivo. Comparação com o art. 141 (Lote 9: profissionais liberais com redução de 60%): o texto e os critérios das duas fichas divergem na fonte — validar caso a caso qual família ampara cada serviço. Sem lista de NBS anexa para este artigo; a definição de serviço vinculado à habilitação pode ser detalhada por ato regulamentar.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art127-par1-2-sociedades-profissionais',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 127, §§ 1º e 2º',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE11,
    tema: 'Quem pode usar a redução de 30%: pessoa física com serviço vinculado à habilitação e pessoa jurídica de profissionais (5 requisitos cumulativos: sócios habilitados, sem sócio PJ, sem ser sócia de outra PJ, sem atividade diversa, serviço-fim prestado pelos sócios) — o § 2º afasta impedimentos (natureza jurídica, união de profissões, forma de distribuição de lucros)',
    titulo: 'Escritório de profissionais: a redução de 30% vale para a PJ com 5 requisitos',
    explicacao_simples:
      'A redução de 30% não é só do profissional sozinho. Pessoa física usa o benefício quando o serviço prestado está vinculado à habilitação dela. Pessoa jurídica usa quando cumpre 5 requisitos ao mesmo tempo: (a) os sócios têm habilitação ligada ao objeto da sociedade e são fiscalizados por conselho; (b) não tem pessoa jurídica como sócia; (c) não é sócia de outra pessoa jurídica; (d) não exerce atividade diferente das habilitações dos sócios; (e) o serviço principal é prestado diretamente pelos sócios — auxiliares e colaboradores podem ajudar, mas não substituir. O § 2º tranquiliza: o tipo de sociedade (LTDA, SLU etc.), a união de profissões diferentes do rol (cada sócio atuando na sua) e a forma de distribuir lucros NÃO tiram o benefício.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos'],
    },
    na_pratica:
      'Escritório PJ: montar o dossiê do enquadramento — contratos sociais, registros nos conselhos de cada sócio, quadro de quem presta o serviço-fim — e revisar a cada entrada/saída de sócio (a condição (b) e (c) quebra com um sócio PJ novo). Sociedade multiprofissional (advogado + contador + engenheiro no mesmo CNPJ): vale, desde que cada sócio atue na sua habilitação. Profissional PF (autônomo): conferir que a nota descreve serviço da própria habilitação — o benefício não cobre renda de atividade paralela fora do rol. Exemplo: sociedade de contabilistas com sócio PJ investidor NOVA entra na sociedade perde o benefício — a admissão de sócio PJ viola a exigência (b).',
    exemplo_numerico:
      'Sociedade de 3 engenheiros fatura em 2033 R$ 2.000.000,00 em projetos (serviço-fim prestado pelos sócios): IBS/CBS = 2.000.000 × 70% × 26,5% = R$ 371.000,00 (contra R$ 530.000,00 na cheia). Se contratar outro escritório como sócio para captar obras, a sociedade deixa de cumprir a exigência (b) — o benefício cai e o mesmo faturamento passaria a R$ 530.000,00: um risco de R$ 159.000,00/ano. Percentuais ilustrativos (26,5% de teste em 2033).',
    pontos_atencao:
      'Os 5 requisitos são CUMULATIVOS — faltar UM derruba o benefício da PJ inteira; o mais sensível na prática é o (e) (serviço prestado "diretamente pelos sócios" — a fronteira com auxiliares/colaboradores e com equipes terceirizadas depende de interpretação e pode ser detalhada em regulamento). A exigência (c) (não ser sócia de outra PJ) impacta holdings e grupos: validar a estrutura antes. Como o fisco prova quem prestou o serviço depende de regulamentação/obrigações acessórias. Conferir a redação consolidada (LC 227/2026) antes de parecer definitivo. Percentuais assumem 2033.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art127-par3-educacao-fisica-pj',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 127, § 3º',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE11,
    tema: 'Exceção da educação física: os §§ 1º e 2º (extensão a PF e a PJ de profissionais) NÃO se aplicam à profissão de educação física quando o serviço é prestado por pessoa jurídica — o benefício PJ exige algo além da fiscalização por conselho',
    titulo: 'Educação física: PJ não herda a extensão da redução de 30%',
    explicacao_simples:
      'Dentro do art. 127 há uma exceção: a profissão de educação física (inciso X do rol) não entra na regra que estende a redução de 30% a pessoa física e a pessoa jurídica dos §§ 1º e 2º. Na prática, o acadêmico de musculação, o personal trainer e a escola/espaço de atividade física explorados por PJ não usam automaticamente a extensão do benefício — o texto ressalva essa profissão, ainda que a atividade seja fiscalizada por conselho (CREF). O profissional como pessoa física e as demais 17 profissões seguem a regra geral do § 1º.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['servicos'],
    },
    na_pratica:
      'Rede de academias e espaços de atividade física (PJ): NÃO parametrizar a redução de 30% com base no §§ 1º/2º — avaliar o tratamento do serviço no restante da lei (ex.: a família de 60% do Lote 9 cobre educação; conferir o enquadramento correto antes de precificar). Personal trainer PF: pode usar a regra geral do § 1º, serviço vinculado à habilitação. Em qualquer caso, segregar a receita de atividade física da receita de outros serviços da mesma empresa. Exemplo: academia PJ que faturaria R$ 500.000,00 em 2033 não aplica 18,55% por conta própria: avaliar enquadramento alternativo (10,6% se couber na família de 60%) ou cheio (26,5%) — a diferença entre os cenários supera R$ 39.750,00 no ano.',
    exemplo_numerico:
      'PJ do ramo de educação física fatura em 2033 R$ 500.000,00: pelo § 3º, a extensão dos §§ 1º/2º não serve — cenários: (a) serviço enquadrado na família de 60% (Lote 9): 500.000 × 10,6% = R$ 53.000,00; (b) sem enquadramento: 500.000 × 26,5% = R$ 132.500,00. Assumir 18,55% sem base legal custaria a diferença entre o cenário correto e o benefício indevido. Personal trainer PF com R$ 120.000,00/ano (§ 1º): 120.000 × 18,55% = R$ 22.260,00. Percentuais ilustrativos (26,5% de teste em 2033).',
    pontos_atencao:
      'A leitura do § 3º ("não se aplicam os §§ 1º e 2º... desde que submetida à fiscalização de conselho profissional") exige conferência no texto consolidado: a ressalva atinge a PJ de educação física e deixa a PF na regra geral — validar o alcance exato antes de parecer. O enquadramento alternativo do serviço de academia/pilates/treino na família de 60% (Lote 9) e na lista de NBS correspondente é o ponto que define a alíquota real — decidir por ficha, não por analogia. Percentuais assumem 2033; recalcular na transição.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art127-checklist-reducao-30',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 127 a 160',
    livro: 'LC 214/2025',
    bloco: BLOCO_LOTE11,
    tema: 'Checklist do bloco Redução de 30% + MAPA COMPLETO das três faixas de redução da LC 214/2025: zero (arts. 143-160) × 30% (art. 127) × 60% (arts. 128-142) — quem é quem, crédito do adquirente e regra do mais benéfico (art. 7º-A da LC 227/2026)',
    titulo: 'Checklist: o mapa definitivo das três faixas — zero × 30% × 60%',
    explicacao_simples:
      'Para não confundir mais as faixas da LC 214/2025: REDUÇÃO DE 30% (art. 127, Lote 11) — serviço de 18 profissões intelectuais com conselho de classe; paga 70% da alíquota (em 2033, 18,55%); critério é QUEM presta, sem lista de produtos. REDUÇÃO DE 60% (arts. 128-142, Lote 9) — educação, saúde, medicamentos e dispositivos, mobilidade/acessibilidade, cesta estendida, hortícolas, insumos agro, cultos, inclusão social, profissionais liberais/acadêmicos, transporte urbano; paga 40% (10,6% em 2033); critério é O QUE é vendido, com listas em anexo. REDUÇÃO A ZERO (arts. 143-160, Capítulo IV, Lote 10) — os 8 grupos essenciais (dispositivos médicos, acessibilidade, medicamentos por finalidade terapêutica, saúde menstrual, hortícolas/frutas/ovos, automóveis PCD/TEA e táxi, ICT sem fins lucrativos) e reabilitação urbana (60%/80%); ninguém cobra imposto, e o comprador não credita. Passo a passo do enquadramento: (1) o item está na hipótese de ZERO? (2) se não, na família de 60%? (3) se não, no 30% do art. 127? (4) há duas hipóteses concorrentes? — prevalece a MAIS benéfica (art. 7º-A da LC 227/2026).',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      'Rodar por cliente: 1) classificar cada produto/serviço por código NBS/NCM e marcar o tratamento (zero, 60%, 30%, cheio); 2) para o 30%, confirmar QUEM presta (profissão do rol + conselho + habilitação; PJ: os 5 requisitos dos §§ 1º/2º) — é a única faixa que depende do prestador, não da lista; 3) calcular a alíquota efetiva por ano da transição (30% de 1% a 26,5% = 0,7% a 18,55%); 4) verificar o crédito do adquirente: compra a ZERO não gera crédito; compra a 30% ou 60% credita sobre a alíquota efetiva paga; 5) em concorrência de hipóteses, aplicar a mais benéfica; 6) documentar o enquadramento (dossiê da PJ de profissionais, listas do cliente) e revisar a cada atualização do Comitê Gestor.',
    exemplo_numerico:
      'Portfólio em 2033 (26,5% de teste): escritório de advocacia (30% → 18,55%: R$ 1.000.000 embute R$ 185.500,00), escola (60% → 10,6%: R$ 1.000.000 embute R$ 106.000,00), farmácia com insulina (zero: R$ 0,00) e indústria sem benefício (26,5%: R$ 265.000,00 por milhão). Mesmo valor de venda, quatro tratamentos: é exatamente essa confusão de faixas que o mapa desarma. Na transição 2026-2032 recalcular tudo com a alíquota anual de teste.',
    pontos_atencao:
      'Este registro é guia prático, não norma nova: as regras são as do art. 127 e dos arts. 128-163. Tudo que depende de regulamentação: as LISTAS em anexo das famílias de 60% e de zero (NCM/NBS), a comprovação da finalidade terapêutica dos medicamentos, os requisitos das PJ de profissionais do art. 127 (dossiê e obrigações acessórias), o crédito do adquirente em cada faixa e a regulamentação da reabilitação urbana. A regra de não cumulação (art. 7º-A da LC 227/2026 — prevalece o tratamento mais benéfico, salvo previsão expressa) governa os cruzamentos entre faixas. Conferir a redação consolidada antes de parecer definitivo. Percentuais assumem 2033.',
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

    for (const a of ARTIGOS_LOTE11_REDUCAO_30) {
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
      for (const a of ARTIGOS_LOTE11_REDUCAO_30) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
