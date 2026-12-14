// 0110 — LOTE 12 (ZFM e Áreas Livres, arts. 448 a 452 da LC 214/2025) — continuação da
// matriz artigo a artigo. Padrão das migrações de seed (0104/0106/0107/0108/0109):
// findFirstRecordByFilter + rec.set + app.save (getFirstListItem é API do client SDK —
// NÃO existe aqui). Idempotente: pula a chave existente; nunca sobrescreve conteúdo
// editado pelo usuário.
//
// VERIFICAÇÃO DE NÚMEROS (texto consolidado da LC 214/2025, redação LC 227/2026,
// conferido em 2026-12-15 nas fontes oficiais — normas.leg.br / planalto.gov.br):
//   Art. 448, caput: alíquota ZERO para bens industrializados DESTINADOS AO
//     INTERIOR da Zona Franca de Manaus e das Áreas de Livre Comércio (ALC) —
//     redação da LC 227/2026 estende expressamente a zero às ALC.
//   Art. 448, § 1º: ZFM e ALC NÃO integram o conceito de região não beneficiada
//     (Intrução Normativa RFB nº 81/2013) para efeito do crédito presumido —
//     a extensão desse crédito a saídas para ZFM/ALC vem da própria lei.
//   Arts. 445-447 (red. LC 227/2026): crédito presumido do regime ZFM/ALC —
//     art. 447, caput: alíquotas de 13,5% (destino = comércio) e 7,5% (destino =
//     indústria); art. 445, §§ 2º-4º: saldo de crédito presumido NÃO ABSORVIDO
//     pelos débitos é RESSARCÍVEL em dinheiro (na forma regulamentada).
//   Arts. 453 a 463 (Capítulo V, Título II): ALC — lista de municípios/bens,
//     condições e extensão do regime (regulamentação posterior).
// A faixa 448-452 DO BRIEFING corresponde ao bloco (art. 448 é o dispositivo-polo
// do capítulo ZFM/ALC na redação consolidada); a ALC propriamente dita segue nos
// arts. 453-463 — ambos registrados nas fichas com os números VERIFICADOS.
//
// Regulamentação: Decreto 12.955/2026 (CBS) e atos do Comitê Gestor do IBS (CGIBS) —
// listas de bens, comprovação de destino e formulários de ressarcimento dependem de
// regulamentação (sinalizado em pontos_atencao).

const CHAVE_FICHA_DEC12955 = 'cbs-decreto-n-12-955-2026-regulamento-da-cbs-2026'
const BLOCO = 'ZFM e Áreas Livres (Arts. 448 a 452)'
const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]
const NOTA_FONTES =
  'Numeração conferida em 2026-12-15 contra o texto consolidado da LC 214/2025 (redação da LC 227/2026) nas fontes oficiais (normas.leg.br, texto compilado): art. 448 caput (zero na ZFM/ALC), § 1º (ZFM/ALC fora do conceito de região não beneficiada), arts. 445-447 (crédito presumido 13,5%/7,5% + ressarcimento) e arts. 453-463 (ALC).'

const ARTIGOS_LOTE12_ZFM_ALC = [
  {
    chave: 'lc214-art448-zfm-panorama-bloco',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 448 (com arts. 445-447 e 453-463)',
    livro: 'Decreto 12.955/2026 (regulamento da CBS) e texto consolidado LC 214/2025',
    bloco: BLOCO,
    tema: 'Panorama ZFM/ALC no IBS/CBS: alíquota zero para bens industrializados destinados ao interior da ZFM e das ALC (art. 448, caput); ZFM/ALC não são região não beneficiada para crédito presumido (art. 448, § 1º); crédito presumido de 13,5%/7,5% com ressarcimento em dinheiro (arts. 445-447) — subsídio que compensa a distância dos mercados consumidores',
    titulo:
      'Zona Franca de Manaus e Áreas de Livre Comércio: alíquota zero dentro, crédito presumido para quem vende de fora',
    explicacao_simples:
      'A Zona Franca de Manaus ganhou duas vantagens no IBS/CBS. Primeira: bens industrializados cujo destino é o INTERIOR da ZFM (ou de uma Área de Livre Comércio) têm alíquota ZERO — o produto chega ao consumidor local sem IBS/CBS embutido. Segunda: quem vende PARA a ZFM a partir de fora (a indústria de São Paulo que fornece componentes, por exemplo) continua a ter um crédito presumido adicional, e o saldo que não conseguir abater vira dinheiro de volta. As duas pontas se explicam juntas: o objetivo é manter a produção em Manaus competitiva apesar da distância dos grandes mercados.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio'],
    },
    na_pratica:
      'Indústria instalada em Manaus: 1) separar no faturamento o DESTINO do bem (interior da ZFM x saída para outras praças); 2) nos bens com destino ao interior da ZFM, aplicar alíquota zero na nota; 3) ao comprar insumo de indústria fora da ZFM, conferir se o vendedor aplicou o crédito presumido do art. 447 e se o preço embutiu ou não o benefício; 4) indústria FORA da ZFM que vende para a ZFM: configurar o crédito presumido (alíquota do art. 447, conforme o adquirente seja comércio 13,5% ou indústria 7,5%) e acompanhar o saldo ressarcível; 5) ALC (arts. 453-463): mesmo desenho, com listas restritas de municípios/bens.',
    exemplo_numerico:
      'Em 2033 (alíquota de teste 26,5%): (a) indústria de Manaus vende notebook ao consumidor final de Manaus — IBS/CBS = R$ 0,00 (o mesmo notebook vendido em Belo Horizonte carregaria R$ 265,00 por unidade a mais de imposto); (b) indústria de São Paulo vende R$ 1.000.000,00 em componentes para indústria da ZFM — crédito presumido de 7,5% = R$ 75.000,00 (para comércio da ZFM, seria 13,5% = R$ 135.000,00); se o IBS/CBS a recolher no mês for R$ 30.000,00, os R$ 45.000,00 restantes viram pedido de RESSARCIMENTO em dinheiro (art. 445, §§ 2º-4º).',
    pontos_atencao:
      NOTA_FONTES +
      ' Depende de regulamentação do Comitê Gestor do IBS e de decreto: a LISTA de bens industrializados com alíquota zero (e exceções — bebidas alcoólicas, fumo, armas e demais vedados), o conceito operacional de "destinado ao interior da ZFM/ALC", a comprovação de destino e o formulário/prazo do ressarcimento. O benefício do crédito presumido exige cumprimento dos requisitos da lei — não é automático.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art448-caput-aliquota-zero-interior-zfm-alc',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 448, caput',
    livro: 'Decreto 12.955/2026 (regulamento da CBS) e texto consolidado LC 214/2025',
    bloco: BLOCO,
    tema: 'Art. 448, caput, da LC 214/2025 (red. LC 227/2026): alíquota ZERO de IBS/CBS para bens industrializados destinados ao interior da Zona Franca de Manaus e das Áreas de Livre Comércio — benefício no DESTINO (consumidor final localizado na área incentivada), não na origem da venda',
    titulo:
      'Alíquota zero na ZFM: bens industrializados destinados ao interior da Zona Franca e das ALC',
    explicacao_simples:
      'Quando uma empresa vende um produto industrializado e esse produto fica DENTRO da Zona Franca de Manaus (ou de uma Área de Livre Comércio), o IBS/CBS desse produto é ZERO. Não é redução, nem desconto: é zero mesmo. O objetivo é manter a indústria de Manaus competitiva, já que ela fica longe dos grandes centros consumidores. A redação consolidada (LC 227/2026) estende expressamente a zero às Áreas de Livre Comércio — praças menores da Amazônia Legal com benefícios parecidos.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio'],
    },
    na_pratica:
      '1) Parametrizar o cadastro de clientes por DESTINO da mercadoria (município localizado na ZFM ou em ALC); 2) na nota de venda com destino ao interior da ZFM/ALC, aplicar alíquota zero de IBS/CBS; 3) guardar a evidência de destino (conhecimento de transporte, endereço de entrega); 4) na venda do MESMO produto para fora da área incentivada, cobrar alíquota cheia — o benefício não acompanha a origem do vendedor; 5) revenda local: o adquirente dentro da ZFM não usa crédito do bem zerado (crédito zero na cadeia local).',
    exemplo_numerico:
      'Indústria de Manaus vende em 2033 (26,5% de teste) um notebook ao consumidor final de Manaus: IBS/CBS = R$ 0,00. O mesmo notebook vendido ao consumidor final de Curitiba: 1.000,00 × 26,5% = R$ 265,00 de IBS/CBS na nota. A diferença de R$ 265,00 por unidade é o benefício agindo no CONSUMIDOR FINAL localizado na área incentivada.',
    pontos_atencao:
      NOTA_FONTES +
      ' A LISTA de bens com alíquota zero (e as exceções — bebidas alcoólicas, fumo, armas e demais vedados) e o conceito de "destinado ao interior da ZFM/ALC" dependem de regulamentação do Comitê Gestor do IBS / decreto: sem lista publicada, parametrizar com cautela e revisar a cada atualização regulamentar.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art448-par1-zfm-nao-regiao-nao-beneficiada',
    lei: 'LC 214/2025',
    numero_artigo: 'Art. 448, § 1º',
    livro: 'Decreto 12.955/2026 (regulamento da CBS) e texto consolidado LC 214/2025',
    bloco: BLOCO,
    tema: 'Art. 448, § 1º, da LC 214/2025: para efeito do regime do crédito presumido (arts. 445-447), a ZFM e as ALC NÃO integram o conceito de região não beneficiada (IN RFB nº 81/2013) — vendas para ZFM/ALC seguem a regra ESPECÍFICA do regime, não a regra geral da região não beneficiada',
    titulo: 'ZFM não é "região não beneficiada" para efeito do crédito presumido (art. 448, § 1º)',
    explicacao_simples:
      'O crédito presumido da Reforma existe, em regra, para compensar vendas para regiões sem benefício fiscal (o "Norte" do Brasil, no jargão). A Zona Franca de Manaus e as Áreas de Livre Comércio, apesar de estarem geograficamente no Norte, NÃO são esse "Norte" para efeito do crédito: elas têm o próprio regime (alíquota zero + crédito presumido com alíquotas próprias). Ou seja: quem vende para a ZFM não aplica a regra genérica de região não beneficiada — aplica a regra específica do regime ZFM/ALC.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio'],
    },
    na_pratica:
      "1) Não aplicar ao destino 'ZFM/ALC' a parametrização genérica de região não beneficiada (que puxaria crédito presumido pela regra comum); 2) para vendas à ZFM/ALC, usar exclusivamente a regra específica (art. 448, caput + arts. 445-447); 3) revisar a parametrização de destinos no sistema para ter ZFM/ALC como categoria SEPARADA de 'região não beneficiada'; 4) auditar notas históricas que tenham usado a regra genérica para a ZFM.",
    exemplo_numerico:
      'Indústria de São Paulo vende R$ 1.000.000,00 de insumos em 2033 (26,5% de teste): (a) para cliente na ZFM: crédito presumido do REGIME ZFM à alíquota do art. 447 (13,5% comércio / 7,5% indústria) = R$ 135.000,00 ou R$ 75.000,00; (b) para cliente em região NÃO BENEFICIADA (fora da ZFM/ALC): crédito presumido pela regra geral — mecanismo parecido, mas a FONTE da regra e o tratamento documental são diferentes.',
    pontos_atencao:
      NOTA_FONTES +
      ' O desenho operacional (qual regra se aplica, quando o crédito se materializa, como se comprova o destino) depende de regulamentação do Comitê Gestor do IBS e do Decreto 12.955/2026: conferir o regulamento da CBS em vigor na data da operação antes de parametrizar.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art445-447-credito-presumido-zfm-ressarcimento',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 445, §§ 2º-4º, e 447',
    livro: 'Decreto 12.955/2026 (regulamento da CBS) e texto consolidado LC 214/2025',
    bloco: BLOCO,
    tema: 'Arts. 445-447 da LC 214/2025 (red. LC 227/2026): crédito presumido para desonerar a aquisição de bens com destino à ZFM/ALC — art. 447, caput: alíquotas de 13,5% (adquirente comércio) e 7,5% (adquirente indústria); art. 445, §§ 2º-4º: saldo de crédito presumido NÃO ABSORVIDO pelos débitos do período é RESSARCÍVEL em dinheiro, na forma regulamentada',
    titulo:
      'Crédito presumido da ZFM: 13,5% (comércio) e 7,5% (indústria), com ressarcimento em dinheiro',
    explicacao_simples:
      'Para compensar a distância da Zona Franca, quem vende PARA a ZFM ganha um desconto fiscal embutido no preço: um crédito presumido de 13,5% (quando o comprador é comércio) ou 7,5% (quando o comprador é indústria). E, se o vendedor não tiver imposto suficiente para abater esse crédito, ele recebe o dinheiro de volta — não é só "guardar para depois". É a forma da Reforma de manter o incentivo à ZFM sem perder a transparência da cobrança.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio'],
    },
    na_pratica:
      "1) Mapear clientes ZFM por tipo de adquirente (comércio x indústria) — a alíquota do crédito presumido depende disso; 2) contabilizar o crédito presumido em conta própria (não misturar com crédito 'comum'); 3) apurar mensalmente o saldo não absorvido e protocolizar o pedido de ressarcimento na janela regulamentar; 4) revisar a precificação: o benefício é do DESTINO (a ZFM), não do vendedor — negociar o repasse com o cliente; 5) acompanhar a execução orçamentária do ressarcimento (limites anuais podem atrasar o pagamento).",
    exemplo_numerico:
      'Indústria de São Paulo vende em 2033 (26,5% de teste) R$ 1.000.000,00 de componentes para indústria da ZFM: crédito presumido = 1.000.000 × 7,5% = R$ 75.000,00. Se no mês o IBS/CBS a recolher for R$ 30.000,00, sobram R$ 45.000,00 de crédito presumido que viram PEDIDO DE RESSARCIMENTO em dinheiro (art. 445, §§ 2º-4º). Para venda ao comércio da ZFM, o crédito seria 1.000.000 × 13,5% = R$ 135.000,00.',
    pontos_atencao:
      NOTA_FONTES +
      ' Depende de regulamentação do Comitê Gestor do IBS e de decreto: forma e prazo do pedido de ressarcimento, comprovação de destino, eventuais tetos orçamentários anuais e o controle de que o crédito não está sendo usado duas vezes (crédito comum + presumido). O Decreto 12.955/2026 regulamenta a CBS no que se aplica ao crédito presumido da ZFM.',
    norma_relacionada: CHAVE_FICHA_DEC12955,
  },
  {
    chave: 'lc214-art453-463-areas-livre-comercio',
    lei: 'LC 214/2025',
    numero_artigo: 'Arts. 453 a 463',
    livro: 'Decreto 12.955/2026 (regulamento da CBS) e texto consolidado LC 214/2025',
    bloco: BLOCO,
    tema: 'Arts. 453 a 463 da LC 214/2025 (red. LC 227/2026) — Capítulo V do Título II: o regime de alíquota zero/crédito presumido da ZFM se estende às Áreas de Livre Comércio (municípios da Amazônia Legal com benefícios desde a Lei nº 9.964/2000), com lista de bens e condições próprias — benefício dirigido ao interior dessas áreas, mesmo desenho de crédito presumido/ressarcimento do bloco ZFM',
    titulo:
      'Áreas de Livre Comércio: a extensão do regime da ZFM para praças da Amazônia (arts. 453 a 463)',
    explicacao_simples:
      'As Áreas de Livre Comércio são cidades menores da Amazônia Legal que, como a Zona Franca de Manaus, têm vantagens fiscais para atrair comércio e indústria. Na Reforma, elas recebem tratamento parecido com o da ZFM: bens industrializados com destino ao interior da área podem ter alíquota zero, e o vendedor fora da área pode usar crédito presumido. A diferença é que a lista de bens e as condições são mais restritas do que na ZFM.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj'],
      regimes: ['lucro_real', 'lucro_presumido'],
      setores: ['industria', 'comercio'],
    },
    na_pratica:
      '1) Identificar clientes/destinos dentro de ALC (lista de municípios em ato específico); 2) bens com destino ao interior da ALC: avaliar alíquota zero pela mesma lógica da ZFM, respeitando a lista restrita; 3) vendedor fora da ALC: crédito presumido pela alíquota do art. 447 (13,5% comércio / 7,5% indústria) quando aplicável, com ressarcimento pelo art. 445; 4) revisar o cadastro de destinos para não confundir ALC com região não beneficiada (mesmo cuidado do art. 448, § 1º); 5) guardar evidência de entrega no interior da ALC.',
    exemplo_numerico:
      'Comércio de Tabatinga (ALC) compra em 2033 (26,5% de teste) R$ 200.000,00 em refrigeradores de indústria do Sul: crédito presumido do vendedor = 200.000 × 13,5% = R$ 27.000,00, ressarcível em dinheiro se não houver débito suficiente (art. 445, §§ 2º-4º). No destino (interior da ALC), o refrigerador vendido ao consumidor final local tem alíquota ZERO: IBS/CBS = R$ 0,00 na nota local.',
    pontos_atencao:
      NOTA_FONTES +
      ' Depende de regulamentação do Comitê Gestor do IBS e de decreto: LISTA de municípios/bens por ALC, limites de valor por operação, requisitos de comprovação de destino e cronograma de ressarcimento. Parte das ALC tem regras transitórias — conferir o capítulo de disposições transitórias da LC 214/2025 e o regulamento em vigor na data da operação.',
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

    for (const a of ARTIGOS_LOTE12_ZFM_ALC) {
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
      for (const a of ARTIGOS_LOTE12_ZFM_ALC) {
        try {
          const rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
  },
)
