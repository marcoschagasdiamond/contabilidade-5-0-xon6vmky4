/// <reference path="../pb_data/types.d.ts" />
/**
 * Migração 0086 — abre a LEITURA da marca do escritório para qualquer usuário
 * autenticado. O cliente (empresário vinculado ao escritório) precisa LER a
 * marca para que o white-label apareça nas telas/relatórios dele — hoje só
 * owner/master/admin conseguiam ler e o cliente caía no fallback C50.
 *
 * O registro não tem dado sensível (nome, cores, mensagens e logo do
 * escritório), então view/list liberados para @request.auth.id != '' resolvem.
 * ESCRITA continua restrita: create/update/delete só para o owner_user do
 * registro + master/admin (espelhado da regra da migração 0063).
 */
migrate(
  (app) => {
    const colecao = app.findCollectionByNameOrId('marcas_escritorios')

    const REGRA_LEITURA = '@request.auth.id != ""'
    const REGRA_ESCRITA =
      'owner_user = @request.auth.id || @request.auth.nivel_acesso = "master" || @request.auth.nivel_acesso = "admin"'

    colecao.listRule = REGRA_LEITURA
    colecao.viewRule = REGRA_LEITURA
    colecao.createRule = REGRA_ESCRITA
    colecao.updateRule = REGRA_ESCRITA
    colecao.deleteRule = REGRA_ESCRITA

    app.save(colecao)
  },
  (app) => {
    // Down: volta ao estado da 0085 (leitura só owner/master/admin)
    const colecao = app.findCollectionByNameOrId('marcas_escritorios')
    const REGRA_ESCRITA =
      'owner_user = @request.auth.id || @request.auth.nivel_acesso = "master" || @request.auth.nivel_acesso = "admin"'
    const REGRA_LEITURA =
      'owner_user = @request.auth.id || @request.auth.nivel_acesso = "master" || @request.auth.nivel_acesso = "admin"'
    colecao.listRule = REGRA_LEITURA
    colecao.viewRule = REGRA_LEITURA
    colecao.createRule = REGRA_ESCRITA
    colecao.updateRule = REGRA_ESCRITA
    colecao.deleteRule = REGRA_ESCRITA
    app.save(colecao)
  },
)
