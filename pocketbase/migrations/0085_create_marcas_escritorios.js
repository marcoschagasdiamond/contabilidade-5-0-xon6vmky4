/// <reference path="../pb_data/types.d.ts" />
/**
 * White-label — Fase 3, Frente 2: coleção `marcas_escritorios`.
 *
 * Um registro por escritório parceiro (analista/contabilista), criado sob demanda
 * pelo painel de personalização (/personalizacao-marca). Campos: identificação,
 * logo (arquivo, 2MB), cores e textos exibidos nas telas/relatórios que os
 * CLIENTES do escritório acessam (Relatório Consolidado).
 *
 * Regras de acesso (padrão do projeto, espelhando 0063/0070 — Marco=master):
 *  - list/view: dono do registro (owner_user relation) OU master OU admin
 *    OU e-mail do Marco. O cliente empresário lê a marca pelo painel? Não —
 *    a marca que o cliente vê é resolvida PELO ESCRITÓRIO no contexto
 *    (MarcaEscritorioContext busca com o MESMO token da regra: dono = o
 *    próprio escritório logado). Empresário sem acesso direto à coleção.
 *  - create: logado não-empresário, gravando owner_user = ele mesmo;
 *  - update/delete: dono OU master/admin.
 *
 * Índice único em owner_user: um escritório = uma marca.
 * Padrão de campos: objetos planos com `type:` (comprovado em 0070/0010) —
 * os construtores tipados (new TextField) não registravam os campos e a
 * validação das regras falhava com "unknown field owner_user".
 * Idempotente: se a coleção já existir, remove e recria (mesmo padrão 0070).
 */
const MASTER_EMAIL = 'marcoschagasdiamond@icloud.com'

const ruleMasterAdmin =
  "@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'admin' || @request.auth.role = 'admin' || @request.auth.email = '" +
  MASTER_EMAIL +
  "'"

const ruleLeitura =
  "@request.auth.id != '' && (" + ruleMasterAdmin + ' || owner_user = @request.auth.id)'

const ruleEscrita =
  "@request.auth.id != '' && (" + ruleMasterAdmin + ' || owner_user = @request.auth.id)'

const ruleCreate =
  "@request.auth.id != '' && @request.auth.nivel_acesso != 'empresario' && @request.body.owner_user = @request.auth.id"

migrate(
  (app) => {
    // Idempotente: remove a coleção se já existir antes de recriar
    // (findCollectionByNameOrId lança erro quando não existe, por isso try/catch)
    try {
      const existente = app.findCollectionByNameOrId('marcas_escritorios')
      app.delete(existente)
    } catch {
      // coleção ainda não existe — seguir
    }

    const collection = new Collection({
      name: 'marcas_escritorios',
      type: 'base',
      listRule: ruleLeitura,
      viewRule: ruleLeitura,
      createRule: ruleCreate,
      updateRule: ruleEscrita,
      deleteRule: ruleEscrita,
      fields: [
        {
          name: 'owner_user',
          type: 'relation',
          collectionId: '_pb_users_auth_',
          cascadeDelete: false,
          maxSelect: 1,
          required: true,
        },
        {
          name: 'escritorio_nome',
          type: 'text',
          max: 200,
          required: true,
        },
        {
          name: 'logo',
          type: 'file',
          maxSelect: 1,
          maxSize: 2 * 1024 * 1024, // 2MB
          mimeTypes: ['image/png', 'image/jpeg', 'image/svg+xml', 'image/webp'],
          protected: false,
        },
        {
          name: 'cor_primaria',
          type: 'text',
          max: 20,
          required: false,
        },
        {
          name: 'cor_secundaria',
          type: 'text',
          max: 20,
          required: false,
        },
        {
          name: 'cor_acento',
          type: 'text',
          max: 20,
          required: false,
        },
        {
          name: 'mensagem_rodape',
          type: 'text',
          max: 300,
          required: false,
        },
        {
          name: 'mensagem_topo',
          type: 'text',
          max: 200,
          required: false,
        },
        {
          name: 'ativo',
          type: 'bool',
          required: false,
        },
        {
          name: 'created',
          type: 'autodate',
          onCreate: true,
          onUpdate: false,
        },
        {
          name: 'updated',
          type: 'autodate',
          onCreate: true,
          onUpdate: true,
        },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_marcas_escritorios_owner ON marcas_escritorios (owner_user)',
      ],
    })

    app.save(collection)
  },
  (app) => {
    try {
      const existente = app.findCollectionByNameOrId('marcas_escritorios')
      app.delete(existente)
    } catch {
      // nada a remover
    }
  },
)
