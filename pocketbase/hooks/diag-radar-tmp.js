/// <reference path="../pb_data/types.d.ts" />

/**
 * ARTEFATO TEMPORÁRIO DE DIAGNÓSTICO (remover após validação).
 * Rota GET /diag-radar-tmp: testa estratégias de captura RFB (Sijut) e PGFN
 * e devolve um resumo textual do que cada uma trouxe (tamanhos, contagens,
 * amostras) — NÃO grava nada, NÃO usa a coleção radar_normas.
 */

routerAdd(
  'GET',
  '/diag-radar-tmp',
  (e) => {
    const out = []

    const tentar = (rotulo, url, headers) => {
      try {
        const res = $http.send({
          url: url,
          method: 'GET',
          timeout: 20,
          headers: Object.assign(
            {
              'User-Agent':
                'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
              Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'Accept-Language': 'pt-BR,pt;q=0.9',
            },
            headers || {},
          ),
        })
        const html = String((res && res.raw) || '')
        const nTr = (html.match(/<tr[\s>]/gi) || []).length
        const nAncoras = (html.match(/<a[^>]+href=/gi) || []).length
        const idAto = html.match(/idAto=(\d+)/i)
        out.push(
          rotulo +
            ': st=' +
            (res ? res.statusCode : '?') +
            ' bytes=' +
            html.length +
            ' tr=' +
            nTr +
            ' ancoras=' +
            nAncoras +
            (idAto ? ' idAto=' + idAto[1] : ''),
        )
        return html
      } catch (err) {
        out.push(rotulo + ': ERRO ' + err)
        return ''
      }
    }

    // ---- RFB ----
    const urlRfb =
      'https://normas.receita.fazenda.gov.br/sijut2consulta/consulta.action?optOrdem=Publicacao_DESC&tipoData=2&termoBusca=' +
      encodeURIComponent('IBS')
    const htmlRfb = tentar('RFB nav', urlRfb)
    // amostra do miolo (se houver tabela)
    if (htmlRfb && /<tr[\s>]/i.test(htmlRfb)) {
      const idx = htmlRfb.toLowerCase().indexOf('<tr')
      out.push('RFB amostra: ' + htmlRfb.slice(idx, idx + 500).replace(/\s+/g, ' '))
    } else {
      out.push('RFB sem tabela; head: ' + htmlRfb.slice(0, 300).replace(/\s+/g, ' '))
    }

    // ---- PGFN @@search ----
    const urlPgfn =
      'https://www.gov.br/pgfn/@@search?SearchableText=' + encodeURIComponent('reforma tributaria')
    const htmlPgfn = tentar('PGFN @@search', urlPgfn)
    // quais hrefs existem?
    const hrefs = {}
    const re = /<a[^>]+href="([^"]+)"/gi
    let m
    while ((m = re.exec(htmlPgfn)) !== null) {
      const h = m[1]
      if (h.indexOf('/pgfn/') !== -1 || h.indexOf('http') === 0) {
        const chave = h.slice(0, 60)
        hrefs[chave] = (hrefs[chave] || 0) + 1
      }
    }
    out.push('PGFN hrefs: ' + JSON.stringify(hrefs).slice(0, 800))

    // ---- PGFN notícias (sempre server-side no Plone) ----
    tentar('PGFN noticias', 'https://www.gov.br/pgfn/pt-br/assuntos/noticias')

    const texto = out.join('\n')
    return e.json(200, { texto: texto })
  },
  null,
)
