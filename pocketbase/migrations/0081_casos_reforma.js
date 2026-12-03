/**
 * Base de Casos Práticos da Reforma Tributária (v0.0.x).
 *
 * Coleção casos_reforma: um registro por caso prático, alimentado EXCLUSIVAMENTE
 * pela importação do usuário na tela /reforma-tributaria/casos/importar — a
 * coleção nasce VAZIA, sem seed (é proibido embutir linhas da planilha em código).
 *
 * Chave de upsert: id_caso (texto único, formato RT-000). Reimportar o mesmo
 * arquivo ATUALIZA os registros existentes, nunca duplica.
 *
 * Acesso (mesmo padrão das demais telas da reforma):
 *  - Leitura: qualquer usuário logado (conteúdo de referência institucional).
 *  - Escrita: master/analista — e-mail hardcoded do Marco (master) + nível.
 *
 * Idempotente: cria a coleção somente se não existir; no-op em banco já migrado.
 */

const REGRA_LEITURA = "@request.auth.id != ''"
const REGRA_ESCRITA =
  "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.nivel_acesso = 'analista' || @request.auth.email = 'marcoschagasdiamond@icloud.com')"

migrate(
  (app) => {
    let col = null
    try {
      col = app.findCollectionByNameOrId('casos_reforma')
    } catch (_) {}
    if (col) return

    col = new Collection({
      name: 'casos_reforma',
      type: 'base',
      listRule: REGRA_LEITURA,
      viewRule: REGRA_LEITURA,
      createRule: REGRA_ESCRITA,
      updateRule: REGRA_ESCRITA,
      deleteRule: REGRA_ESCRITA,
      fields: [
        { name: 'id_caso', type: 'text', required: true },
        { name: 'bloco_tematico', type: 'text', required: false },
        { name: 'tributos_afetados', type: 'text', required: false },
        { name: 'tipo_operacao', type: 'text', required: false },
        { name: 'regime_contribuinte', type: 'text', required: false },
        { name: 'setor', type: 'text', required: false },
        { name: 'titulo', type: 'text', required: false },
        { name: 'situacao', type: 'text', required: false },
        { name: 'questao_central', type: 'text', required: false },
        { name: 'tratamento_entendimento', type: 'text', required: false },
        { name: 'fundamentacao_normativa', type: 'text', required: false },
        {
          name: 'impacto',
          type: 'select',
          required: false,
          values: ['Alto', 'Médio', 'Baixo'],
          maxSelect: 1,
        },
        {
          name: 'risco',
          type: 'select',
          required: false,
          values: ['Alto', 'Médio', 'Baixo'],
          maxSelect: 1,
        },
        {
          name: 'esforco',
          type: 'select',
          required: false,
          values: ['Alto', 'Médio', 'Baixo'],
          maxSelect: 1,
        },
        { name: 'prioridade', type: 'text', required: false },
        { name: 'acao_necessaria', type: 'text', required: false },
        { name: 'area_responsavel', type: 'text', required: false },
        { name: 'prazo', type: 'text', required: false },
        { name: 'observacoes_lacunas', type: 'text', required: false },
        { name: 'data_importacao', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
        { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
      ],
      indexes: [
        'CREATE UNIQUE INDEX idx_casos_reforma_id_caso ON casos_reforma (id_caso)',
        'CREATE INDEX idx_casos_reforma_setor ON casos_reforma (setor)',
        'CREATE INDEX idx_casos_reforma_bloco ON casos_reforma (bloco_tematico)',
      ],
    })
    app.save(col)

    console.log('[Migração 0081] coleção casos_reforma criada (vazia, sem seed).')
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('casos_reforma'))
    } catch (_) {}
  },
)
