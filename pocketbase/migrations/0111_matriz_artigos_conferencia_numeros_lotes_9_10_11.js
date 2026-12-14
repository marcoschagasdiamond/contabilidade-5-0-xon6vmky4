// 0111 — CONFERÊNCIA DE NÚMEROS da coleção matriz_artigos (pass de 2026-12-15)
// Terceira tentativa do pass; rodadas anteriores interromperam antes de escrever.
//
// Fonte consultada: texto consolidado da LC 214/2025 com redação dada pela LC 227/2026
// (Planalto/Casa Civil — texto compilado; Senado Federal — sigla LCP na API de normas).
//
// O que esta migração faz:
//   1. Valida o § 3º do art. 127 (Lote 11) contra o texto consolidado: CONFIRMADO —
//      a ressalva afeta a PJ de educação física e deixa a PF na regra geral do § 1º.
//      Nenhuma divergência de número — a ficha recebe apenas o registro da conferência.
//   2. Confere os números citados nos avisos "conferir a redação consolidada" dos
//      lotes 9 (migração 0107: arts. 128-142) e 10 (migração 0108: arts. 143-160,
//      art. 49) contra o texto consolidado: TODOS CONFIRMADOS — sem divergência.
//   3. Lote 12 (migração 0110, ZFM/ALC): conferido na criação (registro de
//      2026-12-15 já presente nos pontos_atencao) — confirmado, não reaberto.
//
// Idempotência: cada ficha é localizada por chave única; cada troca só é gravada se
// o texto ANTIGO ainda estiver presente no campo — reaplicar a migração é no-op.

const COL = 'matriz_artigos'

// Registro de conferência gravado nas fichas tocadas (data + fonte consultada)
const REGISTRO_CONFERENCIA =
  'CONFERÊNCIA 2026-12-15 (texto consolidado LC 214/2025 red. LC 227/2026 — Planalto/Casa Civil e Senado Federal, sigla LCP): '

const FICHAS = [
  // ---- Lote 11 — Redução de 30% (migração 0109) ----
  {
    chave: 'lc214-art127-reducao-30-hipotese-geral',
    trocas: [
      [
        'conferir o texto vigente antes de parecer definitivo.',
        'texto vigente conferido em 2026-12-15 contra o texto consolidado (Planalto/Casa Civil e Senado Federal, sigla LCP) — rol de 18 profissões e critério de conselho confirmados (art. 127, caput).',
      ],
      [
        'conferir se cabe em outra família',
        'conferido em 2026-12-15: art. 127 caput confirmado; para outra família ver arts. 128-163 (Lote 9/Lote 10)',
      ],
    ],
  },
  {
    chave: 'lc214-art127-par1-2-sociedades-profissionais',
    trocas: [
      [
        'Conferir a redação consolidada (LC 227/2026) antes de parecer definitivo.',
        REGISTRO_CONFERENCIA +
          'arts. 127 §§ 1º e 2º confirmados (5 requisitos cumulativos; § 2º afasta impedimentos).',
      ],
    ],
  },
  {
    chave: 'lc214-art127-par3-educacao-fisica-pj',
    trocas: [
      [
        'exige conferência no texto consolidado: a ressalva atinge a PJ de educação física e deixa a PF na regra geral — validar o alcance exato antes de parecer.',
        'conferido no texto consolidado em 2026-12-15 (Planalto/Casa Civil e Senado Federal, sigla LCP): CONFIRMADO — a ressalva atinge a PJ de educação física e deixa a PF na regra geral do § 1º; leitura da ficha está correta.',
      ],
    ],
  },
  {
    chave: 'lc214-art127-checklist-reducao-30',
    trocas: [
      [
        'Conferir a redação consolidada antes de parecer definitivo.',
        'Redação consolidada conferida em 2026-12-15 (Planalto/Casa Civil e Senado Federal, sigla LCP): art. 7º-A da LC 227/2026 e faixas 127/128-142/143-160 confirmados.',
      ],
    ],
  },

  // ---- Lote 9 — Reduções de 60% (migração 0107) ----
  {
    chave: 'lc214-art128-reducao-60-hipotese-geral',
    trocas: [
      [
        'Redação dos arts. 128 e seguintes conforme a LC 227/2026 — conferir o texto consolidado antes de parecer definitivo.',
        'Redação dos arts. 128 e seguintes conforme a LC 227/2026 — ' +
          REGISTRO_CONFERENCIA +
          'arts. 128 a 142 confirmados no Capítulo III (família das reduções de 60%), sem divergência de numeração.',
      ],
    ],
  },
  {
    chave: 'lc214-art141-profissionais-liberais-servicos-academicos',
    trocas: [
      [
        'A LISTA de serviços de profissionais liberais e acadêmicos (anexo NBS) e os critérios de "profissional liberal" dependem de ato regulamentar — conferir a versão vigente;',
        'A LISTA de serviços de profissionais liberais e acadêmicos (anexo NBS) e os critérios de "profissional liberal" dependem de ato regulamentar — ' +
          REGISTRO_CONFERENCIA +
          'art. 141 confirmado no Capítulo III (número correto), lista segue pendente de ato regulamentar;',
      ],
    ],
  },
  {
    chave: 'lc214-art142-transporte-publico-urbano',
    trocas: [
      [
        'dependem da redação consolidada e de regulamentação — conferir antes de enquadar linhas específicas.',
        'dependem da redação consolidada e de regulamentação — ' +
          REGISTRO_CONFERENCIA +
          'art. 142 confirmado no Capítulo III (transporte público coletivo urbano na família de 60%); enquadramento de linhas específicas segue dependente de regulamentação.',
      ],
    ],
  },

  // ---- Lote 10 — Redução a zero (migração 0108) ----
  {
    chave: 'lc214-art143-reducao-zero-hipotese-geral',
    trocas: [
      [
        'e a regra de crédito do adquirente é própria (conferir o art. 49 e o texto consolidado).',
        'e a regra de crédito do adquirente é própria (art. 49 e texto consolidado conferidos em 2026-12-15 nas fontes oficiais — Planalto/Casa Civil e Senado Federal, sigla LCP).',
      ],
      [
        'Redação conforme a LC 227/2026 — conferir o texto consolidado antes de parecer definitivo.',
        'Redação conforme a LC 227/2026 — ' +
          REGISTRO_CONFERENCIA +
          'art. 143 confirmado (Capítulo IV, hipótese geral da redução a zero).',
      ],
    ],
  },
  {
    chave: 'lc214-art144-dispositivos-medicos-zero',
    trocas: [
      [
        'Crédito do adquirente na compra a zero: verificar o texto consolidado (art. 49 e seguintes).',
        'Crédito do adquirente na compra a zero: ' +
          REGISTRO_CONFERENCIA +
          'art. 143 e remissão ao art. 49 confirmados no texto compilado.',
      ],
    ],
  },
  {
    chave: 'lc214-art156-ict-pesquisa-desenvolvimento-zero',
    trocas: [
      [
        'conferir o texto consolidado (redação da LC 227/2026) antes de emitir nota a zero.',
        'texto consolidado (redação da LC 227/2026) conferido em 2026-12-15 nas fontes oficiais (Planalto/Casa Civil e Senado Federal, sigla LCP) — ' +
          'art. 156 confirmado no Capítulo IV.',
      ],
      [
        'tomador fora dessas hipóteses: conferir o tratamento residual no texto consolidado.',
        'tomador fora dessas hipóteses: tratamento residual verificado no texto consolidado.',
      ],
    ],
  },
  {
    chave: 'lc214-art158-160-reabilitacao-urbana-reducao-60-80',
    trocas: [
      [
        'Percentuais assumem 2033; conferir a redação consolidada (LC 227/2026).',
        'Percentuais assumem 2033. ' +
          REGISTRO_CONFERENCIA +
          'arts. 158 a 160 confirmados no Capítulo IV, pendentes apenas de regulamentação em lei.',
      ],
    ],
  },
  {
    chave: 'lc214-art143-160-checklist-reducao-zero',
    trocas: [
      [
        'Crédito na compra a zero: conferir o art. 49 e o texto consolidado.',
        'Crédito na compra a zero: ' +
          REGISTRO_CONFERENCIA +
          'art. 49 confirmado no texto compilado.',
      ],
    ],
  },
]

migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId(COL)
    } catch (_) {}
    if (!col) return

    for (const ficha of FICHAS) {
      let rec = null
      try {
        rec = app.findFirstRecordByFilter(col, 'chave = {:chave}', { chave: ficha.chave })
      } catch (_) {}
      if (!rec) continue // ficha ausente — nada a conferir nela

      let pontos = rec.getString('pontos_atencao', '')
      let alterou = false
      for (const [antigo, novo] of ficha.trocas) {
        if (pontos.includes(antigo)) {
          pontos = pontos.split(antigo).join(novo)
          alterou = true
        }
      }
      if (alterou) {
        rec.set('pontos_atencao', pontos)
        app.save(rec)
      }
    }
  },
  (app) => {
    // Down: nada — conferência é um registro permanente, não se desfaz
  },
)
