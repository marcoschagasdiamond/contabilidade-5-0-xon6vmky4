/// <reference path="../pb_data/types.d.ts" />
/**
 * White-label — Fase 3, Frente 2: coleção `marcas_escritorios` (v0.0.486).
 *
 * Um registro por escritório parceiro (analista/contabilista), criado sob demanda
 * pelo painel de personalização. Campos: identificação, logo (arquivo), cores e
 * textos opcionais exibidos nas telas/relatórios dos clientes.
 *
 * Regras de acesso (nível de acesso do projeto: Marco=master, admin, analista,
 * empresário):
 *  - list/view: dono do registro (owner_user) OU master (Marco, regra por e-mail,
 *    espelhando 0063) OU admin;
 *  - create/update/delete: dono OU master OU admin.
 *
 * Idempotente: se a coleção já existir, é no-op.
 */
migrate(
  (app) => {
    if (app.findCollectionByNameOrId('marcas_escritorios')) return

    const collection = new Collection({
      name: 'marcas_escritorios',
      type: 'base',
      listRule:
        "@request.auth.id != '' && (@request.auth.nivel_acesso =!= 'empresario' || @request.auth.nivel_acesso =!= '') && (owner_user = @request.auth.id || @request.auth.nivel_acesso ~ 'master' || @request.auth.nivel_acesso ~ 'admin' || @request.auth.email = 'marcoschagasdiamond@icloud.com')",
      viewRule:
        "@request.auth.id != '' && (owner_user = @request.auth.id || @request.auth.nivel_acesso ~ 'master' || @request.auth.nivel_acesso ~ 'admin' || @request.auth.email = 'marcoschagasdiamond@icloud.com')",
      createRule:
        "@request.auth.id != '' && @request.auth.nivel_acesso !~ 'empresario' && (owner_user = @request.auth.id || @request.auth.nivel_acesso ~ 'master' || @request.auth.nivel_acesso ~ 'admin' || @request.auth.email = 'marcoschagasdiamond@icloud.com')",
      updateRule:
        "@request.auth.id != '' && (owner_user = @request.auth.id || @request.auth.nivel_acesso ~ 'master' || @request.auth.nivel_acesso ~ 'admin' || @request.auth.email = 'marcoschagasdiamond@icloud.com')",
      deleteRule:
        "@request.auth.id != '' && (owner_user = @request.auth.id || @request.auth.nivel_acesso ~ 'master' || @request.auth.nivel_acesso ~ 'admin' || @request.auth.email = 'marcoschagasdiamond@icloud.com')",
      fields: [
        new TextField({ name: 'owner_user', min: 0, max: 255, required: true }),
        new TextField({ name: 'escritorio_nome', min: 0, max: 200, required: true }),
        new FileField({
          name: 'logo',
          maxSelect: 1,
          maxSize: 2 * 1024 * 1024, // 2MB
          mimeTypes: ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'],
          protected: true,
        }),
        new TextField({ name: 'cor_primaria', min: 7, max: 7 }),
        new TextField({ name: 'cor_secundaria', min: 7, max: 7 }),
        new TextField({ name: 'cor_acento', min: 7, max: 7 }),
        new TextField({ name: 'mensagem_rodape', min: 0, max: 300 }),
        new TextField({ name: 'mensagem_topo', min: 0, max: 200 }),
        new BoolField({ name: 'ativo' }),
      ],
    })
    app.save(collection)

    // Índice único: um registro de marca por usuário (owner_user).
    const colecaoSalva = app.findCollectionByNameOrId('marcas_escritorios')
    const idx = new Index({
      name: 'idx_marcas_escritorios_owner',
      collection: colecaoSalva,
      columnsExpr: 'owner_user',
      unique: true,
    })
    colecaoSalva.addIndex(idx)
    app.save(colecaoSalva)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('marcas_escritorios')
      if (!collection) return
      app.delete(collection)
    } catch (_) {}
  },
)
