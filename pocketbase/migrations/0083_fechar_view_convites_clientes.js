/// <reference path="../pb_data/types.d.ts" />

/**
 * [SEGURANÇA] Fecha a regra de VIEW da coleção convites_clientes.
 *
 * Antes: viewRule vazia ('') = acesso público por ID, expondo e-mail, nome do
 * cliente, WhatsApp, token e analista convidador a qualquer pessoa.
 *
 * Agora: mesma regra do list (autenticado + analista_id = auth.id ||
 * master || admin || role admin || e-mail do Marco).
 * A validação pública do link de convite passa a usar a rota dedicada
 * GET /backend/v1/convites/validar/{token} em pb_hooks, que devolve apenas
 * o mínimo necessário (validade + nome da empresa/analista).
 */
migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('convites_clientes')

    col.viewRule =
      "@request.auth.id != '' && (analista_id = @request.auth.id || @request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'admin' || @request.auth.role = 'admin' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"

    app.save(col)
  },
  (app) => {
    // Reverte para o estado anterior (view pública por ID)
    const col = app.findCollectionByNameOrId('convites_clientes')
    col.viewRule = ''
    app.save(col)
  },
)
