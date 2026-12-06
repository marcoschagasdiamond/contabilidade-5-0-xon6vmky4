/**
 * Radar Tributário — três novas fontes de consulta no Painel de Fontes da /legislacao:
 * Receita Federal (normas.receita.fazenda.gov.br), PGFN (gov.br/pgfn) e CARF (jurisprudência).
 *
 * Idempotente: faz o seed de cada fonte somente se ainda não existir registro com o mesmo
 * nome (no-op em banco já seedado). Não toca nas fontes Senado e Câmara existentes.
 *
 * Acesso da coleção radar_fontes permanece SOMENTE master (regras definidas na migração 0079).
 */
migrate(
  (app) => {
    // A coleção radar_fontes é criada pela migração 0079; aqui só registramos as NOVAS fontes.
    // Se a coleção não existir (nunca deveria — 0079 precede esta), nada é feito.
    let colFontes = null
    try {
      colFontes = app.findCollectionByNameOrId('radar_fontes')
    } catch (_) {
      console.log(
        '[Migração 0087] Coleção radar_fontes não encontrada — nada a seedar (0079 ausente?).',
      )
      return
    }

    const novasFontes = [
      {
        nome: 'Receita Federal (Normas RFB)',
        ativa: true,
        ordem: 3,
      },
      {
        nome: 'PGFN (Normas da Procuradoria)',
        ativa: true,
        ordem: 4,
      },
      {
        nome: 'CARF (Jurisprudência)',
        // A consulta automática de acórdãos do CARF não é viável hoje: o painel Sincon é
        // JSF com viewState (sem API pública de máquina) e o endpoint Solr acordaos.economia.gov.br
        // responde 404. A fonte entra DESATIVADA (desativável no painel), sem inventar dados.
        ativa: false,
        ordem: 5,
      },
    ]

    let seedadas = 0
    for (let i = 0; i < novasFontes.length; i++) {
      const fNova = novasFontes[i]
      let jaExiste = null
      try {
        jaExiste = app.findFirstRecordByFilter('radar_fontes', 'nome = "' + fNova.nome + '"')
      } catch (_) {}
      if (jaExiste) continue
      const rec = new Record(colFontes)
      rec.set('nome', fNova.nome)
      rec.set('ativa', fNova.ativa)
      rec.set('ordem', fNova.ordem)
      app.save(rec)
      seedadas++
      console.log('[Migração 0087] Fonte seedada: ' + fNova.nome + ' (ativa=' + fNova.ativa + ')')
    }
    console.log(
      '[Migração 0087] Seed de novas fontes do Radar concluído (' + seedadas + ' nova(s)).',
    )
  },
  (app) => {
    // Revert: remove apenas as três fontes desta migração (Senado e Câmara ficam).
    const nomes = [
      'Receita Federal (Normas RFB)',
      'PGFN (Normas da Procuradoria)',
      'CARF (Jurisprudência)',
    ]
    for (let i = 0; i < nomes.length; i++) {
      try {
        const rec = app.findFirstRecordByFilter('radar_fontes', 'nome = "' + nomes[i] + '"')
        if (rec) app.delete(rec)
      } catch (_) {}
    }
  },
)
