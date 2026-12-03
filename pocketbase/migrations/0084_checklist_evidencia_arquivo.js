/// <reference path="../pb_data/types.d.ts" />
/**
 * Checklist de Adequação — Fase 2: evidência em arquivo (v0.0.478).
 *
 * Campo file `evidencia_arquivo` em checklist_itens: anexo PDF/JPG/PNG de até
 * 10MB como evidência de conclusão do item. O campo é "protegido"
 * (protected: true) — a leitura do arquivo exige o token de autenticação, então
 * a URL só abre para quem já passa nas regras da coleção (dono do registro,
 * master, e-mail do Marco). As regras de acesso da coleção ficam intactas.
 *
 * Idempotente: se o campo já existir, é no-op (inclusive em banco vazio).
 */
migrate(
  (app) => {
    const collection = app.findCollectionByNameOrId('checklist_itens')
    if (!collection) return
    if (collection.fields.getByName('evidencia_arquivo')) return

    collection.fields.add(
      new FileField({
        name: 'evidencia_arquivo',
        maxSelect: 1,
        maxSize: 10 * 1024 * 1024, // 10MB
        mimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
        protected: true,
      }),
    )
    app.save(collection)
  },
  (app) => {
    try {
      const collection = app.findCollectionByNameOrId('checklist_itens')
      if (!collection) return
      if (!collection.fields.findByName('evidencia_arquivo')) return
      collection.fields.removeByName('evidencia_arquivo')
      app.save(collection)
    } catch (_) {}
  },
)
