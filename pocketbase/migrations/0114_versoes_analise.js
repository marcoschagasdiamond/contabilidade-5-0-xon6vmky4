/**
 * Histórico de versões das análises regulatórias — 0114: coleção versoes_analise.
 *
 * Cada registro é um snapshot dos comentários da ficha de uma norma do Radar
 * (coleção radar_normas_fichas, migração 0090), identificado por norma_id
 * (= chave_norma derivada de titulo/numero/ano):
 *  - norma_id: chave da norma (texto, sem relation — fichas também são texto);
 *  - versao: número sequencial por norma (1, 2, 3...);
 *  - conteudo_json: { comentario, regra_antiga, regra_nova } no momento do snapshot;
 *  - autor: nome exibido do autor; user_id: id do usuário (texto, padrão das fichas).
 *
 * Idempotente: cria a coleção somente se não existir (no-op em banco já migrado).
 *
 * Regras de acesso:
 *  - Ler: qualquer usuário logado (master/analista/empresario);
 *  - Criar/Editar/Excluir: somente master ou analista (nivel_acesso) ou o
 *    e-mail master hardcoded; o autor do registro precisa ser o próprio usuário.
 */
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('versoes_analise')
    } catch (_) {}
    if (col) return // já aplicada — idempotente

    const REGRA_GERENCIAR =
      "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"

    col = new Collection({
      name: 'versoes_analise',
      type: 'base',
      listRule: "@request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: REGRA_GERENCIAR + ' && @request.body.user_id = @request.auth.id',
      updateRule: REGRA_GERENCIAR + ' && user_id = @request.auth.id',
      deleteRule: REGRA_GERENCIAR + ' && user_id = @request.auth.id',
      fields: [
        { name: 'norma_id', type: 'text', required: true },
        { name: 'versao', type: 'number', required: false },
        { name: 'conteudo_json', type: 'json', required: false, maxSize: 2000000 },
        { name: 'autor', type: 'text', required: false },
        { name: 'user_id', type: 'text', required: true },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
      ],
      indexes: ['CREATE INDEX idx_versoes_analise_norma ON versoes_analise (norma_id, versao)'],
    })
    app.save(col)
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('versoes_analise')
      app.delete(c)
    } catch (_) {}
  },
)
