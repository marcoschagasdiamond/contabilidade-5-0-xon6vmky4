// 0115 — EC 143/2026 (Emenda Constitucional promulgada em 11/12/2026, publicada
// 13/12/2026) — Parte 1 da feature:
//  (a) adiciona 'EC 143/2026' ao enum fechado do campo `lei` da coleção
//      matriz_artigos (precedente: 'Decreto 13.075/2026' era inválido — valores
//      novos só entram por migração);
//  (b) semeia 2 fichas de contexto na matriz_artigos sob lei 'EC 143/2026':
//      gatilho automático de ajuste fiscal (dívida/PIB → contenção de despesa
//      primária) e corte de até 20% em benefícios tributários de lei ordinária;
//  (c) semeia a ficha institucional da norma em radar_normas_fichas (0090), com
//      chave derivada pela MESMA derivarChaveNorma usada na /legislacao — a
//      ficha detalhada abre com comentário (o que mudou / impacto por setor /
//      orientações) e comparativo antes/depois, com ALERTA DE RISCO do corte
//      de 20% acionado pelo gatilho fiscal.
// Os demais temas da EC 143 (Cide digital, precatórios, Conselho de Governança
// Fiscal) ficam para a parte 2.
//
// Padrão do projeto: findFirstRecordByFilter + rec.set + app.save (getFirstListItem
// é API do client SDK — NÃO existe em migrações). Idempotente: enum só entra se
// faltar; ficha só nasce se a chave não existir.
//
// NOTA de convenção: 'EC 143/2026' é a grafia do valor do enum (mesma família de
// 'LC 214/2025'). A API de Normas do Senado usa sigla própria (precedente: "LCP"
// para Lei Complementar) — aqui o valor é do nosso enum, não da API do Senado.

const CHAVE_FICHA_RADAR = 'geral-emenda-constitucional-n-143-2026-2026'

const TODOS_ANOS = [2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033]

const BLOCO_EC143 = 'EC 143/2026 — Ajuste Fiscal e Benefícios'

const FICHAS_MATRIZ = [
  {
    chave: 'ec143-gatilho-ajuste-fiscal',
    lei: 'EC 143/2026',
    numero_artigo: 'Gatilho fiscal (dívida/PIB)',
    livro: 'EC 143/2026',
    bloco: BLOCO_EC143,
    tema: 'Gatilho automático de ajuste fiscal: quando a relação dívida/PIB sobe, dispara-se contenção de despesa primária — mecanismo de regra fiscal permanente que independe de nova lei ou negociação política para ser acionado',
    titulo: 'Gatilho automático de ajuste fiscal: dívida/PIB subiu, travas acionam',
    explicacao_simples:
      'A EC 143/2026 institui um gatilho automático de ajuste fiscal: se a relação dívida/PIB sobe, a contenção de despesa primária é acionada sem precisar de nova votação — é uma regra de defesa automática das contas públicas. Para o contribuinte, o efeito indireto é o mais importante: o mesmo gatilho que trava a despesa é o que ativa o corte de benefícios tributários (ver ficha "Corte de até 20%"). Ou seja, a saúde da dívida deixa de ser pano de fundo e vira variável operacional do planejamento tributário: acompanhá-la passa a ser parte da rotina de quem depende de qualquer benefício fiscal de lei ordinária.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      '1) Acompanhar o indicador dívida/PIB nos relatórios fiscais oficiais (anexo de trimestralização/Fiscal Trackers) — é ele o sinal do gatilho. 2) Para cada cliente, mapear quais benefícios tributários de LEI ORDINÁRIA a empresa usa hoje (créditos presumidos, reduções de base, isenções concedidas por lei federal ordinária, regimes especiais) — esses são os expostos ao corte de até 20% quando o gatilho disparar. 3) Estressar o preço/margem: simular a apuração com os benefícios reduzidos em 20% e medir o impacto no caixa. 4) Não contar com benefício em risco como receita permanente no orçamento de médio prazo.',
    exemplo_numerico:
      'Indústria com economia fiscal de R$ 1.000.000,00/ano em benefícios de lei ordinária (ex.: crédito presumido/setorial): se o gatilho fiscal for ativado e o corte de até 20% incidir, a economia cai para até R$ 800.000,00 — aumento de até R$ 200.000,00/ano na carga. Numa empresa com margem de 8%, isso equivale a perder o resultado de R$ 2.500.000,00 de venda. Valores ilustrativos: o percentual exato e a forma de cálculo do corte dependem da regulamentação.',
    pontos_atencao:
      'A EC fixa o MECANISMO (gatilho por dívida/PIB + contenção de despesa primária); os detalhes de aferição do indicador, a duração da contenção e o cálculo do corte dependem de regulamentação — conferir o texto vigente e os atos posteriores antes de parecer definitivo. Benefícios CONSTITUCIONAIS não são atingidos (ver ficha do corte de 20%). Não há artigos citados nesta ficha de propósito: o alcance exato de cada dispositivo deve ser confirmado no texto consolidado da EC 143/2026 (Planalto) — sem inventar numeração.',
    norma_relacionada: CHAVE_FICHA_RADAR,
  },
  {
    chave: 'ec143-corte-20-beneficios',
    lei: 'EC 143/2026',
    numero_artigo: 'Redução de benefícios tributários (até 20%)',
    livro: 'EC 143/2026',
    bloco: BLOCO_EC143,
    tema: 'Corte de até 20% em benefícios tributários ativado pelo gatilho fiscal: benefícios de lei ORDINÁRIA ficam em risco; benefícios CONSTITUCIONAIS (Zona Franca de Manaus e as reduções da própria LC 214/2025) ficam ressalvados',
    titulo: 'Corte de até 20% nos benefícios tributários: quem está seguro e quem está exposto',
    explicacao_simples:
      'A EC 143/2026 autoriza a redução de ATÉ 20% em benefícios tributários quando o gatilho fiscal (dívida/PIB) for acionado. A divisão que importa: (1) benefícios previstos em LEI ORDINÁRIA — créditos presumidos, reduções, isenções e regimes especiais criados por lei federal comum — ficam em risco e podem ser cortados em até 20%; (2) benefícios de PATAMAR CONSTITUCIONAL ficam ressalvados: a Zona Franca de Manaus e as reduções previstas na própria LC 214/2025 (ex.: reduções de 60% e 30% do IBS/CBS, cesta básica) não são alcançadas pelo corte. Na prática, todo benefício que o cliente usa por lei ordinária precisa ser tratado como "sujeito a revisão" no planejamento, e o enquadramento na LC 214/2025 vira escudo.',
    vigencia_anos: TODOS_ANOS,
    selos: {
      perfil: ['pj', 'pf', 'simples', 'mei'],
      regimes: ['lucro_real', 'lucro_presumido', 'simples', 'mei'],
      setores: ['comercio', 'industria', 'servicos', 'agro', 'imobiliario', 'transporte'],
    },
    na_pratica:
      '1) Inventariar os benefícios da empresa e classificar cada um pela HIERARQUIA da fonte: constitucional/EC (seguro), LC 214/2025 (seguro), lei ordinária (exposto, até -20%). 2) Para os expostos, montar o pior cenário: apuração com o benefício reduzido em 20% e revisão de preço/margem. 3) Verificar se há enquadramento equivalente em norma de nível superior (ex.: redução da LC 214/2025 que substitua benefício de lei ordinária) — migrar de fonte frágil para fonte blindada quando possível. 4) Monitorar o gatilho fiscal: o corte não é automático por si, é ativado pelo gatilho — a janela de ajuste é entre o sinal da dívida/PIB e o ato que efetiva o corte.',
    exemplo_numerico:
      'Distribuidora com dois benefícios: (a) redução de 60% do IBS/CBS por enquadramento na LC 214/2025 (cesta estendida) — blindada, ressalvada pela EC 143/2026; (b) crédito presumido federal de R$ 400.000,00/ano concedido por lei ordinária — exposto. Com o gatilho ativado e corte de 20%: economia cai para R$ 320.000,00 — custo adicional de até R$ 80.000,00/ano. Cenário de setor exposto tipo ZFM: empresas da Zona Franca de Manaus não são alcançadas (benefício constitucional ressalvado). Valores ilustrativos; o percentual final do corte depende da regulamentação.',
    pontos_atencao:
      'O teto é "até 20%" — não significa corte automático de 20% em tudo: a extensão exata por benefício depende do ato que efetivar o corte e da regulamentação. A ressalva dos benefícios constitucionais (ZFM e reduções da própria LC 214/2025) é a proteção central — confirmar caso a caso se o benefício que o cliente usa decorre da LC 214/2025 ou de lei ordinária anterior (legislação esparsa de PIS/Cofins/IPI, por exemplo, é a zona de risco). Benefícios estaduais/municipais (ICMS/ISS) não são o objeto deste corte federal — não confundir os planos. Conferir o texto consolidado da EC 143/2026 antes de parecer definitivo.',
    norma_relacionada: CHAVE_FICHA_RADAR,
  },
]

const COMENTARIO_EC143 = `O QUE MUDOU — Emenda Constitucional nº 143/2026 (promulgada em 11/12/2026, publicada em 13/12/2026):
A EC 143/2026 introduz um pacote de ajuste fiscal com gatilho automático: quando a relação dívida/PIB sobe, dispara-se contenção de despesa primária sem nova votação. O ponto de maior risco tributário: o mesmo gatilho autoriza a REDUÇÃO DE ATÉ 20% em benefícios tributários de lei ordinária — benefícios de patamar constitucional ficam ressalvados (Zona Franca de Manaus e as reduções da própria LC 214/2025). Outros pontos: criação da Cide sobre serviços digitais de grandes empresas; novo regime de precatórios, com câmara de conciliação no CNJ, descontos negociáveis e compensação de dívidas de estados e municípios; manutenção do IPI até que o Imposto Seletivo entre em operação; e instituição do Conselho de Governança Fiscal.
ALERTA DE RISCO: empresas que dependem de benefícios tributários de LEI ORDINÁRIA devem tratá-los como "sujeitos a corte de até 20%" ativável pelo gatilho dívida/PIB — revisar inventário de benefícios, pior cenário de margem e blindagem via enquadramento na LC 214/2025.

IMPACTO POR SETOR:
• Indústria: benefícios setoriais de lei ordinária (créditos presumidos, regimes especiais) são a zona de risco; ZFM permanece ressalvada por ser constitucional. IPI mantido até o IS entrar — revisar cronograma de crédito.
• Comércio: reduções da LC 214/2025 (cesta, 60%/30%) blindadas; benefícios federais de lei esparsa sobre PIS/Cofins em risco de corte de até 20%.
• Serviços: atenções para Cide sobre serviços digitais de grandes empresas e para a contenção de despesa primária em contratos públicos.
• Estados e municípios: novo regime de precatórios (câmara de conciliação no CNJ, descontos negociáveis) abre espaço para compensação de dívidas — relevante para créditos da União/contribuinte em disputa.

ORIENTAÇÕES DE AJUSTE:
1. Inventariar TODOS os benefícios em uso por cliente e classificar pela fonte: constitucional/LC 214 (blindado) x lei ordinária (exposto, até -20%).
2. Simular o pior cenário (benefício -20%) por cliente e revisar precificação/margem de contratos de médio prazo.
3. Monitorar o indicador dívida/PIB — é o sinal que ativa o gatilho; a janela de ajuste é entre o sinal e o ato que efetiva o corte.
4. Acompanhar a regulamentação posterior (Cide digital, conselho de governança, câmara de precatórios) antes de qualquer decisão definitiva — fontes: texto no Planalto e cobertura da Agência Senado.`

const REGRA_ANTIGA = `ANTES (EC 132/2023 + LC 214/2025, sem gatilho fiscal):
• Benefícios tributários de lei ordinária valiam até revogação/revisão legislativa comum — sem mecanismo automático de corte.
• Sem gatilho por dívida/PIB: ajuste fiscal dependia de decisão política a cada rodada.
• IPI em extinção programada na transição do IBS/CBS.
• Sem Cide sobre serviços digitais.
• Precatórios: regime anterior, sem câmara de conciliação no CNJ com descontos negociáveis.`

const REGRA_NOVA = `DEPOIS (EC 143/2026 — promulgada 11/12/2026, publicada 13/12/2026):
• Gatilho automático: dívida/PIB subindo ativa contenção de despesa primária, sem nova votação.
• Corte de ATÉ 20% em benefícios tributários de LEI ORDINÁRIA, ativado pelo gatilho fiscal.
• Blindados (constitucionais): ZFM e as reduções da própria LC 214/2025.
• Cide sobre serviços digitais de grandes empresas.
• Novo regime de precatórios: câmara de conciliação no CNJ, descontos negociáveis e compensação de dívidas de estados/municípios.
• IPI mantido até o Imposto Seletivo entrar; Conselho de Governança Fiscal instituído.`

migrate(
  (app) => {
    // (a) Enum do campo lei: 'EC 143/2026' entra se faltar (idempotente)
    let col = null
    try {
      col = app.findCollectionByNameOrId('matriz_artigos')
    } catch (_) {}
    if (col) {
      let ok = false
      try {
        const f = col.fields.getByName('lei')
        if (f && Array.isArray(f.values) && !f.values.includes('EC 143/2026')) {
          f.values.push('EC 143/2026')
          ok = true
        }
      } catch (_) {
        // PocketBase < 0.23: schema.getByName
        try {
          const s = col.schema.getByName('lei')
          if (s && Array.isArray(s.values) && !s.values.includes('EC 143/2026')) {
            s.values.push('EC 143/2026')
            ok = true
          }
        } catch (_) {}
      }
      if (ok) app.save(col)
    }

    // (b) Fichas de contexto na matriz_artigos (idempotente por chave)
    let matriz = null
    try {
      matriz = app.findCollectionByNameOrId('matriz_artigos')
    } catch (_) {}
    if (matriz) {
      for (const a of FICHAS_MATRIZ) {
        let existente = null
        try {
          existente = app.findFirstRecordByFilter(matriz, 'chave = {:chave}', { chave: a.chave })
        } catch (_) {}
        if (existente) continue // idempotente — nunca sobrescreve conteúdo editado pelo usuário

        const rec = new Record(matriz)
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
    }

    // (c) Ficha institucional da norma em radar_normas_fichas (idempotente)
    let fichas = null
    try {
      fichas = app.findCollectionByNameOrId('radar_normas_fichas')
    } catch (_) {}
    if (fichas) {
      let existente = null
      try {
        existente = app.findFirstRecordByFilter(fichas, 'chave_norma = {:chave}', {
          chave: CHAVE_FICHA_RADAR,
        })
      } catch (_) {}
      if (!existente) {
        const rec = new Record(fichas)
        rec.set('chave_norma', CHAVE_FICHA_RADAR)
        rec.set('user_id', 'seed-c50')
        rec.set('autor_nome', 'Contabilidade 5.0 — Análise Técnica')
        rec.set('comentario', COMENTARIO_EC143)
        rec.set('regra_antiga', REGRA_ANTIGA)
        rec.set('regra_nova', REGRA_NOVA)
        app.save(rec)
      }
    }
  },
  (app) => {
    // Down: remove apenas os registros seedados por esta migração.
    // O valor 'EC 143/2026' do enum NÃO é removido no down: apagar quando há
    // registros dependendo dele corromperia a coleção.
    try {
      const matriz = app.findCollectionByNameOrId('matriz_artigos')
      for (const a of FICHAS_MATRIZ) {
        try {
          const rec = app.findFirstRecordByFilter(matriz, 'chave = {:chave}', { chave: a.chave })
          if (rec) app.delete(rec)
        } catch (_) {}
      }
    } catch (_) {}
    try {
      const fichas = app.findCollectionByNameOrId('radar_normas_fichas')
      const rec = app.findFirstRecordByFilter(fichas, 'chave_norma = {:chave}', {
        chave: CHAVE_FICHA_RADAR,
      })
      if (rec) app.delete(rec)
    } catch (_) {}
  },
)
