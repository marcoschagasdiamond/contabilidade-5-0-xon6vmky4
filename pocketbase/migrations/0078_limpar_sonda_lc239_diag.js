// Migration 0078 — Remove registros de teste da sonda de diagnóstico do Radar
// (fonte 'Sonda LC239 diag') da coleção notificacoes_tributarias.
//
// Contexto: uma sonda de diagnóstico usada para validar a detecção da LC 239/2026
// gravou ~90 notificações de teste, algumas com email_enviado=true. Elas aparecem
// no Radar da /legislacao como se fossem normas reais.
//
// Regra: APAGA somente registros cuja fonte é exatamente 'Sonda LC239 diag'
// (case-insensitive, tolerando espaços nas bordas). Qualquer outra fonte —
// 'API de Normas do Senado', 'STF - Plenário', 'TCU - Sessão 28/10/2026' etc. —
// é preservada. Idempotente: em banco já limpo ou vazio, não faz nada.

migrate(
  (app) => {
    const removidos = []
    let pagina = 1
    const POR_PAGINA = 200

    // Loop de páginas: apaga tudo que casar, incluindo mais de uma página.
    for (;;) {
      let registros = []
      try {
        registros = app.findRecordsByFilter(
          'notificacoes_tributarias',
          "fonte ~ 'Sonda LC239 diag'",
          '-created',
          POR_PAGINA,
          (pagina - 1) * POR_PAGINA,
        )
      } catch (_) {
        registros = []
      }
      if (!registros || registros.length === 0) break

      for (let i = 0; i < registros.length; i++) {
        const rec = registros[i]
        const fonte = String(rec.getString('fonte') || '')
          .trim()
          .toLowerCase()
        // Blindagem dupla: apaga SOMENTE se a fonte for exatamente a da sonda.
        if (fonte !== 'sonda lc239 diag') continue
        removidos.push(rec.id)
        try {
          app.delete(rec)
        } catch (errDel) {
          console.log('[0078] falha ao apagar notificação ' + rec.id + ':', errDel)
        }
      }
      pagina++
      // Guarda de segurança: nunca passa de 30 páginas (6000 registros).
      if (pagina > 30) break
    }

    console.log(
      '[0078] notificações de teste da sonda removidas: ' + removidos.length + ' registro(s)',
    )
  },
  // Down: no-op — remoção de dado de teste não é revertida
  (app) => {},
)
