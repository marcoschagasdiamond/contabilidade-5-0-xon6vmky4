/// <reference path="../pb_data/types.d.ts" />

/**
 * Checklist de Adequação — geração em lote (Contabilidade 5.0)
 *
 * POST /backend/v1/checklist/gerar
 * body: { "empresa_id": "<id de clientes_empresas>" }
 *
 * Motivação (bug de performance v0.0.478): a primeira geração do checklist
 * instanciava ~130 itens via DEZENAS de POSTs individuais do front (cada um
 * 3–8s no servidor, minutos somados). Esta rota cria TODOS os itens em lote,
 * server-side, numa única requisição autenticada.
 *
 * Idempotente: lê o template (empresa = '') e o que a empresa JÁ tem; cria só
 * os faltantes pela chave (subsecao, descricao) — rodar de novo não duplica
 * (o índice único idx_checklist_instancia também protege).
 *
 * Respeita as regras de acesso da coleção (migração 0080): o chamador precisa
 * poder escrever itens para a empresa informada — dono da empresa (empresa.user_id
 * = logado), master (nivel_acesso = 'master' ou e-mail do Marco) — reuso do
 * padrão dos hooks existentes (convites_e_perfis).
 */

routerAdd('POST', '/backend/v1/checklist/gerar', (e) => {
  const authUser = e.auth
  if (!authUser || !authUser.id) {
    return e.unauthorizedError('Autenticação necessária para gerar o checklist.')
  }

  const body = e.requestInfo().body || {}
  const empresaId = String(body.empresa_id || '').trim()
  if (!empresaId) {
    return e.badRequestError('Informe a empresa (empresa_id) para gerar o checklist.')
  }

  // Permissão: dono da empresa, master (nível ou e-mail) ou superuser.
  const emailLogado = String(authUser.getString('email') || '').toLowerCase()
  const nivelLogado = String(authUser.getString('nivel_acesso') || '').toLowerCase()
  const isMaster = nivelLogado === 'master' || emailLogado === 'marcoschagasdiamond@icloud.com'
  const isSuperuser = authUser.collection().name === '_superusers'
  let podeEscrever = isMaster || isSuperuser
  let empresa = null
  try {
    empresa = $app.findRecordById('clientes_empresas', empresaId)
    const donoEmpresa = String(empresa.getString('user_id') || '')
    if (donoEmpresa && donoEmpresa === authUser.id) podeEscrever = true

    // Analista que atende o cliente via vínculo de carteira (clientes/user_id
    // aponta para o analista) — mesmo critério da leitura da tela.
    if (!podeEscrever) {
      const vinculados = $app.findRecordsByFilter('clientes', 'empresa_id = {:eid}', '', 1, 0, {
        eid: empresaId,
      })
      if (vinculados.length > 0) {
        const donoCliente = String(vinculados[0].getString('user_id') || '')
        if (donoCliente && donoCliente === authUser.id) podeEscrever = true
      }
    }
  } catch (errEmpresa) {
    return e.json(404, {
      sucesso: false,
      erro: 'Empresa não encontrada para gerar o checklist.',
    })
  }

  if (!podeEscrever) {
    return e.forbiddenError('Você não tem permissão para gerar o checklist desta empresa.')
  }

  try {
    // 1) Template (empresa = '') e instância existente da empresa
    const templates = $app.findRecordsByFilter(
      'checklist_itens',
      "empresa = ''",
      'bloco,created',
      1000,
      0,
    )
    const existentes = $app.findRecordsByFilter(
      'checklist_itens',
      'empresa = {:eid}',
      '',
      1000,
      0,
      { eid: empresaId },
    )

    const chavesExistentes = {}
    for (let i = 0; i < existentes.length; i++) {
      const it = existentes[i]
      chavesExistentes[it.getString('subsecao') + '|' + it.getString('descricao')] = true
    }

    // 2) Cria em lote dentro de uma transação — só os faltantes
    let criados = 0
    $app.runInTransaction((tx) => {
      for (let i = 0; i < templates.length; i++) {
        const t = templates[i]
        const chave = t.getString('subsecao') + '|' + t.getString('descricao')
        if (chavesExistentes[chave]) continue

        const rec = new Record(tx.findCollectionByNameOrId('checklist_itens'))
        rec.set('empresa', empresaId)
        rec.set('user_id', authUser.id)
        rec.set('template_id', t.id)
        rec.set('bloco', t.getInt('bloco'))
        rec.set('area', t.getString('area'))
        rec.set('subsecao', t.getString('subsecao'))
        rec.set('descricao', t.getString('descricao'))
        rec.set('prazo', t.getString('prazo'))
        rec.set('responsavel', t.getString('responsavel'))
        rec.set('criticidade', t.getString('criticidade'))
        rec.set('status', 'pendente')
        rec.set('data_conclusao', '')
        rec.set('observacao', '')
        rec.set('evidencia', t.getString('evidencia'))
        tx.save(rec)
        criados++
      }
    })

    return e.json(200, {
      sucesso: true,
      criados: criados,
      total: existentes.length + criados,
    })
  } catch (err) {
    console.log('[Checklist] erro na geração em lote:', err)
    return e.json(500, {
      sucesso: false,
      erro: 'Erro interno ao gerar o checklist em lote.',
    })
  }
})
