/**
 * Checklist de Adequação — itens de prazo dos Regulamentos CBS/IBS (v0.0.502).
 *
 * Continua o padrão da migração 0080_checklist_adequacao_itens.js: mesma coleção
 * (checklist_itens), mesmos campos, apenas TEMPLATES (empresa = ''). Os 2 itens novos
 * entram como subseção própria no bloco 4 (Transição e Créditos).
 *
 * Idempotente: semeia item a item, pulando os templates que já existem
 * (chave subsecao|descricao) — no-op em banco já seedado. Em back (down) remove
 * somente os itens desta seed.
 */

const NOVOS_ITENS = [
  {
    bloco: 4,
    area: 'Transição e Créditos',
    subsecao: '4.6 Prazos regulamentares CBS/IBS (Decreto 12.955/2026)',
    prazo: 'Dez/2026',
    responsavel: 'Fiscal + Financeiro',
    criticidade: 'Crítica',
    evidencia: 'inventário de estoque assinado + demonstrativo do crédito presumido',
    itens: [
      'Inventário de estoque em 31/12/2026 para crédito presumido de 9,25% (apropriação em 12 parcelas até 30/06/2027)',
    ],
  },
  {
    bloco: 4,
    area: 'Transição e Créditos',
    subsecao: '4.6 Prazos regulamentares CBS/IBS (Decreto 12.955/2026)',
    prazo: 'Dez/2026',
    responsavel: 'Fiscal',
    criticidade: 'Crítica',
    evidencia: 'procedimento interno aprovado + modelo de documento fiscal',
    itens: [
      'Processo de emissão de documento fiscal em pagamento antecipado — débito de IBS/CBS em documento emitido em 5 dias',
    ],
  },
]

migrate(
  (app) => {
    const col = app.findCollectionByNameOrId('checklist_itens')

    const existentes = new Set()
    const templates = app.findRecordsByFilter('checklist_itens', "empresa = ''", '', 1000, 0)
    templates.forEach((t) => {
      existentes.add(t.getString('subsecao') + '|' + t.getString('descricao'))
    })

    let criados = 0
    NOVOS_ITENS.forEach((sub) => {
      sub.itens.forEach((descricao) => {
        const chave = sub.subsecao + '|' + descricao
        if (existentes.has(chave)) return
        const rec = new Record(col)
        rec.set('bloco', sub.bloco)
        rec.set('area', sub.area)
        rec.set('subsecao', sub.subsecao)
        rec.set('descricao', descricao)
        rec.set('prazo', sub.prazo)
        rec.set('responsavel', sub.responsavel)
        rec.set('criticidade', sub.criticidade)
        rec.set('status', 'pendente')
        rec.set('data_conclusao', '')
        rec.set('observacao', '')
        rec.set('evidencia', sub.evidencia)
        app.save(rec)
        criados++
      })
    })

    console.log('[Migração 0093] checklist_itens: ' + criados + ' itens de prazo criados.')
  },
  (app) => {
    // Back: remove apenas os templates desta seed (chave subsecao|descricao)
    NOVOS_ITENS.forEach((sub) => {
      sub.itens.forEach((descricao) => {
        try {
          const alvo = app.findFirstRecordByFilter(
            'checklist_itens',
            "empresa = '' && subsecao = {:subsecao} && descricao = {:descricao}",
            { subsecao: sub.subsecao, descricao: descricao },
          )
          if (alvo) app.delete(alvo)
        } catch (_) {}
      })
    })
  },
)
