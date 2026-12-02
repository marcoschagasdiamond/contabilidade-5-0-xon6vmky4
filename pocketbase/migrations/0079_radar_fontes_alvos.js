/**
 * Painel de Fontes do Radar Tributário — configuração em banco (antes fixa no código).
 *
 * radar_fontes: fontes consultadas pela varredura (nome, ativa, ordem).
 * radar_alvos:  alvos prioritários da busca direta numero+ano no Senado (sigla, rótulo,
 *               número, ano, ativo, fonte).
 *
 * Idempotente: cria as coleções somente se não existirem e faz o seed somente se a
 * coleção estiver vazia (no-op em banco já seedado).
 *
 * Acesso: SOMENTE o usuário master (e-mail hardcoded do Marco) lista/cria/edita/exclui.
 * O hook pb (server-side) lê via findRecordsByFilter e não passa pelas regras de API.
 * Seed do alvo: mesmo formato do código (siglas LC/LCP) — o alvo da LC 239/2026 é o que
 * já vem no hook; a RES CGSN 196/2026 permanece conteúdo curado e NÃO entra na seed.
 */
const MASTER_RULE =
  "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"

migrate(
  (app) => {
    // ---------- radar_fontes ----------
    let colFontes = null
    try {
      colFontes = app.findCollectionByNameOrId('radar_fontes')
    } catch (_) {}
    if (!colFontes) {
      colFontes = new Collection({
        name: 'radar_fontes',
        type: 'base',
        listRule: MASTER_RULE,
        viewRule: MASTER_RULE,
        createRule: MASTER_RULE,
        updateRule: MASTER_RULE,
        deleteRule: MASTER_RULE,
        fields: [
          { name: 'nome', type: 'text', required: true },
          { name: 'ativa', type: 'bool', required: false },
          { name: 'ordem', type: 'number', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: ['CREATE UNIQUE INDEX idx_radar_fontes_nome ON radar_fontes (nome)'],
      })
      app.save(colFontes)
    }

    // ---------- radar_alvos ----------
    let colAlvos = null
    try {
      colAlvos = app.findCollectionByNameOrId('radar_alvos')
    } catch (_) {}
    if (!colAlvos) {
      colAlvos = new Collection({
        name: 'radar_alvos',
        type: 'base',
        listRule: MASTER_RULE,
        viewRule: MASTER_RULE,
        createRule: MASTER_RULE,
        updateRule: MASTER_RULE,
        deleteRule: MASTER_RULE,
        fields: [
          { name: 'sigla', type: 'text', required: true },
          { name: 'rotulo', type: 'text', required: true },
          { name: 'numero', type: 'text', required: true },
          { name: 'ano', type: 'text', required: true },
          { name: 'ativo', type: 'bool', required: false },
          { name: 'fonte', type: 'text', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_radar_alvos_sigla_numero_ano ON radar_alvos (sigla, numero, ano)',
        ],
      })
      app.save(colAlvos)
    }

    // ---------- seed idempotente (somente quando a coleção está vazia) ----------
    const temFontes = app.countRecords('radar_fontes') > 0
    if (!temFontes) {
      const f1 = new Record(app.findCollectionByNameOrId('radar_fontes'))
      f1.set('nome', 'API de Normas do Senado')
      f1.set('ativa', true)
      f1.set('ordem', 1)
      app.save(f1)

      const f2 = new Record(app.findCollectionByNameOrId('radar_fontes'))
      f2.set('nome', 'Câmara dos Deputados')
      f2.set('ativa', true)
      f2.set('ordem', 2)
      app.save(f2)
      console.log('[Migração 0079] Seed de radar_fontes aplicado (2 fontes).')
    }

    const temAlvos = app.countRecords('radar_alvos') > 0
    if (!temAlvos) {
      const a1 = new Record(app.findCollectionByNameOrId('radar_alvos'))
      a1.set('sigla', 'LC')
      a1.set('rotulo', 'LC')
      a1.set('numero', '239')
      a1.set('ano', '2026')
      a1.set('ativo', true)
      a1.set('fonte', 'API de Normas do Senado')
      app.save(a1)

      console.log('[Migração 0079] Seed de radar_alvos aplicado (LC 239/2026).')
    }
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('radar_alvos')
      app.delete(c)
    } catch (_) {}
    try {
      const c = app.findCollectionByNameOrId('radar_fontes')
      app.delete(c)
    } catch (_) {}
  },
)
