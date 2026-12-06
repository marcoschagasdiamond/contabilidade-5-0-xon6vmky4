/// <reference path="../pb_data/types.d.ts" />
/**
 * White-label — Fase 3, Frente 2: coleção `marcas_escritorios` (v0.0.486).
 *
 * Um registro por escritório parceiro (analista/contabilista), criado sob demanda
 * pelo painel de personalização (/personalizacao-marca). Campos: identificação,
 * logo (arquivo protegido), cores e textos exibidos nas telas/relatórios que os
 * CLIENTES do escritório acessam (Relatório Consolidado).
 *
 * Regras de acesso (nível de acesso do projeto: Marco=master, admin, analista,
 * empresário):
 *  - list/view: dono do registro (owner_user) OU master (e-mail do Marco +
 *    nivel_acesso = 'master', espelhando 0063) OU admin OU o CLIENTE empresário
 *    vinculado ao escritório (join por clientes_empresas: user_id = owner_user e
 *    email = e-mail do logado) — é ele quem vê a marca no relatório;
 *  - create: o próprio dono (owner_user = logado), nunca empresário;
 *  - update/delete: dono OU master OU admin.
 *
 * Índice único em owner_user: um escritório = uma marca.
 * Idempotente: se a coleção já existir, é no-op.
 */
const MASTER_EMAIL = 'marcoschagasdiamond@icloud.com'

const REGRA_DONO_OU_ADMIN =
  "owner_user = @request.auth.id || @request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'admin' || @request.auth.email = '" +
  MASTER_EMAIL +
  "'"

// O cliente (empresário) lê a marca do SEU escritório: existe um vínculo em
// clientes_empresas cujo user_id é o dono da marca e cujo email é o dele.
const REGRA_CLIENTE_VINCULADO =
  "(@request.auth.nivel_acesso = 'empresario' && @collection.clientes_empresas.user_id ?= owner_user && @collection.clientes_empresas.email ?= @request.auth.email)"

const REGRA_LEITURA =
  "@request.auth.id != '' && (" + REGRA_DONO_OU_ADMIN + ' || ' + REGRA_CLIENTE_VINCULADO + ')'
const REGRA_ESCRITA = "@request.auth.id != '' && (" + REGRA_DONO_OU_ADMIN + ')'
const REGRA_CREATE =
  "@request.auth.id != '' && @request.body.owner_user = @request.auth.id && @request.auth.nivel_acesso != 'empresario'"

migrate(
  (app) => {
    if (app.findCollectionByNameOrId('marcas_escritorios')) return

    const collection = new Collection({
      name: 'marcas_escritorios',
      type: 'base',
      listRule: REGRA_LEITURA,
      viewRule: REGRA_LEITURA,
      createRule: REGRA_CREATE,
      updateRule: REGRA_ESCRITA,
      deleteRule: REGRA_ESCRITA,
      fields: [
        new TextField({ name: 'owner_user', max: 255, required: true }),
        new TextField({ name: 'escritorio_nome', max: 200, required: true }),
        new FileField({
          name: 'logo',
          maxSelect: 1,
          maxSize: 2 * 1024 * 1024, // 2MB
          mimeTypes: ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'],
          protected: true,
        }),
        new TextField({ name: 'cor_primaria', max: 20 }),
        new TextField({ name: 'cor_secundaria', max: 20 }),
        new TextField({ name: 'cor_acento', max: 20 }),
        new TextField({ name: 'mensagem_rodape', max: 300 }),
        new TextField({ name: 'mensagem_topo', max: 200 }),
        new BoolField({ name: 'ativo' }),
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_marcas_escritorios_owner ON marcas_escritorios (owner_user)',
      ],
    })
    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('marcas_escritorios')
      if (!collection) return
      app.delete(collection)
    } catch (_) {}
  },
)
