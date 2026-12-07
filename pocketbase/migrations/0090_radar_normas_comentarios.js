/**
 * Ficha da norma do Radar — 0090: coleção radar_normas_fichas (comentários + comparativo manual).
 *
 * A cada norma do Radar (identificada por chave_norma, derivada de titulo/numero/ano
 * via derivarChaveNorma) corresponde no máximo UM registro desta coleção, contendo:
 *  - comentario: análise do que mudou, impacto por setor e orientações de ajuste;
 *  - regra_antiga / regra_nova: comparativo manual antes/depois.
 *
 * Idempotente: cria a coleção somente se não existir (no-op em banco já migrado).
 *
 * Regras de acesso:
 *  - Ler: qualquer usuário logado (@request.auth.id != '');
 *  - Criar/Editar/Excluir: somente o próprio autor (user_id = @request.auth.id).
 *  Campos de texto livres ficam fora das rules (não há interpolação de campo em rule).
 */
migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('radar_normas_fichas')
    } catch (_) {}
    if (col) return // já aplicada — idempotente

    col = new Collection({
      name: 'radar_normas_fichas',
      type: 'base',
      listRule: "@request.auth.id != '' && @request.auth.id != ''",
      viewRule: "@request.auth.id != ''",
      createRule: "@request.auth.id != '' && @request.body.user_id = @request.auth.id",
      updateRule: "@request.auth.id != '' && record.user_id = @request.auth.id",
      deleteRule: "@request.auth.id != '' && record.user_id = @request.auth.id",
      fields: [
        { name: 'chave_norma', type: 'text', required: true },
        { name: 'user_id', type: 'text', required: true },
        { name: 'autor_nome', type: 'text', required: false },
        { name: 'comentario', type: 'text', required: false },
        { name: 'regra_antiga', type: 'text', required: false },
        { name: 'regra_nova', type: 'text', required: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_radar_normas_fichas_chave ON radar_normas_fichas (chave_norma)',
      ],
    })
    app.save(col)
  },
  (app) => {
    try {
      const c = app.findCollectionByNameOrId('radar_normas_fichas')
      app.delete(c)
    } catch (_) {}
  },
)
