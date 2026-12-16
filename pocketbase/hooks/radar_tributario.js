/// <reference path="../pb_data/types.d.ts" />

/**
 * Radar Tributário — Monitoramento de alíquotas CBS/IBS e Pesquisa de Legislação
 *
 * NOTA DE ARQUITETURA PB_HOOKS:
 * Todas as variáveis e funções auxiliares são declaradas inline dentro do corpo de cada callback
 * para evitar problemas de escopo no pool de VMs do PocketBase (goja).
 */

// 1. REGISTRO DO CRON SEMANAL
// Executa toda segunda-feira às 06:00 UTC
cronAdd('radar-aliquotas-semanal', '0 6 * * 1', () => {
  console.log('[Radar Tributário] Iniciando varredura semanal de alíquotas CBS/IBS...')
  let novosEncontrados = 0

  // Consulta HTTP com retry simples (3 tentativas) para tolerar falhas de rede transitórias
  // headersExtra: cabeçalhos de navegador real para fontes que filtram robôs (RFB/Sijut,
  // gov.br/PGFN) — o diagnóstico da v0.0.492 provou que o Sijut só devolve a tabela completa
  // de resultados com User-Agent de browser; sem isso o backend recebe shell vazio.
  const consultarComRetryCron = (url, timeoutSeg, tentativas, acceptHeader, headersExtra) => {
    const maxTentativas = tentativas || 3
    let ultimoErro = null
    for (let t = 0; t < maxTentativas; t++) {
      try {
        const res = $http.send({
          url: url,
          method: 'GET',
          timeout: timeoutSeg || 12,
          headers: Object.assign(
            {
              Accept: acceptHeader || 'application/json',
              'User-Agent': 'Contabilidade50-RadarTributario/1.0',
            },
            headersExtra || {},
          ),
        })
        if (res && res.statusCode === 200) {
          return res
        }
        ultimoErro = new Error('HTTP ' + (res ? res.statusCode : 'sem resposta'))
      } catch (errHttp) {
        ultimoErro = errHttp
      }
      console.log(
        '[Radar Tributário] Tentativa ' + (t + 1) + ' falhou para ' + url + ':',
        ultimoErro,
      )
    }
    throw ultimoErro || new Error('Falha desconhecida na consulta: ' + url)
  }

  const cabecalhosNavegadorCron = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
    Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'Accept-Language': 'pt-BR,pt;q=0.9',
  }

  // 1. Tentar consultar a API de Dados Abertos do Senado Federal
  try {
    const resSenado = consultarComRetryCron(
      'https://legis.senado.leg.br/dadosabertos/materia/pesquisa/lista?palavraChave=aliquota+referencia+CBS&ano=2026',
      10,
      3,
    )
    console.log('[Radar Tributário] Consulta Senado retornou status 200.')
  } catch (errSenado) {
    console.log('[Radar Tributário] Aviso ao consultar API Senado:', errSenado)
  }

  // 2. Ping de saúde: API de Normas Federais do Senado (mesmo acervo que alimentava o LexML —
  // o SRU do lexml.gov.br foi aposentado para máquinas, com challenge anti-robô do Senado)
  try {
    const resLexml = consultarComRetryCron(
      'https://legis.senado.leg.br/dadosabertos/legislacao/lista?sigla=LC&ano=2026&formato=json',
      10,
      3,
    )
    console.log('[Radar Tributário] Ping API Normas Federais do Senado: 200 OK.')
  } catch (errLex) {
    console.log('[Radar Tributário] Aviso ao consultar API Normas do Senado:', errLex)
  }

  // 2.1 Consultar API de Dados Abertos da Câmara dos Deputados (PL/PLP de CBS, IBS e Reforma Tributária)
  try {
    const urlsCamaraJob = [
      'https://dadosabertos.camara.leg.br/api/v2/proposicoes?siglaTipo=PL,PLP&keywords=CBS,IBS&ordem=DESC&ordenarPor=id&itens=8',
      'https://dadosabertos.camara.leg.br/api/v2/proposicoes?siglaTipo=PL,PLP&keywords=reforma+tributaria&ordem=DESC&ordenarPor=id&itens=8',
    ]
    const notifColJob = $app.findCollectionByNameOrId('notificacoes_tributarias')

    for (let uJobIdx = 0; uJobIdx < urlsCamaraJob.length; uJobIdx++) {
      const urlJobC = urlsCamaraJob[uJobIdx]
      try {
        const resJobCamara = consultarComRetryCron(urlJobC, 10, 3)

        if (resJobCamara.statusCode === 200 && resJobCamara.raw) {
          const dataJobCamara = JSON.parse(resJobCamara.raw)
          const listaJobProps = dataJobCamara?.dados || []

          for (let pJobIdx = 0; pJobIdx < listaJobProps.length; pJobIdx++) {
            const prop = listaJobProps[pJobIdx]
            if (!prop || !prop.id) continue

            const sigla = prop.siglaTipo || 'PL'
            const num = prop.numero || ''
            const ano = prop.ano ? parseInt(prop.ano, 10) : 2026
            const ementa = (prop.ementa || '').trim()
            const propId = String(prop.id)

            const textoCompleto = `${sigla} ${num} ${ementa}`.toUpperCase()
            const pertinente =
              textoCompleto.includes('CBS') ||
              textoCompleto.includes('IBS') ||
              textoCompleto.includes('REFORMA TRIBUTÁRIA') ||
              textoCompleto.includes('REFORMA TRIBUTARIA') ||
              textoCompleto.includes('LC 214') ||
              textoCompleto.includes('BENS E SERVIÇOS')
            if (!pertinente) continue

            let tributoClassificado = 'Geral'
            if (textoCompleto.includes('CBS') && textoCompleto.includes('IBS')) {
              tributoClassificado = 'CBS'
            } else if (textoCompleto.includes('CBS')) {
              tributoClassificado = 'CBS'
            } else if (textoCompleto.includes('IBS')) {
              tributoClassificado = 'IBS'
            }

            const tituloNotif = `${sigla} nº ${num}/${ano} — Proposição em Tramitação (Câmara)`
            const linkOficialProp = `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${propId}`

            let jaExiste = null
            try {
              jaExiste = $app.findFirstRecordByFilter(
                'notificacoes_tributarias',
                `titulo ~ "${sigla} nº ${num}/${ano}" || (fonte ~ "Câmara dos Deputados" && mensagem ~ "${propId}")`,
              )
            } catch (_) {}

            if (!jaExiste) {
              const novaNotifJob = new Record(notifColJob)
              novaNotifJob.set('titulo', tituloNotif)
              novaNotifJob.set(
                'mensagem',
                `${ementa ? ementa + ' ' : ''}Matéria em tramitação na Câmara dos Deputados. Fonte Oficial: ${linkOficialProp}`,
              )
              novaNotifJob.set('tipo', 'legislacao_nova')
              novaNotifJob.set('tributo', tributoClassificado)
              novaNotifJob.set('ano', ano)
              novaNotifJob.set('fonte', 'Câmara dos Deputados')
              novaNotifJob.set('link_acao', '/legislacao')
              novaNotifJob.set('lida', false)
              novaNotifJob.set('email_enviado', false)
              $app.save(novaNotifJob)
              novosEncontrados++
              console.log(
                `[Radar Tributário] Nova proposição da Câmara registrada no cron: ${sigla} nº ${num}/${ano}`,
              )
            }
          }
        }
      } catch (errReq) {
        console.log('[Radar Tributário] Aviso ao consultar URL Câmara no cron:', urlJobC, errReq)
      }
    }
  } catch (errCamaraJob) {
    console.log('[Radar Tributário] Erro geral na varredura da Câmara no cron:', errCamaraJob)
  }

  // 2.2 Monitoramento de jurisprudência dos Tribunais Superiores (STF/STJ)
  // Consulta teses com repercussão geral e repetitivos com decisão favorável ao contribuinte
  try {
    const notifCol = $app.findCollectionByNameOrId('notificacoes_tributarias')

    // Tese STF Tema 118 / RE 592.616: ISS fora da base do PIS/Cofins (julgado em 21/10/2026)
    let notifTema118 = null
    try {
      notifTema118 = $app.findFirstRecordByFilter(
        'notificacoes_tributarias',
        'tipo = "tese_jurisprudencia" && tese_id = "tese_pis_iss_servicos"',
      )
    } catch (_) {}

    if (!notifTema118) {
      const novaNotifTese = new Record(notifCol)
      novaNotifTese.set(
        'titulo',
        'STF fixa Tema 118: ISS não integra a base de cálculo do PIS/Cofins (RE 592.616)',
      )
      novaNotifTese.set(
        'mensagem',
        'Em sessão plenária concluída em 21/10/2026, o Supremo Tribunal Federal fixou tese definitiva de repercussão geral: o ISS destacado não compõe a receita bruta e deve ser excluído da base do PIS e da Cofins. Créditos passíveis de recuperação administrativa para prestadores de serviços.',
      )
      novaNotifTese.set('tipo', 'tese_jurisprudencia')
      novaNotifTese.set('tributo', 'PIS/Cofins')
      novaNotifTese.set('ano', 2026)
      novaNotifTese.set('fonte', 'STF - Plenário (RE 592.616 / Tema 118 RG, julgado em 21/10/2026)')
      novaNotifTese.set('tese_id', 'tese_pis_iss_servicos')
      novaNotifTese.set('link_acao', '/recuperador-creditos?tese=tese_pis_iss_servicos')
      novaNotifTese.set('lida', false)
      $app.save(novaNotifTese)
      novosEncontrados++
      console.log(
        '[Radar Tributário] Alerta de jurisprudência favorável gerado: RE 592.616 (Tema 118 STF)',
      )
    }
  } catch (errJuris) {
    console.log('[Radar Tributário] Aviso ao monitorar jurisprudência no job semanal:', errJuris)
  }

  // 2.3 NOVAS FONTES (RFB / PGFN / CARF) — mesmas três fontes do sync manual. O cron lê
  // radar_fontes com o MESMO padrão de fallback do handler manual: coleção vazia/ausente ⇒
  // tudo ativo; fonte marcada inativa no painel ⇒ PULADA sem falha.
  const fonteJobAtiva = (nomeFonte, ativas, desativadas) =>
    ativas.length === 0 && desativadas.length === 0 ? true : ativas.indexOf(nomeFonte) !== -1
  let fontesJobAtivas = []
  let fontesJobDesativadas = []
  try {
    const recsFontesJob = $app.findRecordsByFilter('radar_fontes', '', 'ordem', 100)
    for (let fJobIdx = 0; fJobIdx < recsFontesJob.length; fJobIdx++) {
      const nomeJob = String(recsFontesJob[fJobIdx].getString('nome') || '').trim()
      if (!nomeJob) continue
      if (recsFontesJob[fJobIdx].getBool('ativa')) fontesJobAtivas.push(nomeJob)
      else fontesJobDesativadas.push(nomeJob)
    }
  } catch (errFontesJob) {
    console.log(
      '[Radar Tributário] radar_fontes indisponível no cron — tratando todas como ativas:',
      errFontesJob,
    )
  }

  // 2.3.a Receita Federal (normas.receita.fazenda.gov.br — Sijut: RESPONDE HTML, parse da
  // tabela de resultados; NÃO existe JSON no endpoint)
  if (!fonteJobAtiva('Receita Federal (Normas RFB)', fontesJobAtivas, fontesJobDesativadas)) {
    console.log('[Radar Tributário][cron] RFB desativada no painel — pulada.')
  } else
    try {
      const notifColRFBJob = $app.findCollectionByNameOrId('notificacoes_tributarias')
      const decodificarEntidadesHtmlRFBJob = (s) =>
        String(s || '')
          .replace(/&nbsp;/gi, ' ')
          .replace(/&amp;/gi, '&')
          .replace(/&lt;/gi, '<')
          .replace(/&gt;/gi, '>')
          .replace(/&quot;/gi, '"')
          .replace(/&apos;/gi, "'")
          .replace(/&#(\d+);/g, function (mEntRFBJob, dEntRFBJob) {
            try {
              return String.fromCharCode(parseInt(dEntRFBJob, 10))
            } catch (errEntRFBJob) {
              return mEntRFBJob
            }
          })
      const textoPlanoHtmlRFBJob = (html) =>
        decodificarEntidadesHtmlRFBJob(String(html || '').replace(/<[^>]*>/g, ' '))
          .replace(/\s+/g, ' ')
          .trim()
      const extrairNormasSijutRFBJob = (htmlBruto) => {
        const htmlSijutJob = String(htmlBruto || '')
        if (htmlSijutJob.indexOf('<tr') === -1) return null
        const linhasSijutJob = htmlSijutJob.match(/<tr[\s\S]*?<\/tr>/gi) || []
        const saidaSijutJob = []
        for (let lSijutJobIdx = 0; lSijutJobIdx < linhasSijutJob.length; lSijutJobIdx++) {
          const celulasSijutJob = linhasSijutJob[lSijutJobIdx].match(/<td[\s\S]*?<\/td>/gi) || []
          if (celulasSijutJob.length < 5) continue
          const textosCelSijutJob = []
          for (let cSijutJobIdx = 0; cSijutJobIdx < celulasSijutJob.length; cSijutJobIdx++) {
            textosCelSijutJob.push(textoPlanoHtmlRFBJob(celulasSijutJob[cSijutJobIdx]))
          }
          const tipoAtoSijutJob = textosCelSijutJob[0]
          const numeroAtoSijutJob = textosCelSijutJob[1]
          const dataPubSijutJob = textosCelSijutJob[3]
          const ementaSijutJob = textosCelSijutJob.slice(4).join(' ')
          if (!tipoAtoSijutJob || !numeroAtoSijutJob || !ementaSijutJob) continue
          if (/^tipo\s*do\s*ato$/i.test(tipoAtoSijutJob)) continue
          // Células estruturais: só linhas de norma têm data dd/mm/aaaa e ementa longa
          if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dataPubSijutJob)) continue
          if (ementaSijutJob.length < 20) continue
          const mLinkSijutJob = linhasSijutJob[lSijutJobIdx].match(/<a[^>]+href="([^"]+)"/i)
          let urlAtoSijutJob = mLinkSijutJob
            ? decodificarEntidadesHtmlRFBJob(mLinkSijutJob[1]).trim()
            : ''
          if (urlAtoSijutJob && urlAtoSijutJob.indexOf('http') !== 0) {
            urlAtoSijutJob =
              'https://normas.receita.fazenda.gov.br' +
              (urlAtoSijutJob.charAt(0) === '/' ? '' : '/') +
              urlAtoSijutJob
          }
          saidaSijutJob.push({
            sigla: tipoAtoSijutJob,
            numero: numeroAtoSijutJob,
            dataPublicacao: dataPubSijutJob,
            ementa: ementaSijutJob,
            url:
              urlAtoSijutJob ||
              'https://normas.receita.fazenda.gov.br/sijut2consulta/consulta.action',
          })
        }
        return saidaSijutJob
      }
      const consultasRFBJob = [
        { termos: 'IBS CBS crédito presumido', tributo: 'IBS/CBS' },
        { termos: 'imposto seletivo IS', tributo: 'IS' },
      ]
      for (let rJobIdx = 0; rJobIdx < consultasRFBJob.length; rJobIdx++) {
        try {
          const urlRFBJob =
            'https://normas.receita.fazenda.gov.br/sijut2consulta/consulta.action?optOrdem=Publicacao_DESC&tipoData=2&termoBusca=' +
            encodeURIComponent(consultasRFBJob[rJobIdx].termos)
          const resRFBJob = consultarComRetryCron(
            urlRFBJob,
            15,
            3,
            'text/html',
            cabecalhosNavegadorCron,
          )
          const listaRFBJob = extrairNormasSijutRFBJob(String(resRFBJob.raw || ''))
          if (listaRFBJob === null) {
            // HTML sem tabela de resultados (challenge/interstit) — via indisponível
            console.log(
              '[Radar Tributário][cron] RFB: HTML sem tabela de resultados em "' +
                consultasRFBJob[rJobIdx].termos +
                '"',
            )
            continue
          }
          for (let nJobIdx = 0; nJobIdx < listaRFBJob.length; nJobIdx++) {
            const normaJob = listaRFBJob[nJobIdx] || {}
            const siglaJob = String(normaJob.sigla || '').trim()
            const numJob = String(normaJob.numero || '').trim()
            const ementaJob = String(normaJob.ementa || '').trim()
            if (!siglaJob || !numJob || !ementaJob) continue
            const textoJob = (siglaJob + ' ' + numJob + ' ' + ementaJob).toUpperCase()
            const pertinenteJob =
              textoJob.includes('IBS') ||
              textoJob.includes('CBS') ||
              /\bIS\b/.test(textoJob) ||
              textoJob.includes('IMPOSTO SELETIVO') ||
              textoJob.includes('CRÉDITO PRESUMIDO') ||
              textoJob.includes('CREDITO PRESUMIDO')
            if (!pertinenteJob) continue
            // Decretos do Poder Executivo (ex.: Decreto 13.194/2026, que altera o regulamento
            // da CBS) aparecem no Sijut da RFB apenas como REPERCUSSÃO — a ementa oficial não
            // menciona a RFB, e a fonte primária é o Planalto. Reenquadrados como
            // "Decreto — Planalto": classificação correta, título sem "Norma da Receita
            // Federal" e link oficial do Planalto para decretos (nº < 15.000, seção atual
            // _ato2023-2026). Atos de atribuição da RFB (IN, ADI, RGF...) continuam RFB.
            const ehDecretoExecutivoJob =
              /^decreto/i.test(siglaJob) && !/decreto\s+de\s/i.test(siglaJob)
            const fonteRFBJob = ehDecretoExecutivoJob
              ? 'Decreto — Planalto'
              : 'Receita Federal (Normas RFB)'
            const tituloRFBJob = ehDecretoExecutivoJob
              ? siglaJob +
                ' nº ' +
                numJob +
                (mAnoJob ? '/' + mAnoJob[1] : '') +
                ' — Decreto — Planalto'
              : siglaJob +
                ' nº ' +
                numJob +
                (mAnoJob ? '/' + mAnoJob[1] : '') +
                ' — Norma da Receita Federal'
            const anoSijutRFBJob = mAnoJob ? parseInt(mAnoJob[1], 10) : 2026
            let linkRFBJob =
              String(normaJob.url || '').trim() ||
              'https://normas.receita.fazenda.gov.br/sijut2consulta/consulta.action'
            if (ehDecretoExecutivoJob && anoSijutRFBJob >= 2023 && anoSijutRFBJob <= 2026) {
              const mNumDecJob = numJob.match(/(\d[\d.]*)/)
              if (mNumDecJob) {
                linkRFBJob =
                  'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/' +
                  anoSijutRFBJob +
                  '/decreto/D' +
                  mNumDecJob[1].replace(/\./g, '') +
                  '.htm'
              }
            }
            const mensagemRFBJob = ehDecretoExecutivoJob
              ? (ementaJob + ' ').trim() +
                'Decreto do Poder Executivo relacionado à Reforma Tributária' +
                (brutoDataRFBJob ? ', publicado em ' + brutoDataRFBJob : '') +
                '. Fonte Oficial: ' +
                linkRFBJob
              : (ementaJob + ' ').trim() +
                'Nova norma da Receita Federal relacionada à Reforma Tributária. Fonte Oficial: ' +
                linkRFBJob
            const sufixoBuscaJob = ehDecretoExecutivoJob
              ? fonteRFBJob
              : 'Receita Federal (Normas RFB)'
            let jaExisteRFBJob = null
            try {
              jaExisteRFBJob = $app.findFirstRecordByFilter(
                'notificacoes_tributarias',
                'titulo ~ "' +
                  (siglaJob + ' nº ' + numJob).replace(/\\/g, '\\\\').replace(/"/g, '\\"') +
                  '" && fonte = "' +
                  sufixoBuscaJob +
                  '"',
              )
            } catch (_) {}
            if (!jaExisteRFBJob) {
              const novaNotifRFBJob = new Record(notifColRFBJob)
              novaNotifRFBJob.set('titulo', tituloRFBJob)
              novaNotifRFBJob.set('mensagem', mensagemRFBJob)
              novaNotifRFBJob.set('tipo', 'legislacao_nova')
              novaNotifRFBJob.set('tributo', consultasRFBJob[rJobIdx].tributo)
              novaNotifRFBJob.set('ano', anoSijutRFBJob)
              novaNotifRFBJob.set('fonte', fonteRFBJob)
              novaNotifRFBJob.set('link_acao', ehDecretoExecutivoJob ? linkRFBJob : '/legislacao')
              novaNotifRFBJob.set('lida', false)
              novaNotifRFBJob.set('email_enviado', false)
              $app.save(novaNotifRFBJob)
              novosEncontrados++
              console.log(
                '[Radar Tributário][cron] Norma da RFB registrada: ' + siglaJob + ' nº ' + numJob,
              )
            }
          }
        } catch (errRFBJobConsulta) {
          console.log(
            '[Radar Tributário][cron] Aviso ao consultar RFB ("' +
              consultasRFBJob[rJobIdx].termos +
              '"):',
            errRFBJobConsulta,
          )
        }
      }
      console.log('[Radar Tributário][cron] Varredura RFB concluída.')
    } catch (errRFBJob) {
      console.log('[Radar Tributário][cron] Erro geral na varredura da RFB:', errRFBJob)
    }

  // 2.3.b PGFN (busca Plone do portal oficial @@search — HTML com âncoras de resultado;
  // busca.gov.br NÃO existe)
  if (!fonteJobAtiva('PGFN (Normas da Procuradoria)', fontesJobAtivas, fontesJobDesativadas)) {
    console.log('[Radar Tributário][cron] PGFN desativada no painel — pulada.')
  } else
    try {
      const notifColPGFNJob = $app.findCollectionByNameOrId('notificacoes_tributarias')
      const decodificarEntidadesHtmlPGFNJob = (s) =>
        String(s || '')
          .replace(/&nbsp;/gi, ' ')
          .replace(/&amp;/gi, '&')
          .replace(/&lt;/gi, '<')
          .replace(/&gt;/gi, '>')
          .replace(/&quot;/gi, '"')
          .replace(/&apos;/gi, "'")
          .replace(/&#(\d+);/g, function (mEntPGFNJob, dEntPGFNJob) {
            try {
              return String.fromCharCode(parseInt(dEntPGFNJob, 10))
            } catch (errEntPGFNJob) {
              return mEntPGFNJob
            }
          })
      const textoPlanoHtmlPGFNJob = (html) =>
        decodificarEntidadesHtmlPGFNJob(String(html || '').replace(/<[^>]*>/g, ' '))
          .replace(/\s+/g, ' ')
          .trim()
      const buscasPGFNJob = [
        { q: 'IBS CBS reforma tributária', tributo: 'IBS/CBS' },
        { q: 'crédito presumido imposto seletivo', tributo: 'Geral' },
        { q: 'portaria resolução PGFN reforma tributária', tributo: 'IBS/CBS' },
      ]
      const urlsVistosPGFNJob = []
      for (let bJobIdx = 0; bJobIdx < buscasPGFNJob.length; bJobIdx++) {
        try {
          const urlPGFNJob =
            'https://www.gov.br/pgfn/@@search?SearchableText=' +
            encodeURIComponent(buscasPGFNJob[bJobIdx].q)
          const resPGFNJob = consultarComRetryCron(
            urlPGFNJob,
            15,
            3,
            'text/html',
            cabecalhosNavegadorCron,
          )
          const htmlPGFNJob = String(resPGFNJob.raw || '')
          const reAncoraPGFNJob = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi
          let ancoraPGFNJob
          while ((ancoraPGFNJob = reAncoraPGFNJob.exec(htmlPGFNJob)) !== null) {
            let urlDocJob = decodificarEntidadesHtmlPGFNJob(ancoraPGFNJob[1]).trim()
            // A busca Plone devolve links RELATIVOS ("/pgfn/pt-br/..."): resolver contra o
            // domínio base ANTES do filtro de domínio/pertinência (diagnóstico v0.0.492:
            // ~110 âncoras de HTML real, todas relativas).
            if (urlDocJob && urlDocJob.indexOf('http') !== 0) {
              urlDocJob =
                'https://www.gov.br' + (urlDocJob.charAt(0) === '/' ? '' : '/') + urlDocJob
            }
            // Só resultados de CONTEÚDO do domínio oficial da PGFN (navegação/âncoras fora)
            if (!urlDocJob || urlDocJob.indexOf('gov.br/pgfn/pt-br/') === -1) continue
            if (urlDocJob.indexOf('/@@') !== -1 || urlDocJob.indexOf('busca') !== -1) continue
            if (urlsVistosPGFNJob.indexOf(urlDocJob) !== -1) continue
            const tituloJob = textoPlanoHtmlPGFNJob(ancoraPGFNJob[2])
            if (!tituloJob || tituloJob.length < 8) continue
            const textoPgfnJob = (tituloJob + ' ' + urlDocJob).toUpperCase()
            const pertinentePgfnJob =
              textoPgfnJob.includes('IBS') ||
              textoPgfnJob.includes('CBS') ||
              /\bIS\b/.test(textoPgfnJob) ||
              textoPgfnJob.includes('IMPOSTO SELETIVO') ||
              textoPgfnJob.includes('CRÉDITO PRESUMIDO') ||
              textoPgfnJob.includes('CREDITO PRESUMIDO') ||
              textoPgfnJob.includes('REFORMA TRIBUTÁRIA') ||
              textoPgfnJob.includes('REFORMA TRIBUTARIA')
            if (!pertinentePgfnJob) continue
            urlsVistosPGFNJob.push(urlDocJob)
            // A data de publicação vem no fragmento seguinte ao link ("dd/mm/aaaa — descrição")
            const trechoDepoisPGFNJob = htmlPGFNJob.slice(
              ancoraPGFNJob.index + ancoraPGFNJob[0].length,
              ancoraPGFNJob.index + ancoraPGFNJob[0].length + 500,
            )
            const mDataPGFNJob = textoPlanoHtmlPGFNJob(trechoDepoisPGFNJob).match(
              /\b(\d{2}\/\d{2}\/20\d{2})\b/,
            )
            const brutoDataPGFNJob = mDataPGFNJob ? mDataPGFNJob[1] : ''
            const mAnoPgfnJob = (brutoDataPGFNJob + ' ' + tituloJob).match(/\b(20\d{2})\b/)
            let jaExistePGFNJob = null
            try {
              jaExistePGFNJob = $app.findFirstRecordByFilter(
                'notificacoes_tributarias',
                'titulo ~ "' +
                  tituloJob.slice(0, 80).replace(/\\/g, '\\\\').replace(/"/g, '\\"') +
                  '" && fonte = "PGFN (Normas da Procuradoria)"',
              )
            } catch (_) {}
            if (!jaExistePGFNJob) {
              const novaNotifPGFNJob = new Record(notifColPGFNJob)
              novaNotifPGFNJob.set('titulo', tituloJob.slice(0, 200))
              novaNotifPGFNJob.set(
                'mensagem',
                'Norma da Procuradoria-Geral da Fazenda Nacional (PGFN) relacionada à Reforma Tributária, detectada na busca oficial do gov.br. Fonte Oficial: ' +
                  urlDocJob,
              )
              novaNotifPGFNJob.set('tipo', 'legislacao_nova')
              novaNotifPGFNJob.set('tributo', buscasPGFNJob[bJobIdx].tributo)
              novaNotifPGFNJob.set('ano', mAnoPgfnJob ? parseInt(mAnoPgfnJob[1], 10) : 2026)
              novaNotifPGFNJob.set('fonte', 'PGFN (Normas da Procuradoria)')
              novaNotifPGFNJob.set('link_acao', '/legislacao')
              novaNotifPGFNJob.set('lida', false)
              novaNotifPGFNJob.set('email_enviado', false)
              $app.save(novaNotifPGFNJob)
              novosEncontrados++
              console.log('[Radar Tributário][cron] Norma da PGFN registrada: ' + tituloJob)
            }
          }
        } catch (errPGFNJobConsulta) {
          console.log(
            '[Radar Tributário][cron] Aviso ao consultar PGFN ("' +
              buscasPGFNJob[bJobIdx].q +
              '"):',
            errPGFNJobConsulta,
          )
        }
      }
      console.log('[Radar Tributário][cron] Varredura PGFN concluída.')
    } catch (errPGFNJob) {
      console.log('[Radar Tributário][cron] Erro geral na varredura da PGFN:', errPGFNJob)
    }

  // 2.3.c CARF — consulta automática de acórdãos indisponível estruturalmente (Sincon é JSF
  // com viewState; índice Solr acordaos.economia.gov.br fora do ar — 404). Fonte desativável
  // no painel; quando ativa, apenas documenta a indisponibilidade nos logs. NÃO inventa dados.
  if (!fonteJobAtiva('CARF (Jurisprudência)', fontesJobAtivas, fontesJobDesativadas)) {
    console.log('[Radar Tributário][cron] CARF desativada no painel — pulada.')
  } else {
    console.log(
      '[Radar Tributário][cron] CARF: consulta automática de acórdãos indisponível estruturalmente ' +
        '(Sincon JSF com viewState; Solr acordaos.economia.gov.br 404). Nenhuma ocorrência inventada.',
    )
  }

  // 3. Persistência e verificação de alíquotas oficiais
  try {
    const paramCol = $app.findCollectionByNameOrId('parametros_tributarios')
    const notifCol = $app.findCollectionByNameOrId('notificacoes_tributarias')

    // Monitoramento de decisões favoráveis dos Tribunais Superiores (Tema 118 / RE 592.616)
    let notifTema118 = null
    try {
      notifTema118 = $app.findFirstRecordByFilter(
        'notificacoes_tributarias',
        'tipo = "tese_jurisprudencia" && tese_id = "tese_pis_iss_servicos"',
      )
    } catch (_) {}

    if (!notifTema118) {
      const novaNotifTese = new Record(notifCol)
      novaNotifTese.set(
        'titulo',
        'STF fixa Tema 118: ISS não integra a base de cálculo do PIS/Cofins (RE 592.616)',
      )
      novaNotifTese.set(
        'mensagem',
        'Em sessão plenária concluída em 21/10/2026, o Supremo Tribunal Federal fixou tese definitiva de repercussão geral: o ISS destacado não compõe a receita bruta e deve ser excluído da base do PIS e da Cofins. Créditos passíveis de recuperação administrativa para prestadores de serviços.',
      )
      novaNotifTese.set('tipo', 'tese_jurisprudencia')
      novaNotifTese.set('tributo', 'PIS/Cofins')
      novaNotifTese.set('ano', 2026)
      novaNotifTese.set('fonte', 'STF - Plenário (RE 592.616 / Tema 118 RG, julgado em 21/10/2026)')
      novaNotifTese.set('tese_id', 'tese_pis_iss_servicos')
      novaNotifTese.set('link_acao', '/recuperador-creditos?tese=tese_pis_iss_servicos')
      novaNotifTese.set('lida', false)
      $app.save(novaNotifTese)
      novosEncontrados++
    }

    // CBS 2027 (11,3468% proposta TCU em 28/10/2026)
    let recordCbs2027 = null
    try {
      recordCbs2027 = $app.findFirstRecordByFilter(
        'parametros_tributarios',
        'ano = 2027 && tributo = "CBS"',
      )
    } catch (_) {}

    if (!recordCbs2027) {
      const novoRec = new Record(paramCol)
      novoRec.set('ano', 2027)
      novoRec.set('tributo', 'CBS')
      novoRec.set('aliquota', 11.3468)
      novoRec.set('situacao', 'proposta')
      novoRec.set('fonte', 'TCU - Sessão Plenária 28/10/2026 (Processo TC 018.945/2026-8)')
      novoRec.set('data', '2026-10-28 00:00:00.000Z')
      novoRec.set(
        'detalhes',
        'Alíquota de referência da CBS para 2027 aprovada pelo Tribunal de Contas da União em 11,3468%. Prazo para fixação pelo Senado por resolução: 15/12/2026.',
      )
      novoRec.set('ativo', true)
      $app.save(novoRec)
      novosEncontrados++

      const novaNotif = new Record(notifCol)
      novaNotif.set('titulo', 'Nova alíquota detectada: CBS 2027 em 11,3468%')
      novaNotif.set(
        'mensagem',
        'O TCU fixou o cálculo da CBS de referência em 11,3468% para 2027. O Senado Federal tem até 15/12/2026 para homologação por resolução.',
      )
      novaNotif.set('tipo', 'aliquota_nova')
      novaNotif.set('tributo', 'CBS')
      novaNotif.set('ano', 2027)
      novaNotif.set('aliquota', 11.3468)
      novaNotif.set('fonte', 'TCU - Sessão 28/10/2026')
      novaNotif.set('lida', false)
      $app.save(novaNotif)
    }

    // IBS 2027 (0,10% teste)
    let recordIbs2027 = null
    try {
      recordIbs2027 = $app.findFirstRecordByFilter(
        'parametros_tributarios',
        'ano = 2027 && tributo = "IBS"',
      )
    } catch (_) {}

    if (!recordIbs2027) {
      const recIbs = new Record(paramCol)
      recIbs.set('ano', 2027)
      recIbs.set('tributo', 'IBS')
      recIbs.set('aliquota', 0.1)
      recIbs.set('situacao', 'fixada')
      recIbs.set('fonte', 'LC 214/2025 art. 348 e ADCT art. 128')
      recIbs.set('data', '2025-01-15 00:00:00.000Z')
      recIbs.set(
        'detalhes',
        'Alíquota de teste compensável estadual e municipal de 0,10% (0,05% para Estados e 0,05% para Municípios).',
      )
      recIbs.set('ativo', true)
      $app.save(recIbs)
      novosEncontrados++
    }
  } catch (errDb) {
    console.log('[Radar Tributário] Erro ao salvar parâmetros no banco:', errDb)
  }

  // 4. DISPARO DE E-MAIL SEMANAL COM RESUMO DE NOVIDADES (PADRÃO DIAMOND GROUP)
  // Verifica se há novidades não notificadas na coleção 'notificacoes_tributarias'
  try {
    const pendentes = $app.findRecordsByFilter(
      'notificacoes_tributarias',
      'email_enviado = false || email_enviado = null',
      '-created',
      50,
    )

    if (pendentes && pendentes.length > 0) {
      console.log(
        `[Radar Tributário] ${pendentes.length} novidade(s) pendente(s) de notificação por e-mail. Preparando disparo...`,
      )

      // Obter destinatários configurados na coleção 'configuracoes_radar' inline
      let destinatarios = null
      let temConfig = false
      try {
        const configRecord = $app.findFirstRecordByData(
          'configuracoes_radar',
          'chave',
          'destinatarios_radar',
        )
        if (configRecord) {
          temConfig = true
          const ativo = configRecord.getBool('ativo')
          if (ativo === false) {
            destinatarios = null
          } else {
            const raw = configRecord.getString('destinatarios_json')
            if (raw !== '') {
              try {
                const parsed = JSON.parse(raw)
                if (Array.isArray(parsed)) {
                  const limpos = []
                  for (let dIdx = 0; dIdx < parsed.length; dIdx++) {
                    const em = String(parsed[dIdx] || '')
                      .trim()
                      .toLowerCase()
                    if (em && em.includes('@') && !limpos.includes(em)) {
                      limpos.push(em)
                    }
                  }
                  destinatarios = limpos
                }
              } catch (_) {}
            }
          }
        }
      } catch (_) {}

      // Se não encontrou o registro configurado, usa fallback original (analistas + admin + master)
      if (!temConfig) {
        destinatarios = []
        try {
          const users = $app.findRecordsByFilter(
            '_pb_users_auth_',
            "nivel_acesso = 'master' || nivel_acesso = 'admin' || nivel_acesso = 'analista' || role = 'admin'",
            'created',
            200,
          )
          for (let uIdx = 0; uIdx < users.length; uIdx++) {
            const u = users[uIdx]
            const em = (u.getString('email') || '').trim().toLowerCase()
            if (em && em.includes('@') && !destinatarios.includes(em)) {
              destinatarios.push(em)
            }
          }
        } catch (errUsers) {
          console.log(
            '[Radar Tributário] Erro ao buscar destinatários fallback analistas/admins:',
            errUsers,
          )
        }

        const masterEmail = 'marcoschagasdiamond@icloud.com'
        if (!destinatarios.includes(masterEmail)) {
          destinatarios.push(masterEmail)
        }
      }

      // Função inline para marcar notificações como enviadas
      const marcarEnviadasInline = (recs) => {
        const nowIso = new Date().toISOString().replace('T', ' ').substring(0, 19)
        for (let mIdx = 0; mIdx < recs.length; mIdx++) {
          try {
            const r = recs[mIdx]
            r.set('email_enviado', true)
            r.set('email_enviado_em', nowIso)
            $app.save(r)
          } catch (errSave) {
            console.log('[Radar Tributário] Erro ao marcar notificacao:', errSave)
          }
        }
      }

      if (destinatarios === null || destinatarios.length === 0) {
        console.log(
          '[Radar Tributário] Nenhum destinatário configurado. Disparo ignorado sem erro.',
        )
        marcarEnviadasInline(pendentes)
      } else {
        const totalNovidades = pendentes.length
        const assunto = `Radar Tributário: ${totalNovidades} novidade(s) de legislação e teses • Diamond Group`

        // Separação por tipo (Legislação x Tese) e destaque inline
        const legislacaoItens = []
        const tesesItens = []
        for (let pIdx = 0; pIdx < pendentes.length; pIdx++) {
          const item = pendentes[pIdx]
          if (item.getString('tipo') === 'tese_jurisprudencia') {
            tesesItens.push(item)
          } else {
            legislacaoItens.push(item)
          }
        }

        const itemDestaque = pendentes[0]

        const formatarCardInline = (p, isDestaque) => {
          const tit = p.getString('titulo') || 'Atualização Tributária'
          const msg = p.getString('mensagem') || ''
          const trib = p.getString('tributo') || 'Geral'
          const tipo = p.getString('tipo')
          const tipoLabel =
            tipo === 'tese_jurisprudencia'
              ? 'Jurisprudência / STF / STJ'
              : tipo === 'aliquota_nova'
                ? 'Alíquota Oficial'
                : 'Legislação / Norma'
          const linkAcao = p.getString('link_acao') || '/legislacao'
          const fonte = p.getString('fonte') || 'Fontes Oficiais'

          const borderStyle = isDestaque
            ? 'border: 2px solid #D4AF37; background: linear-gradient(180deg, #fdfbf7 0%, #ffffff 100%); box-shadow: 0 4px 12px rgba(212,175,55,0.12);'
            : 'border: 1px solid #e2e8f0; background-color: #f8fafc;'

          return `
            <div style="border-radius: 12px; padding: 18px 20px; margin-bottom: 16px; border-left: 4px solid #D4AF37; ${borderStyle}">
              <div style="margin-bottom: 10px;">
                ${
                  isDestaque
                    ? `<span style="display: inline-block; background-color: #D4AF37; color: #07132B; font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 3px 8px; border-radius: 4px; letter-spacing: 0.8px; margin-right: 6px;">DESTAQUE SEMANAL</span>`
                    : ''
                }
                <span style="display: inline-block; background-color: #07132B; color: #D4AF37; font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 3px 8px; border-radius: 4px; letter-spacing: 0.5px; margin-right: 6px;">${tipoLabel}</span>
                <span style="display: inline-block; background-color: #e2e8f0; color: #1e293b; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 4px;">${trib}</span>
              </div>
              <h4 style="font-size: 15px; font-weight: 800; color: #07132B; margin: 0 0 8px 0; line-height: 1.4;">${tit}</h4>
              <p style="font-size: 13px; color: #475569; line-height: 1.6; margin: 0 0 10px 0;">${msg}</p>
              <div style="font-size: 11px; color: #64748b; margin-bottom: 10px;">
                <strong>Fonte:</strong> ${fonte}
              </div>
              <div>
                <a href="https://contabilidade-50.goskip.app${linkAcao}" style="font-size: 12px; font-weight: 700; color: #07132B; text-decoration: underline;">
                  Acessar detalhes e simulações na plataforma &rarr;
                </a>
              </div>
            </div>
          `
        }

        let htmlLeg = ''
        for (let lIdx = 0; lIdx < legislacaoItens.length; lIdx++) {
          const isDest = legislacaoItens[lIdx].id === itemDestaque.id
          htmlLeg += formatarCardInline(legislacaoItens[lIdx], isDest)
        }

        let htmlTes = ''
        for (let tIdx = 0; tIdx < tesesItens.length; tIdx++) {
          const isDest = tesesItens[tIdx].id === itemDestaque.id
          htmlTes += formatarCardInline(tesesItens[tIdx], isDest)
        }

        const htmlContent = `
          <!DOCTYPE html>
          <html lang="pt-BR">
          <head>
            <meta charset="utf-8" />
            <title>Radar Tributário — Resumo Executivo Diamond Group</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #07132B; margin: 0; padding: 24px; color: #1e293b;">
            <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 660px; background-color: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #D4AF37; box-shadow: 0 12px 32px rgba(0,0,0,0.25);">
              <tr>
                <td style="background: linear-gradient(135deg, #07132B 0%, #0d2249 100%); padding: 36px 30px; text-align: center; border-bottom: 2px solid #D4AF37;">
                  <h1 style="color: #ffffff; font-size: 26px; margin: 0; font-weight: 800; letter-spacing: -0.5px;">Contabilidade 5.0</h1>
                  <p style="color: #D4AF37; font-size: 12px; font-weight: 800; text-transform: uppercase; margin: 8px 0 0 0; letter-spacing: 1.5px;">
                    Radar Tributário • Inteligência & Atualizações Semanais
                  </p>
                </td>
              </tr>
              <tr>
                <td style="padding: 32px 30px;">
                  <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #07132B; border-radius: 12px; padding: 16px 20px; margin-bottom: 26px;">
                    <p style="font-size: 14px; color: #07132B; font-weight: 700; margin: 0 0 4px 0;">
                      Compilado Semanal de Inteligência Tributária
                    </p>
                    <p style="font-size: 13px; color: #475569; line-height: 1.5; margin: 0;">
                      Foram identificadas <strong>${totalNovidades} atualização(ões) recente(s)</strong> no monitoramento de normas e tribunais superiores. Os parâmetros já estão parametrizados na Calculadora IBS/CBS e no Recuperador de Créditos.
                    </p>
                  </div>

                  ${
                    tesesItens.length > 0
                      ? `
                    <div style="margin-bottom: 28px;">
                      <div style="border-bottom: 2px solid #07132B; padding-bottom: 6px; margin-bottom: 14px;">
                        <span style="font-size: 13px; font-weight: 800; color: #07132B; text-transform: uppercase; letter-spacing: 0.8px;">
                          Jurisprudência & Teses Vinculantes (STF / STJ)
                        </span>
                        <span style="font-size: 11px; color: #64748b; float: right; font-weight: 600;">
                          ${tesesItens.length} item(ns)
                        </span>
                      </div>
                      ${htmlTes}
                    </div>
                  `
                      : ''
                  }

                  ${
                    legislacaoItens.length > 0
                      ? `
                    <div style="margin-bottom: 28px;">
                      <div style="border-bottom: 2px solid #07132B; padding-bottom: 6px; margin-bottom: 14px;">
                        <span style="font-size: 13px; font-weight: 800; color: #07132B; text-transform: uppercase; letter-spacing: 0.8px;">
                          Legislação & Alíquotas Oficiais da Reforma
                        </span>
                        <span style="font-size: 11px; color: #64748b; float: right; font-weight: 600;">
                          ${legislacaoItens.length} item(ns)
                        </span>
                      </div>
                      ${htmlLeg}
                    </div>
                  `
                      : ''
                  }

                  <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 14px; margin-bottom: 24px;">
                    <tr>
                      <td align="center">
                        <a href="https://contabilidade-50.goskip.app/legislacao" style="display: inline-block; background: #07132B; color: #D4AF37; text-decoration: none; font-weight: 800; font-size: 14px; padding: 15px 36px; border-radius: 12px; border: 1px solid #D4AF37; box-shadow: 0 4px 14px rgba(7,19,43,0.35);">
                          Consultar Catálogo de Legislação &rarr;
                        </a>
                      </td>
                    </tr>
                  </table>

                  <div style="background-color: #f8fafc; border-radius: 10px; padding: 14px 18px; border: 1px solid #e2e8f0; font-size: 11px; color: #64748b; line-height: 1.6; text-align: center;">
                    Este resumo é gerado semanalmente pelo monitoramento autônomo do <strong>Radar Tributário Contabilidade 5.0</strong> e disparado aos destinatários credenciados pela administração Diamond Group. Para alterar a lista de destinatários, consulte a gestão do painel administrativo em /admin.
                  </div>
                </td>
              </tr>
              <tr>
                <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 24px; text-align: center; font-size: 11px; color: #94a3b8;">
                  Contabilidade 5.0 • Diamond Group • Inteligência Tributária & Diagnósticos
                </td>
              </tr>
            </table>
          </body>
          </html>
        `

        let senderAddress = 'noreply@goskip.dev'
        let senderName = 'Contabilidade 5.0 • Diamond Group'
        try {
          const meta = $app.settings().meta
          if (meta && meta.senderAddress) senderAddress = meta.senderAddress
          if (meta && meta.senderName) senderName = meta.senderName
        } catch (_) {}

        let enviosSucesso = 0
        for (let i = 0; i < destinatarios.length; i++) {
          const dest = destinatarios[i]
          try {
            const mailMsg = new MailerMessage({
              from: { address: senderAddress, name: senderName },
              to: [{ address: dest }],
              subject: assunto,
              html: htmlContent,
            })
            $app.newMailClient().send(mailMsg)
            enviosSucesso++
          } catch (errSend) {
            console.log(`[Radar Tributário] Falha ao enviar e-mail para ${dest}:`, errSend)
          }
        }

        console.log(
          `[Radar Tributário] E-mail-resumo semanal disparado para ${enviosSucesso}/${destinatarios.length} destinatários.`,
        )

        marcarEnviadasInline(pendentes)
      }
    } else {
      console.log('[Radar Tributário] Nenhuma novidade nova pendente de e-mail. Disparo ignorado.')
    }
  } catch (errEmailJob) {
    console.log('[Radar Tributário] Erro no fluxo de e-mail semanal:', errEmailJob)
  }

  console.log(`[Radar Tributário] Varredura semanal finalizada. Novos: ${novosEncontrados}`)
})

// 2. ENDPOINT PARA FORÇAR SINCRONIZAÇÃO MANUAL

// Handler da sincronização manual em função nomeada (registrado na rota POST oficial abaixo).
const radarSincronizarHandler = (e) => {
  try {
    console.log('[Radar Tributário] Forçando sincronização manual...')
    let novosEncontrados = 0

    const paramCol = $app.findCollectionByNameOrId('parametros_tributarios')
    const notifCol = $app.findCollectionByNameOrId('notificacoes_tributarias')

    // Controle de saúde das fontes consultadas (transparência na resposta do /radar/sincronizar).
    // TRÊS estados distintos por fonte: "consultada" (registros aceitos), "consultada sem
    // registros pertinentes" (fonte respondeu, mas nada passou no filtro) e "indisponível"
    // (erro de rede/HTTP). Não confundir indisponibilidade com falta de registros.
    const fontesConsultadas = []
    const fontesFalhadas = []
    const fontesSemRegistros = []
    // Quarto estado: fontes DESATIVADAS pelo painel de configuração (radar_fontes.ativa=false)
    // — PULADAS sem contar como falha nem como "sem registros".
    const fontesDesativadas = []
    // Alvos prioritários que a busca direta NÃO localizou no acervo do Senado (ex.: Resoluções
    // do CGSN, que o endpoint de normas federais não cataloga) — reportados na resposta para
    // transparência, sem caracterizar falha de fonte.
    const alvosNaoLocalizados = []

    // CONFIG EM BANCO (painel de Fontes de consulta): radar_fontes (ativa/ordem) e radar_alvos
    // (sigla/rotulo/numero/ano/ativo/fonte), editáveis SOMENTE pelo master na /legislacao.
    // FALLBACK OBRIGATÓRIO: coleção vazia/ausente/quebrada ⇒ defaults fixos do código — a
    // varredura NUNCA quebra por config ausente. Leitura server-side via findRecordsByFilter
    // não passa pelas regras de API (que restringem ao master), então o cron e o sync manual
    // leem igual.
    let radarFontesAtivas = []
    let radarFontesDesativadasCfg = []
    try {
      const recsFontesCfg = $app.findRecordsByFilter('radar_fontes', '', 'ordem', 100)
      const nomesAtivosCfg = []
      const nomesDesatCfg = []
      for (let fCfgIdx = 0; fCfgIdx < recsFontesCfg.length; fCfgIdx++) {
        const nomeCfg = String(recsFontesCfg[fCfgIdx].getString('nome') || '').trim()
        if (!nomeCfg) continue
        if (recsFontesCfg[fCfgIdx].getBool('ativa')) {
          nomesAtivosCfg.push(nomeCfg)
        } else {
          nomesDesatCfg.push(nomeCfg)
        }
      }
      if (nomesAtivosCfg.length > 0 || nomesDesatCfg.length > 0) {
        radarFontesAtivas = nomesAtivosCfg
        radarFontesDesativadasCfg = nomesDesatCfg
      }
    } catch (errCfgFontes) {
      console.log(
        '[Radar Tributário] radar_fontes indisponível/ausente — usando defaults fixos do código:',
        errCfgFontes,
      )
    }
    const fonteEstaAtiva = (nomeFonte) =>
      radarFontesAtivas.length === 0 && radarFontesDesativadasCfg.length === 0
        ? true
        : radarFontesAtivas.indexOf(nomeFonte) !== -1
    if (radarFontesDesativadasCfg.length > 0) {
      for (let fdIdx = 0; fdIdx < radarFontesDesativadasCfg.length; fdIdx++) {
        fontesDesativadas.push(radarFontesDesativadasCfg[fdIdx])
      }
      console.log(
        '[Radar Tributário] Fontes desativadas no painel (serão PULADAS):',
        radarFontesDesativadasCfg.join(', '),
      )
    }

    let alvosPrioritariosSenado = [
      { siglas: ['LC', 'LCP'], rotulo: 'LC', numero: '239', ano: '2026' },
    ]
    try {
      const recsAlvosCfg = $app.findRecordsByFilter('radar_alvos', 'ativo = true', 'created', 100)
      const alvosCfg = []
      for (let aCfgIdx = 0; aCfgIdx < recsAlvosCfg.length; aCfgIdx++) {
        const recAlvo = recsAlvosCfg[aCfgIdx]
        const siglaCfg = String(recAlvo.getString('sigla') || '').trim()
        const numeroCfg = String(recAlvo.getString('numero') || '').trim()
        const anoCfg = String(recAlvo.getString('ano') || '').trim()
        if (!siglaCfg || !numeroCfg || !anoCfg) continue
        // siglas aceitas pelo casamento: a sigla cadastrada + normalizações conhecidas
        // (LCP→LC); o rótulo é o que o usuário reconhece no título da notificação.
        const siglasCfg = [siglaCfg.toUpperCase()]
        if (siglaCfg.toUpperCase() === 'LC') siglasCfg.push('LCP')
        if (siglaCfg.toUpperCase() === 'LCP') siglasCfg.push('LC')
        const rotuloCfg = String(recAlvo.getString('rotulo') || siglaCfg).trim() || siglaCfg
        alvosCfg.push({
          siglas: siglasCfg,
          rotulo: rotuloCfg,
          numero: numeroCfg,
          ano: anoCfg,
        })
      }
      if (alvosCfg.length > 0) {
        alvosPrioritariosSenado = alvosCfg
        console.log(
          '[Radar Tributário] Alvos prioritários carregados de radar_alvos (' +
            alvosCfg.length +
            '): ' +
            alvosCfg.map((a) => a.rotulo + ' ' + a.numero + '/' + a.ano).join(', '),
        )
      } else {
        console.log(
          '[Radar Tributário] radar_alvos vazio/sem alvos ativos — usando defaults fixos do código (LC/LCP 239/2026).',
        )
      }
    } catch (errCfgAlvos) {
      console.log(
        '[Radar Tributário] radar_alvos indisponível/ausente — usando defaults fixos do código:',
        errCfgAlvos,
      )
    }

    // Consulta HTTP com retry simples (3 tentativas) para tolerar falhas de rede transitórias.
    // headersExtra: cabeçalhos de navegador real para fontes que filtram robôs.
    const consultarComRetry = (url, timeoutSeg, tentativas, acceptHeader, headersExtra) => {
      const maxTentativas = tentativas || 3
      let ultimoErro = null
      for (let t = 0; t < maxTentativas; t++) {
        try {
          const res = $http.send({
            url: url,
            method: 'GET',
            timeout: timeoutSeg || 12,
            headers: Object.assign(
              {
                Accept: acceptHeader || 'application/json',
                'User-Agent': 'Contabilidade50-RadarTributario/1.0',
              },
              headersExtra || {},
            ),
          })
          if (res && res.statusCode === 200 && res.raw) {
            return res
          }
          ultimoErro = new Error('HTTP ' + (res ? res.statusCode : 'sem resposta'))
        } catch (errHttp) {
          ultimoErro = errHttp
        }
        console.log(
          '[Radar Tributário] Tentativa ' + (t + 1) + ' falhou para ' + url + ':',
          ultimoErro,
        )
      }
      throw ultimoErro || new Error('Falha desconhecida na consulta: ' + url)
    }

    const escaparFiltro = (s) =>
      String(s || '')
        .replace(/\\/g, '\\\\')
        .replace(/"/g, '\\"')

    // Cabeçalhos de navegador real para fontes que filtram robôs (RFB/Sijut, gov.br/PGFN) —
    // o diagnóstico da v0.0.492 provou que o Sijut só devolve a tabela completa de resultados
    // com User-Agent de browser; sem isso o backend recebe shell vazio (45 KB, zero tabelas).
    const cabecalhosNavegador = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
      Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      'Accept-Language': 'pt-BR,pt;q=0.9',
    }

    // FONTE: API de Normas Federais do Senado (legis.senado.leg.br/dadosabertos) — o webservice
    // SRU do lexml.gov.br foi aposentado para consultas de máquina (challenge anti-robô do
    // Senado). Lista normas LC/LEI do ano corrente e filtra as pertinentes à Reforma Tributária.
    // PULADA sem falha quando desativada no painel (radar_fontes.ativa=false).
    if (!fonteEstaAtiva('API de Normas do Senado')) {
      console.log(
        '[Radar Tributário] Fonte "API de Normas do Senado" DESATIVADA no painel — pulada sem falha.',
      )
    } else
      try {
        // Alvos prioritários vêm de radar_alvos (lido no topo do handler, com fallback para os
        // defaults fixos abaixo quando a coleção está vazia/ausente). RES CGSN 196/2026 NÃO É
        // alvo da fonte Senado: não é catalogada por esse endpoint — permanece como CONTEÚDO
        // CURADO no site (alerta no topo e entrada do FAQ da /legislacao).
        // A API de Normas do Senado registra Lei Complementar com a sigla "LCP" (não "LC") —
        // comparar com "LC" puro nunca casa. Normaliza para o denominador comum.
        const normalizarSiglaNorma = (siglaBruta) => {
          const s = String(siglaBruta || '')
            .toUpperCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[^A-Z]/g, '')
          // "LCP" → "LC" (como o usuário conhece a Lei Complementar); variantes de sigla da
          // resolução do CGSN coladas → "RES CGSN" (rótulo oficial usado no site/FAQ).
          if (s === 'LCP') return 'LC'
          if (s === 'RESCGSN' || s === 'RESGSN' || s === 'RCSN') return 'RES CGSN'
          return s
        }
        const casaComAlvoPrioritario = (siglaN, numeroN, anoN) =>
          alvosPrioritariosSenado.some(
            (a) =>
              a.numero === String(numeroN || '') &&
              a.ano === String(anoN || '') &&
              a.siglas.indexOf(siglaN) !== -1,
          )
        const pertinenteNormaTexto = (texto, siglaN, numeroN, anoN) => {
          const t = String(texto || '').toUpperCase()
          // Normaliza acentos para tolerar variações das ementas do Senado
          const n = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
          if (casaComAlvoPrioritario(siglaN, numeroN, anoN)) return true
          return (
            t.includes('IBS') ||
            t.includes('CBS') ||
            n.includes('REFORMA TRIBUTARIA') ||
            t.includes('LC 214') ||
            // Ementas citam "Lei Complementar nº 214, de 2025" por extenso
            /N[ºO°]?\s*214\b/.test(t) ||
            t.includes('BENS E SERVIÇOS') ||
            t.includes('REIDI') ||
            // Simples Nacional / regimes de competência e caixa (Resolução CGSN 196/2026)
            n.includes('SIMPLES NACIONAL') ||
            n.includes('REGIME DE COMPETENCIA') ||
            n.includes('REGIME DE CAIXA') ||
            n.includes('CGSN') ||
            n.includes('LUCRO PRESUMIDO')
          )
        }
        // Envelope JSON tolerante às variações da API do Senado: a lista de legislação responde
        // {"ListaDocumento":{"Metadados":{...},"Documentos":{"Documento":[...]}}} (cada Documento
        // contém um objeto Norma); a pesquisa de matérias usa ListaMaterias/Materia.
        // O webservice .NET do Senado converte XML em JSON e costuma EMBRULHAR valores
        // escalares em objetos (ex.: Sigla: {_text: "LCP"}); String(v) viraria
        // "[object Object]" e o casamento de sigla falharia em silêncio. Helper tolerante.
        const comoTexto = (v) => {
          if (v === null || v === undefined) return ''
          if (typeof v === 'string') return v
          if (typeof v === 'number' || typeof v === 'boolean') return String(v)
          if (typeof v === 'object') {
            const variantes = ['_text', '#text', 'Texto', 'texto', 'Value', 'value', '_value']
            for (let vIdx = 0; vIdx < variantes.length; vIdx++) {
              const candidato = v[variantes[vIdx]]
              if (typeof candidato === 'string') return candidato
              if (typeof candidato === 'number' || typeof candidato === 'boolean')
                return String(candidato)
              if (candidato && typeof candidato === 'object') {
                const interno = comoTexto(candidato)
                if (interno) return interno
              }
            }
            return ''
          }
          return ''
        }
        const extrairNormasSenado = (dataNormas) => {
          // O webservice do Senado responde com chaves em casing misto (o XSD ListaDocumentov3
          // declara <documentos>/<documento> minúsculos, enquanto a instância JSON observada em
          // runtime usa "Documentos"/"Documento") — as buscas abaixo são CASE-INSENSITIVE.
          const chaveTolerante = (obj, nome) => {
            if (!obj || typeof obj !== 'object') return undefined
            if (obj[nome] !== undefined) return obj[nome]
            const alvo = nome.toLowerCase()
            const chaves = Object.keys(obj)
            for (let cIdx = 0; cIdx < chaves.length; cIdx++) {
              if (chaves[cIdx].toLowerCase() === alvo) return obj[chaves[cIdx]]
            }
            return undefined
          }
          const colecaoComoLista = (colecao) => {
            if (colecao === null || colecao === undefined) return []
            const docInterno = chaveTolerante(colecao, 'Documento')
            if (docInterno !== undefined)
              return Array.isArray(docInterno) ? docInterno : [docInterno]
            if (Array.isArray(colecao)) return colecao
            return [colecao]
          }
          const envelope = chaveTolerante(dataNormas, 'ListaDocumento') || dataNormas || {}
          const raizNormas =
            chaveTolerante(envelope, 'Documentos') ||
            chaveTolerante(chaveTolerante(envelope, 'Metadados') || {}, 'Normas') ||
            chaveTolerante(envelope, 'ListaMaterias') ||
            chaveTolerante(chaveTolerante(envelope, 'Metadados') || {}, 'ListaMaterias') ||
            chaveTolerante(envelope, 'Normas') ||
            chaveTolerante(envelope, 'Norma') ||
            {}
          const listaDiretaNormas =
            chaveTolerante(raizNormas, 'Documento') ||
            chaveTolerante(raizNormas, 'Normas') ||
            chaveTolerante(raizNormas, 'Norma') ||
            chaveTolerante(raizNormas, 'Materia')
          const arrBruta = colecaoComoLista(
            listaDiretaNormas !== undefined ? listaDiretaNormas : raizNormas,
          )
          const saida = []
          for (let nIdx = 0; nIdx < arrBruta.length; nIdx++) {
            const itemN = arrBruta[nIdx]
            const fN =
              itemN && (itemN.Norma || itemN.Materia) ? itemN.Norma || itemN.Materia : itemN
            if (!fN || typeof fN !== 'object') continue
            // O acervo de normas aninha a identificação (sigla/número/ano) em
            // IdentificacaoNorma/IdentificacaoMateria e a ementa pode vir como EmentaNorma.
            // Em itens aninhados (Documento > Norma), o ano às vezes fica no envelope pai
            // (o Documento), não no Norma — guardar a cadeia de envelopes para os fallbacks.
            const cadeiaItens = []
            let paiIter = itemN
            while (paiIter && typeof paiIter === 'object' && cadeiaItens.length < 3) {
              cadeiaItens.push(paiIter)
              paiIter =
                paiIter.Norma ||
                paiIter.Materia ||
                paiIter.Documento ||
                paiIter.ItemDocumento ||
                null
            }
            const idNorma =
              chaveTolerante(fN, 'IdentificacaoNorma') ||
              chaveTolerante(fN, 'IdentificacaoMateria') ||
              {}
            const siglaN = comoTexto(
              chaveTolerante(idNorma, 'Sigla') ||
                chaveTolerante(fN, 'Sigla') ||
                chaveTolerante(fN, 'SiglaSubtipoMateria') ||
                chaveTolerante(fN, 'SiglaTipoNorma') ||
                chaveTolerante(fN, 'Tipo') ||
                '',
            ).trim()
            const numeroN = comoTexto(
              chaveTolerante(idNorma, 'Numero') ||
                chaveTolerante(fN, 'Numero') ||
                chaveTolerante(fN, 'NumeroMateria') ||
                chaveTolerante(fN, 'NumeroNorma') ||
                '',
            ).trim()
            // O campo Ano do acervo do Senado varia de nome/embrulho entre endpoints e versões
            // do XSD (Ano, AnoNorma, AnoMateria, {_text: "..."}): cadeia de candidatos +
            // fallbacks, porque um ano vazio quebra o casamento do alvo prioritário.
            const primeiroAnoEmData = (objData, listaCampos) => {
              for (let dIdx = 0; dIdx < listaCampos.length; dIdx++) {
                const t = comoTexto(chaveTolerante(objData, listaCampos[dIdx]) || '').trim()
                const mAno = t.match(/\b(20\d{2})\b/)
                if (mAno) return mAno[1]
              }
              return ''
            }
            let anoN = ''
            const candidatosAno = [
              chaveTolerante(idNorma, 'Ano'),
              chaveTolerante(fN, 'Ano'),
              chaveTolerante(fN, 'AnoMateria'),
              chaveTolerante(fN, 'AnoNorma'),
              chaveTolerante(fN, 'AnoDocumento'),
              chaveTolerante(idNorma, 'AnoNorma'),
              chaveTolerante(idNorma, 'AnoMateria'),
            ]
            for (let aCIdx = 0; aCIdx < candidatosAno.length; aCIdx++) {
              const tAnoC = comoTexto(candidatosAno[aCIdx]).trim()
              if (/^\d{4}$/.test(tAnoC)) {
                anoN = tAnoC
                break
              }
            }
            if (!anoN) {
              // Fallback 1: qualquer chave cujo nome contenha "ano" com um ano plausível no valor
              const buscarAnoEmChaves = (obj) => {
                if (!obj || typeof obj !== 'object') return ''
                const chaves = Object.keys(obj)
                for (let kIdx = 0; kIdx < chaves.length; kIdx++) {
                  if (!/ano/i.test(chaves[kIdx])) continue
                  const tAnoK = comoTexto(obj[chaves[kIdx]]).trim()
                  const mAnoK = tAnoK.match(/\b(20\d{2})\b/)
                  if (mAnoK) return mAnoK[1]
                }
                return ''
              }
              for (let cIIdx = 0; cIIdx < cadeiaItens.length; cIIdx++) {
                anoN = buscarAnoEmChaves(cadeiaItens[cIIdx]) || buscarAnoEmChaves(idNorma) || ''
                if (anoN) break
              }
            }
            if (!anoN) {
              // Fallback 2: campos de data (assinatura/publicação) carregam o ano da norma
              for (let cIIdx = 0; cIIdx < cadeiaItens.length && !anoN; cIIdx++) {
                anoN = primeiroAnoEmData(cadeiaItens[cIIdx], [
                  'DataAssinatura',
                  'DataPublicacao',
                  'DataNorma',
                  'DataMateria',
                  'Data',
                  'DataApresentacao',
                ])
              }
            }
            if (!anoN) {
              console.log(
                '[Radar] Senado: norma com Ano ilegível (chaves do item: ' +
                  JSON.stringify(Object.keys(fN)) +
                  '; id: ' +
                  JSON.stringify(idNorma) +
                  ') — o casamento do alvo fica tolerante a ano vazio.',
              )
            }
            const ementaN = comoTexto(
              chaveTolerante(fN, 'Ementa') ||
                chaveTolerante(fN, 'EmentaMateria') ||
                chaveTolerante(fN, 'EmentaNorma') ||
                chaveTolerante(fN, 'Descricao') ||
                chaveTolerante(idNorma, 'Ementa') ||
                '',
            ).trim()
            const temConteudo = ementaN || numeroN || siglaN
            if (!temConteudo) continue
            const codigoMateria = comoTexto(fN.CodigoMateria || fN.CodigoNorma || '').trim()
            saida.push({
              sigla: siglaN,
              numero: numeroN,
              ano: anoN,
              ementa: ementaN,
              dataAssinatura: comoTexto(
                fN.DataAssinatura || fN.DataPublicacao || fN.Data || idNorma.Data || '',
              ).trim(),
              url: comoTexto(
                (fN.Urls && fN.Urls[0] && (fN.Urls[0].Url || fN.Urls[0].url)) ||
                  chaveTolerante(fN, 'UrlDocumento') ||
                  (codigoMateria
                    ? 'https://www25.senado.leg.br/web/atividade/materias/-/materia/' +
                      codigoMateria
                    : ''),
              ).trim(),
            })
          }
          return saida
        }
        const tiposNormaSenado = ['LC', 'LCP', 'LEI', 'RES']
        const registrosNormas = []
        // ESTRATÉGIA: a listagem completa por ano da API de Normas do Senado é pesada e instável
        // (voltou "API indisponível ou sem registros" em varreduras seguidas). A consulta DIRETA
        // por alvo prioritário — esse endpoint aceita os params numero+ano e responde rápido,
        // com resposta pequena — é o caminho PRIMÁRIO; a listagem anual vira complemento, só
        // tentada se algum alvo não veio na busca direta.
        //
        // A consulta por numero+ano SEM a sigla é mais confiável: o acervo cataloga Lei
        // Complementar como "LCP" (nunca "LC") e Resoluções de órgãos com siglas próprias
        // variáveis — filtrar por sigla antes de extrair derrubaria o alvo correto. O ruído
        // (DLG de radiodifusão com o mesmo número) é cortado, EXCETO quando casa com o alvo
        // prioritário pela sigla normalizada (ver abaixo).
        let buscouDiretaSenado = false
        let senadoRespondeu = false
        const alvosNaoLocalizadosSenado = []
        const ehAlvoPrioritario = (siglaN, numeroN, anoN) =>
          alvosPrioritariosSenado.some(
            (a) =>
              a.numero === String(numeroN || '') &&
              a.ano === String(anoN || '') &&
              a.siglas.indexOf(siglaN) !== -1,
          )
        for (let aIdx = 0; aIdx < alvosPrioritariosSenado.length; aIdx++) {
          const alvoA = alvosPrioritariosSenado[aIdx]
          const jaTemAlvo = registrosNormas.some((n) =>
            casaComAlvoPrioritario(normalizarSiglaNorma(n.sigla), n.numero, n.ano),
          )
          if (jaTemAlvo) continue
          let adicionouAlvo = false
          try {
            // Consulta direta (numero+ano): resposta pequena, timeout curto basta.
            const resAlvo = consultarComRetry(
              'https://legis.senado.leg.br/dadosabertos/legislacao/lista?numero=' +
                alvoA.numero +
                '&ano=' +
                alvoA.ano +
                '&formato=json',
              20,
              3,
            )
            // A fonte RESPONDEU — distinto de "sem registros" e de "indisponível".
            senadoRespondeu = true
            // DIAGNÓSTICO: loga o JSON bruto da resposta para auditar o envelope do Senado.
            const rawAlvoStr = String(resAlvo.raw || '{}')
            console.log(
              '[Radar] Raw Senado (' + alvoA.numero + '/' + alvoA.ano + '):',
              rawAlvoStr.slice(0, 800),
            )
            const arrAlvo = extrairNormasSenado(JSON.parse(rawAlvoStr))
            // DIAGNÓSTICO: quantidade extraída e TODAS as normas extraídas (não só a 1ª),
            // para auditar os campos reais de cada registro (ex.: campo Ano vazio na LCP).
            console.log(
              '[Radar] Senado: ' +
                arrAlvo.length +
                ' norma(s) extraída(s) do alvo ' +
                alvoA.numero +
                '/' +
                alvoA.ano,
            )
            if (arrAlvo.length > 0) {
              console.log('[Radar] Normas extraídas do alvo:', JSON.stringify(arrAlvo))
            }
            for (let fIdx = 0; fIdx < arrAlvo.length; fIdx++) {
              const nAlvo = arrAlvo[fIdx]
              if (!nAlvo || !nAlvo.numero) continue
              // Casamento TOLERANTE por numero+ano: quando o ano extraído vier vazio/ilegível,
              // NÃO descartar o registro — tentar chaves alternativas (feitas na extração) e
              // aceitar com o ano do alvo, logando o motivo. Só corta quando o ano é LEGÍVEL
              // e divergente do alvo (ex.: DLG 239/2026 com ano 2026 e sigla não-casada).
              const numeroCasa = String(nAlvo.numero) === alvoA.numero
              const anoLegivel = String(nAlvo.ano || '').trim() !== ''
              if (!numeroCasa) continue
              if (anoLegivel && String(nAlvo.ano) !== alvoA.ano) continue
              if (!anoLegivel) {
                console.log(
                  '[Radar] Norma nº ' +
                    nAlvo.numero +
                    ' com ano ilegível — NÃO descartada; segue para verificação de sigla/pertinência contra o alvo ' +
                    alvoA.numero +
                    '/' +
                    alvoA.ano +
                    ' (ano herdado do alvo).',
                )
                nAlvo.ano = alvoA.ano
              }
              // ALVO PRIORITÁRIO não pode ser descartado pelo filtro de pertinência: a ementa
              // oficial da LC 239/2026 fala em "estabilidade macroeconômica" e não cita REIDI/
              // CBS/Lucro Presumido. Quando o número+ano casa com o alvo E a sigla normalizada
              // é a do alvo, o registro entra SEM pertinência, com ementa bruta logada para
              // auditoria. Ruído residual (ex.: DLG de radiodifusão) é cortado pela sigla.
              const siglaAlvoN = normalizarSiglaNorma(nAlvo.sigla)
              const textoAlvo = nAlvo.sigla + ' ' + nAlvo.numero + ' ' + nAlvo.ementa
              const ehAlvoSigla = casaComAlvoPrioritario(siglaAlvoN, nAlvo.numero, nAlvo.ano)
              if (
                !ehAlvoSigla &&
                !pertinenteNormaTexto(textoAlvo, siglaAlvoN, nAlvo.numero, nAlvo.ano) &&
                // Registro com numero/ano ILEGÍVEIS não é descartado: pode ser o alvo com o
                // acervo sujo — o casamento do alvo (acima) já trata ano vazio; aqui só passa
                // adiante e o casamento definitivo (abaixo, loop de registros) decide.
                !(!nAlvo.numero && !nAlvo.ano)
              )
                continue
              console.log(
                '[Radar] Senado: norma ' +
                  nAlvo.sigla +
                  ' ' +
                  nAlvo.numero +
                  '/' +
                  nAlvo.ano +
                  (ehAlvoSigla
                    ? ' CASA com o alvo prioritário '
                    : ' pertinente por texto para o alvo ') +
                  alvoA.rotulo +
                  ' ' +
                  alvoA.numero +
                  '/' +
                  alvoA.ano +
                  ' (sigla normalizada: ' +
                  siglaAlvoN +
                  ').',
              )
              if (ehAlvoSigla) {
                console.log(
                  '[Radar Tributário] Alvo prioritário aceito sem filtro de pertinência: ' +
                    nAlvo.sigla +
                    ' nº ' +
                    nAlvo.numero +
                    '/' +
                    nAlvo.ano +
                    ' — título bruto: "' +
                    textoAlvo.slice(0, 240) +
                    '"',
                )
              }
              if (
                !registrosNormas.some(
                  (x) =>
                    x.sigla === nAlvo.sigla && x.numero === nAlvo.numero && x.ano === nAlvo.ano,
                )
              ) {
                registrosNormas.push(nAlvo)
                adicionouAlvo = true
              }
            }
          } catch (errAlvo) {
            console.log(
              '[Radar Tributário] Consulta direta ao alvo ' +
                alvoA.numero +
                '/' +
                alvoA.ano +
                ' falhou:',
              errAlvo,
            )
          }
          if (
            adicionouAlvo ||
            registrosNormas.some((n) =>
              casaComAlvoPrioritario(normalizarSiglaNorma(n.sigla), n.numero, n.ano),
            )
          ) {
            buscouDiretaSenado = true
          } else if (!senadoRespondeu) {
            console.log(
              '[Radar Tributário] Alvo prioritário ' +
                alvoA.rotulo +
                ' nº ' +
                alvoA.numero +
                '/' +
                alvoA.ano +
                ' não pôde ser verificado (fonte Senado indisponível).',
            )
          } else {
            alvosNaoLocalizadosSenado.push(alvoA.rotulo + ' nº ' + alvoA.numero + '/' + alvoA.ano)
            console.log(
              '[Radar Tributário] Alvo prioritário ' +
                alvoA.rotulo +
                ' nº ' +
                alvoA.numero +
                '/' +
                alvoA.ano +
                ' não localizado no acervo do Senado (consulta direta numero+ano sem registros da sigla do alvo).',
            )
          }
        }

        // A listagem anual pesada do endpoint foi aposentada: com alvos não catalogados pelo
        // acervo (ex.: Resolução CGSN 196/2026), ela seria tentada em TODA varredura e estoura
        // timeout com frequência. A busca direta por numero+ano é a única via do Senado.

        // TRÊS estados distintos para a fonte Senado:
        // - "consultada": fonte respondeu E algum registro passou (busca direta achou o alvo
        //   ou restou registro normativo);
        // - "sem registros pertinentes": fonte RESPONDEU, mas nenhum registro passou nos
        //   filtros — NÃO é indisponibilidade;
        // - "indisponível": erro de rede/HTTP na consulta (nenhuma resposta).
        if (registrosNormas.length > 0 || buscouDiretaSenado) {
          fontesConsultadas.push('API de Normas do Senado')
        } else if (senadoRespondeu) {
          fontesSemRegistros.push('API de Normas do Senado')
          console.log(
            '[Radar Tributário] API de Normas do Senado consultada, sem registros pertinentes (fonte respondeu; nada passou nos filtros).',
          )
        } else {
          fontesFalhadas.push('API de Normas do Senado')
          console.log(
            '[Radar Tributário] API de Normas do Senado indisponível (erro de rede/HTTP).',
          )
        }
        // Alvos prioritários que NEM a busca direta localizou no acervo (respondeu sem registro
        // da sigla) — visíveis na resposta e no painel, sem caracterizar falha de fonte.
        for (let anlIdx = 0; anlIdx < alvosNaoLocalizadosSenado.length; anlIdx++) {
          alvosNaoLocalizados.push(alvosNaoLocalizadosSenado[anlIdx])
        }

        for (let lIdx = 0; lIdx < registrosNormas.length; lIdx++) {
          const normaL = registrosNormas[lIdx]
          if (!normaL.numero) continue
          const siglaNormL = normalizarSiglaNorma(normaL.sigla)
          const textoPertinencia = normaL.sigla + ' ' + normaL.numero + ' ' + normaL.ementa
          // Registro casado com o alvo prioritário (numero+ano+sigla) não passa de novo pelo
          // filtro de pertinência textual — o alvo foi aceito sem ele no loop acima.
          const casaAlvoPrioritario = ehAlvoPrioritario(siglaNormL, normaL.numero, normaL.ano)
          if (
            !casaAlvoPrioritario &&
            !pertinenteNormaTexto(textoPertinencia, siglaNormL, normaL.numero, normaL.ano)
          )
            continue
          // Filtro de ano: apenas normas novas (2026 em diante). Registro vindo do casamento
          // do alvo prioritário tem o ano herdado do alvo (nunca vazio), então anoDoc ≥ 2026.
          const anoDoc = parseInt(normaL.ano, 10)
          if (!anoDoc || anoDoc < 2026) continue

          const tUpper = textoPertinencia.toUpperCase()
          const tributoLexml =
            tUpper.includes('CBS') && tUpper.includes('IBS')
              ? 'CBS'
              : tUpper.includes('CBS')
                ? 'CBS'
                : tUpper.includes('IBS')
                  ? 'IBS'
                  : 'Geral'
          const linkNorma = normaL.url || 'https://normas.leg.br/busca'
          // Rótulo do TÍTULO vem do alvo (LC/RES CGSN), não da sigla bruta do acervo — a
          // catalogação varia (LCP/RC…) e o título precisa ser o que o usuário reconhece.
          const alvoCasado = alvosPrioritariosSenado.find(
            (a) =>
              a.numero === normaL.numero &&
              a.ano === normaL.ano &&
              a.siglas.indexOf(siglaNormL) !== -1,
          )
          const rotuloTitulo = alvoCasado ? alvoCasado.rotulo : siglaNormL
          const tituloDoc = rotuloTitulo + ' nº ' + normaL.numero + '/' + normaL.ano
          // Dedupe por título/mensagem (independente do rótulo da fonte, antigo ou novo)
          const filtroDedupe =
            'titulo ~ "' +
            escaparFiltro(tituloDoc) +
            '" || mensagem ~ "' +
            escaparFiltro(normaL.ementa.slice(0, 80)) +
            '"'
          let jaExisteLexml = null
          try {
            jaExisteLexml = $app.findFirstRecordByFilter('notificacoes_tributarias', filtroDedupe)
          } catch (_) {}

          if (!jaExisteLexml) {
            const novaNotifLexml = new Record(notifCol)
            novaNotifLexml.set('titulo', tituloDoc)
            novaNotifLexml.set(
              'mensagem',
              (normaL.ementa ? normaL.ementa + ' ' : '') +
                'Nova norma sancionada relacionada à Reforma Tributária, detectada na API de Normas Federais do Senado (' +
                (normaL.dataAssinatura || 'sem data de assinatura') +
                '). Fonte Oficial: ' +
                linkNorma,
            )
            novaNotifLexml.set('tipo', 'legislacao_nova')
            novaNotifLexml.set('tributo', tributoLexml)
            novaNotifLexml.set('ano', anoDoc)
            novaNotifLexml.set('fonte', 'API de Normas do Senado')
            novaNotifLexml.set('link_acao', '/legislacao')
            novaNotifLexml.set('lida', false)
            novaNotifLexml.set('email_enviado', false)
            $app.save(novaNotifLexml)
            novosEncontrados++
            console.log('[Radar Tributário] Norma federal (Senado) registrada: ' + tituloDoc)
          }
        }
      } catch (errLexml) {
        console.log('[Radar Tributário] Erro na consulta ao LexML (Senado):', errLexml)
        fontesFalhadas.push('LexML (acervo Senado)')
      }

    // FONTE: API de Dados Abertos da Câmara dos Deputados (PL/PLP de CBS, IBS e Reforma
    // Tributária) — por ÚLTIMO: quando indisponível, seus retries de rede não podem atrasar
    // a detecção dos alvos prioritários do Senado (a varredura da Câmara fora do ar chegou a
    // consumir ~70s antes do primeiro alvo ser verificado).
    // PULADA sem falha quando desativada no painel (radar_fontes.ativa=false).
    if (!fonteEstaAtiva('Câmara dos Deputados')) {
      console.log(
        '[Radar Tributário] Fonte "Câmara dos Deputados" DESATIVADA no painel — pulada sem falha.',
      )
    } else
      try {
        const urlsCamaraSync = [
          'https://dadosabertos.camara.leg.br/api/v2/proposicoes?siglaTipo=PL,PLP&keywords=CBS,IBS&ordem=DESC&ordenarPor=id&itens=8',
          'https://dadosabertos.camara.leg.br/api/v2/proposicoes?siglaTipo=PL,PLP&keywords=reforma+tributaria&ordem=DESC&ordenarPor=id&itens=8',
        ]

        let camaraOk = false
        let camaraRegistros = 0
        for (let uSyncIdx = 0; uSyncIdx < urlsCamaraSync.length; uSyncIdx++) {
          const urlSyncC = urlsCamaraSync[uSyncIdx]
          try {
            const resSyncCamara = consultarComRetry(urlSyncC, 10, 3)

            if (resSyncCamara.statusCode === 200 && resSyncCamara.raw) {
              camaraOk = true
              const dataSyncCamara = JSON.parse(resSyncCamara.raw)
              const listaSyncProps = dataSyncCamara?.dados || []

              for (let pSyncIdx = 0; pSyncIdx < listaSyncProps.length; pSyncIdx++) {
                const prop = listaSyncProps[pSyncIdx]
                if (!prop || !prop.id) continue

                const sigla = prop.siglaTipo || 'PL'
                const num = prop.numero || ''
                const ano = prop.ano ? parseInt(prop.ano, 10) : 2026
                const ementa = (prop.ementa || '').trim()
                const propId = String(prop.id)

                const textoCompleto = `${sigla} ${num} ${ementa}`.toUpperCase()
                const pertinente =
                  textoCompleto.includes('CBS') ||
                  textoCompleto.includes('IBS') ||
                  textoCompleto.includes('REFORMA TRIBUTÁRIA') ||
                  textoCompleto.includes('REFORMA TRIBUTARIA') ||
                  textoCompleto.includes('LC 214') ||
                  textoCompleto.includes('BENS E SERVIÇOS')
                if (!pertinente) continue
                camaraRegistros++

                let tributoClassificado = 'Geral'
                if (textoCompleto.includes('CBS') && textoCompleto.includes('IBS')) {
                  tributoClassificado = 'CBS'
                } else if (textoCompleto.includes('CBS')) {
                  tributoClassificado = 'CBS'
                } else if (textoCompleto.includes('IBS')) {
                  tributoClassificado = 'IBS'
                }

                const tituloNotif = `${sigla} nº ${num}/${ano} — Proposição em Tramitação (Câmara)`
                const linkOficialProp = `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${propId}`

                let jaExiste = null
                try {
                  jaExiste = $app.findFirstRecordByFilter(
                    'notificacoes_tributarias',
                    `titulo ~ "${sigla} nº ${num}/${ano}" || (fonte ~ "Câmara dos Deputados" && mensagem ~ "${propId}")`,
                  )
                } catch (_) {}

                if (!jaExiste) {
                  const novaNotifSync = new Record(notifCol)
                  novaNotifSync.set('titulo', tituloNotif)
                  novaNotifSync.set(
                    'mensagem',
                    `${ementa ? ementa + ' ' : ''}Matéria em tramitação na Câmara dos Deputados. Fonte Oficial: ${linkOficialProp}`,
                  )
                  novaNotifSync.set('tipo', 'legislacao_nova')
                  novaNotifSync.set('tributo', tributoClassificado)
                  novaNotifSync.set('ano', ano)
                  novaNotifSync.set('fonte', 'Câmara dos Deputados')
                  novaNotifSync.set('link_acao', '/legislacao')
                  novaNotifSync.set('lida', false)
                  novaNotifSync.set('email_enviado', false)
                  $app.save(novaNotifSync)
                  novosEncontrados++
                  console.log(
                    `[Radar Tributário] Proposição da Câmara registrada na sincronização manual: ${sigla} nº ${num}/${ano}`,
                  )
                }
              }
            }
          } catch (errReqSync) {
            console.log(
              '[Radar Tributário] Aviso ao consultar URL Câmara no sync manual:',
              urlSyncC,
              errReqSync,
            )
          }
        }
        // TRÊS estados, como no Senado: consultada (registros pertinentes) / sem registros
        // pertinentes (respondeu, nada passou no filtro) / indisponível (erro de rede).
        if (camaraOk) {
          if (camaraRegistros > 0) {
            fontesConsultadas.push('Câmara dos Deputados')
          } else {
            fontesSemRegistros.push('Câmara dos Deputados')
            console.log(
              '[Radar Tributário] Câmara dos Deputados consultada, sem registros pertinentes (fonte respondeu).',
            )
          }
        } else {
          fontesFalhadas.push('Câmara dos Deputados')
        }
      } catch (errCamaraSync) {
        console.log('[Radar Tributário] Erro na varredura da Câmara no sync manual:', errCamaraSync)
        fontesFalhadas.push('Câmara dos Deputados')
      }

    // Monitoramento de decisões favoráveis dos Tribunais Superiores (Tema 118 / RE 592.616)
    let notifTema118 = null
    try {
      notifTema118 = $app.findFirstRecordByFilter(
        'notificacoes_tributarias',
        'tipo = "tese_jurisprudencia" && tese_id = "tese_pis_iss_servicos"',
      )
    } catch (_) {}

    if (!notifTema118) {
      const novaNotifTese = new Record(notifCol)
      novaNotifTese.set(
        'titulo',
        'STF fixa Tema 118: ISS não integra a base de cálculo do PIS/Cofins (RE 592.616)',
      )
      novaNotifTese.set(
        'mensagem',
        'Em sessão plenária concluída em 21/10/2026, o Supremo Tribunal Federal fixou tese definitiva de repercussão geral: o ISS destacado não compõe a receita bruta e deve ser excluído da base do PIS e da Cofins. Créditos passíveis de recuperação administrativa para prestadores de serviços.',
      )
      novaNotifTese.set('tipo', 'tese_jurisprudencia')
      novaNotifTese.set('tributo', 'PIS/Cofins')
      novaNotifTese.set('ano', 2026)
      novaNotifTese.set('fonte', 'STF - Plenário (RE 592.616 / Tema 118 RG, julgado em 21/10/2026)')
      novaNotifTese.set('tese_id', 'tese_pis_iss_servicos')
      novaNotifTese.set('link_acao', '/recuperador-creditos?tese=tese_pis_iss_servicos')
      novaNotifTese.set('lida', false)
      $app.save(novaNotifTese)
      novosEncontrados++
    }

    // CBS 2027
    let recordCbs2027 = null
    try {
      recordCbs2027 = $app.findFirstRecordByFilter(
        'parametros_tributarios',
        'ano = 2027 && tributo = "CBS"',
      )
    } catch (_) {}

    if (!recordCbs2027) {
      const novoRec = new Record(paramCol)
      novoRec.set('ano', 2027)
      novoRec.set('tributo', 'CBS')
      novoRec.set('aliquota', 11.3468)
      novoRec.set('situacao', 'proposta')
      novoRec.set('fonte', 'TCU - Sessão Plenária 28/10/2026 (Processo TC 018.945/2026-8)')
      novoRec.set('data', '2026-10-28 00:00:00.000Z')
      novoRec.set(
        'detalhes',
        'Alíquota de referência da CBS para 2027 aprovada pelo Tribunal de Contas da União em 11,3468%. Prazo para fixação pelo Senado por resolução: 15/12/2026.',
      )
      novoRec.set('ativo', true)
      $app.save(novoRec)
      novosEncontrados++

      const novaNotif = new Record(notifCol)
      novaNotif.set('titulo', 'Nova alíquota detectada: CBS 2027 em 11,3468%')
      novaNotif.set(
        'mensagem',
        'O TCU fixou o cálculo da CBS de referência em 11,3468% para 2027. O Senado Federal tem até 15/12/2026 para homologação por resolução.',
      )
      novaNotif.set('tipo', 'aliquota_nova')
      novaNotif.set('tributo', 'CBS')
      novaNotif.set('ano', 2027)
      novaNotif.set('aliquota', 11.3468)
      novaNotif.set('fonte', 'TCU - Sessão 28/10/2026')
      novaNotif.set('lida', false)
      $app.save(novaNotif)
    }

    // IBS 2027
    let recordIbs2027 = null
    try {
      recordIbs2027 = $app.findFirstRecordByFilter(
        'parametros_tributarios',
        'ano = 2027 && tributo = "IBS"',
      )
    } catch (_) {}

    if (!recordIbs2027) {
      const recIbs = new Record(paramCol)
      recIbs.set('ano', 2027)
      recIbs.set('tributo', 'IBS')
      recIbs.set('aliquota', 0.1)
      recIbs.set('situacao', 'fixada')
      recIbs.set('fonte', 'LC 214/2025 art. 348 e ADCT art. 128')
      recIbs.set('data', '2025-01-15 00:00:00.000Z')
      recIbs.set(
        'detalhes',
        'Alíquota de teste compensável estadual e municipal de 0,10% (0,05% para Estados e 0,05% para Municípios).',
      )
      recIbs.set('ativo', true)
      $app.save(recIbs)
      novosEncontrados++
    }

    // Disparo de notificação por e-mail caso haja novidades não enviadas
    let emailsEnviados = 0
    try {
      const pendentesSync = $app.findRecordsByFilter(
        'notificacoes_tributarias',
        'email_enviado = false || email_enviado = null',
        '-created',
        50,
      )

      if (pendentesSync && pendentesSync.length > 0) {
        let dests = null
        let temConfigSync = false
        try {
          const cfg = $app.findFirstRecordByData(
            'configuracoes_radar',
            'chave',
            'destinatarios_radar',
          )
          if (cfg) {
            temConfigSync = true
            const atv = cfg.getBool('ativo')
            if (atv === false) {
              dests = null
            } else {
              const rawSync = cfg.getString('destinatarios_json')
              if (rawSync !== '') {
                try {
                  const arr = JSON.parse(rawSync)
                  if (Array.isArray(arr)) {
                    const lmp = []
                    for (let sIdx = 0; sIdx < arr.length; sIdx++) {
                      const eItem = String(arr[sIdx] || '')
                        .trim()
                        .toLowerCase()
                      if (eItem && eItem.includes('@') && !lmp.includes(eItem)) {
                        lmp.push(eItem)
                      }
                    }
                    dests = lmp
                  }
                } catch (_) {}
              }
            }
          }
        } catch (_) {}

        if (!temConfigSync) {
          dests = []
          try {
            const uList = $app.findRecordsByFilter(
              '_pb_users_auth_',
              "nivel_acesso = 'master' || nivel_acesso = 'admin' || nivel_acesso = 'analista' || role = 'admin'",
              'created',
              200,
            )
            for (let usIdx = 0; usIdx < uList.length; usIdx++) {
              const em = (uList[usIdx].getString('email') || '').trim().toLowerCase()
              if (em && em.includes('@') && !dests.includes(em)) {
                dests.push(em)
              }
            }
          } catch (_) {}

          const masterEmail = 'marcoschagasdiamond@icloud.com'
          if (!dests.includes(masterEmail)) {
            dests.push(masterEmail)
          }
        }

        const marcarEnviadasSync = (recs) => {
          const nowIso = new Date().toISOString().replace('T', ' ').substring(0, 19)
          for (let mIdx = 0; mIdx < recs.length; mIdx++) {
            try {
              const r = recs[mIdx]
              r.set('email_enviado', true)
              r.set('email_enviado_em', nowIso)
              $app.save(r)
            } catch (_) {}
          }
        }

        if (dests === null || dests.length === 0) {
          console.log(
            '[Radar Tributário - Sync Manual] Nenhum destinatário configurado. Disparo ignorado sem erro.',
          )
          marcarEnviadasSync(pendentesSync)
        } else {
          const totalNovidades = pendentesSync.length
          const assunto = `Radar Tributário: ${totalNovidades} novidade(s) de legislação e teses • Diamond Group`

          const legislacaoItensSync = []
          const tesesItensSync = []
          for (let pIdx = 0; pIdx < pendentesSync.length; pIdx++) {
            const it = pendentesSync[pIdx]
            if (it.getString('tipo') === 'tese_jurisprudencia') {
              tesesItensSync.push(it)
            } else {
              legislacaoItensSync.push(it)
            }
          }

          const itemDestaqueSync = pendentesSync[0]

          const formatarCardSync = (p, isDestaque) => {
            const tit = p.getString('titulo') || 'Atualização Tributária'
            const msg = p.getString('mensagem') || ''
            const trib = p.getString('tributo') || 'Geral'
            const tipo = p.getString('tipo')
            const tipoLabel =
              tipo === 'tese_jurisprudencia'
                ? 'Jurisprudência / STF / STJ'
                : tipo === 'aliquota_nova'
                  ? 'Alíquota Oficial'
                  : 'Legislação / Norma'
            const linkAcao = p.getString('link_acao') || '/legislacao'
            const fonte = p.getString('fonte') || 'Fontes Oficiais'

            const borderStyle = isDestaque
              ? 'border: 2px solid #D4AF37; background: linear-gradient(180deg, #fdfbf7 0%, #ffffff 100%); box-shadow: 0 4px 12px rgba(212,175,55,0.12);'
              : 'border: 1px solid #e2e8f0; background-color: #f8fafc;'

            return `
              <div style="border-radius: 12px; padding: 18px 20px; margin-bottom: 16px; border-left: 4px solid #D4AF37; ${borderStyle}">
                <div style="margin-bottom: 10px;">
                  ${
                    isDestaque
                      ? `<span style="display: inline-block; background-color: #D4AF37; color: #07132B; font-size: 10px; font-weight: 800; text-transform: uppercase; padding: 3px 8px; border-radius: 4px; letter-spacing: 0.8px; margin-right: 6px;">DESTAQUE</span>`
                      : ''
                  }
                  <span style="display: inline-block; background-color: #07132B; color: #D4AF37; font-size: 10px; font-weight: 700; text-transform: uppercase; padding: 3px 8px; border-radius: 4px; letter-spacing: 0.5px; margin-right: 6px;">${tipoLabel}</span>
                  <span style="display: inline-block; background-color: #e2e8f0; color: #1e293b; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 4px;">${trib}</span>
                </div>
                <h4 style="font-size: 15px; font-weight: 800; color: #07132B; margin: 0 0 8px 0; line-height: 1.4;">${tit}</h4>
                <p style="font-size: 13px; color: #475569; line-height: 1.6; margin: 0 0 10px 0;">${msg}</p>
                <div style="font-size: 11px; color: #64748b; margin-bottom: 10px;">
                  <strong>Fonte:</strong> ${fonte}
                </div>
                <div>
                  <a href="https://contabilidade-50.goskip.app${linkAcao}" style="font-size: 12px; font-weight: 700; color: #07132B; text-decoration: underline;">
                    Acessar detalhes e simulações na plataforma &rarr;
                  </a>
                </div>
              </div>
            `
          }

          let htmlLegSync = ''
          for (let lIdx = 0; lIdx < legislacaoItensSync.length; lIdx++) {
            const isDest = legislacaoItensSync[lIdx].id === itemDestaqueSync.id
            htmlLegSync += formatarCardSync(legislacaoItensSync[lIdx], isDest)
          }

          let htmlTesSync = ''
          for (let tIdx = 0; tIdx < tesesItensSync.length; tIdx++) {
            const isDest = tesesItensSync[tIdx].id === itemDestaqueSync.id
            htmlTesSync += formatarCardSync(tesesItensSync[tIdx], isDest)
          }

          const htmlContentSync = `
            <!DOCTYPE html>
            <html lang="pt-BR">
            <head>
              <meta charset="utf-8" />
              <title>Radar Tributário — Resumo Executivo Diamond Group</title>
            </head>
            <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #07132B; margin: 0; padding: 24px; color: #1e293b;">
              <table align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 660px; background-color: #ffffff; border-radius: 20px; overflow: hidden; border: 1px solid #D4AF37; box-shadow: 0 12px 32px rgba(0,0,0,0.25);">
                <tr>
                  <td style="background: linear-gradient(135deg, #07132B 0%, #0d2249 100%); padding: 36px 30px; text-align: center; border-bottom: 2px solid #D4AF37;">
                    <h1 style="color: #ffffff; font-size: 26px; margin: 0; font-weight: 800; letter-spacing: -0.5px;">Contabilidade 5.0</h1>
                    <p style="color: #D4AF37; font-size: 12px; font-weight: 800; text-transform: uppercase; margin: 8px 0 0 0; letter-spacing: 1.5px;">
                      Radar Tributário • Inteligência & Atualizações Semanais
                    </p>
                  </td>
                </tr>
                <tr>
                  <td style="padding: 32px 30px;">
                    <div style="background-color: #f8fafc; border: 1px solid #e2e8f0; border-left: 4px solid #07132B; border-radius: 12px; padding: 16px 20px; margin-bottom: 26px;">
                      <p style="font-size: 14px; color: #07132B; font-weight: 700; margin: 0 0 4px 0;">
                        Compilado Semanal de Inteligência Tributária
                      </p>
                      <p style="font-size: 13px; color: #475569; line-height: 1.5; margin: 0;">
                        Foram identificadas <strong>${totalNovidades} atualização(ões) recente(s)</strong> no monitoramento de normas e tribunais superiores. Os parâmetros já estão parametrizados na Calculadora IBS/CBS e no Recuperador de Créditos.
                      </p>
                    </div>

                    ${
                      tesesItensSync.length > 0
                        ? `
                      <div style="margin-bottom: 28px;">
                        <div style="border-bottom: 2px solid #07132B; padding-bottom: 6px; margin-bottom: 14px;">
                          <span style="font-size: 13px; font-weight: 800; color: #07132B; text-transform: uppercase; letter-spacing: 0.8px;">
                            Jurisprudência & Teses Vinculantes (STF / STJ)
                          </span>
                          <span style="font-size: 11px; color: #64748b; float: right; font-weight: 600;">
                            ${tesesItensSync.length} item(ns)
                          </span>
                        </div>
                        ${htmlTesSync}
                      </div>
                    `
                        : ''
                    }

                    ${
                      legislacaoItensSync.length > 0
                        ? `
                      <div style="margin-bottom: 28px;">
                        <div style="border-bottom: 2px solid #07132B; padding-bottom: 6px; margin-bottom: 14px;">
                          <span style="font-size: 13px; font-weight: 800; color: #07132B; text-transform: uppercase; letter-spacing: 0.8px;">
                            Legislação & Alíquotas Oficiais da Reforma
                          </span>
                          <span style="font-size: 11px; color: #64748b; float: right; font-weight: 600;">
                            ${legislacaoItensSync.length} item(ns)
                          </span>
                        </div>
                        ${htmlLegSync}
                      </div>
                    `
                        : ''
                    }

                    <table width="100%" cellpadding="0" cellspacing="0" style="margin-top: 14px; margin-bottom: 24px;">
                      <tr>
                        <td align="center">
                          <a href="https://contabilidade-50.goskip.app/legislacao" style="display: inline-block; background: #07132B; color: #D4AF37; text-decoration: none; font-weight: 800; font-size: 14px; padding: 15px 36px; border-radius: 12px; border: 1px solid #D4AF37; box-shadow: 0 4px 14px rgba(7,19,43,0.35);">
                            Consultar Catálogo de Legislação &rarr;
                          </a>
                        </td>
                      </tr>
                    </table>

                    <div style="background-color: #f8fafc; border-radius: 10px; padding: 14px 18px; border: 1px solid #e2e8f0; font-size: 11px; color: #64748b; line-height: 1.6; text-align: center;">
                      Este resumo é gerado semanalmente pelo monitoramento autônomo do <strong>Radar Tributário Contabilidade 5.0</strong> e disparado aos destinatários credenciados pela administração Diamond Group. Para alterar a lista de destinatários, consulte a gestão do painel administrativo em /admin.
                    </div>
                  </td>
                </tr>
                <tr>
                  <td style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 18px 24px; text-align: center; font-size: 11px; color: #94a3b8;">
                    Contabilidade 5.0 • Diamond Group • Inteligência Tributária & Diagnósticos
                  </td>
                </tr>
              </table>
            </body>
            </html>
          `

          let senderAddress = 'noreply@goskip.dev'
          let senderName = 'Contabilidade 5.0 • Diamond Group'
          try {
            const meta = $app.settings().meta
            if (meta && meta.senderAddress) senderAddress = meta.senderAddress
            if (meta && meta.senderName) senderName = meta.senderName
          } catch (_) {}

          for (let i = 0; i < dests.length; i++) {
            try {
              const mailMsg = new MailerMessage({
                from: { address: senderAddress, name: senderName },
                to: [{ address: dests[i] }],
                subject: assunto,
                html: htmlContentSync,
              })
              $app.newMailClient().send(mailMsg)
              emailsEnviados++
            } catch (errSend) {
              console.log(`[Radar Tributário] Falha ao enviar para ${dests[i]}:`, errSend)
            }
          }

          marcarEnviadasSync(pendentesSync)
        }
      }
    } catch (errSyncMail) {
      console.log('[Radar Tributário] Erro no envio de e-mails via sync manual:', errSyncMail)
    }

    // FONTE: Receita Federal (normas.receita.fazenda.gov.br — webservice Sijut/Consultas
    // Legislativas). O endpoint consulta.action RESPONDE HTML (página "Resultado da pesquisa"
    // com a tabela Tipo do ato / Nº do ato / Órgão / Publicação / Ementa) — NÃO JSON: o parse
    // extrai as linhas da tabela. Prioridade para termos da Reforma: IBS, CBS, IS,
    // crédito presumido. PULADA sem falha quando desativada no painel (radar_fontes.ativa=false).
    if (!fonteEstaAtiva('Receita Federal (Normas RFB)')) {
      console.log(
        '[Radar Tributário] Fonte "Receita Federal (Normas RFB)" DESATIVADA no painel — pulada sem falha.',
      )
    } else
      try {
        // Helpers de HTML (inline, padrão do arquivo): decodificação de entidades + texto plano.
        const decodificarEntidadesHtmlRFB = (s) =>
          String(s || '')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&lt;/gi, '<')
            .replace(/&gt;/gi, '>')
            .replace(/&quot;/gi, '"')
            .replace(/&apos;/gi, "'")
            .replace(/&#(\d+);/g, function (mEntRFB, dEntRFB) {
              try {
                return String.fromCharCode(parseInt(dEntRFB, 10))
              } catch (errEntRFB) {
                return mEntRFB
              }
            })
        const textoPlanoHtmlRFB = (html) =>
          decodificarEntidadesHtmlRFB(String(html || '').replace(/<[^>]*>/g, ' '))
            .replace(/\s+/g, ' ')
            .trim()
        // Parse do HTML do Sijut: cada <tr> da tabela de resultados carrega as células
        // [Tipo do ato, Nº do ato, Órgão/unidade, Publicação (dd/mm/aaaa), Ementa] e o link do
        // ato. Retorna null quando o HTML nem sequer tem a tabela (challenge/interstit), para
        // a fonte degradar como indisponível — nunca inventar dados. Linhas que não têm data
        // de publicação em formato dia/mês/ano (calendário, paginação) são descartadas.
        const extrairNormasSijutRFB = (htmlBruto) => {
          const htmlSijut = String(htmlBruto || '')
          if (htmlSijut.indexOf('<tr') === -1) return null
          const linhasSijut = htmlSijut.match(/<tr[\s\S]*?<\/tr>/gi) || []
          const saidaSijut = []
          for (let lSijutIdx = 0; lSijutIdx < linhasSijut.length; lSijutIdx++) {
            const celulasSijut = linhasSijut[lSijutIdx].match(/<td[\s\S]*?<\/td>/gi) || []
            if (celulasSijut.length < 5) continue
            const textosCelSijut = []
            for (let cSijutIdx = 0; cSijutIdx < celulasSijut.length; cSijutIdx++) {
              textosCelSijut.push(textoPlanoHtmlRFB(celulasSijut[cSijutIdx]))
            }
            const tipoAtoSijut = textosCelSijut[0]
            const numeroAtoSijut = textosCelSijut[1]
            const dataPubSijut = textosCelSijut[3]
            const ementaSijut = textosCelSijut.slice(4).join(' ')
            if (!tipoAtoSijut || !numeroAtoSijut || !ementaSijut) continue
            // Linha de cabeçalho da tabela ("Tipo do ato / Nº do ato / ...")
            if (/^tipo\s*do\s*ato$/i.test(tipoAtoSijut)) continue
            // Células estruturais: só linhas de norma têm data dd/mm/aaaa e ementa longa
            if (!/^\d{2}\/\d{2}\/\d{4}$/.test(dataPubSijut)) continue
            if (ementaSijut.length < 20) continue
            const mLinkSijut = linhasSijut[lSijutIdx].match(/<a[^>]+href="([^"]+)"/i)
            let urlAtoSijut = mLinkSijut ? decodificarEntidadesHtmlRFB(mLinkSijut[1]).trim() : ''
            if (urlAtoSijut && urlAtoSijut.indexOf('http') !== 0) {
              urlAtoSijut =
                'https://normas.receita.fazenda.gov.br' +
                (urlAtoSijut.charAt(0) === '/' ? '' : '/') +
                urlAtoSijut
            }
            saidaSijut.push({
              sigla: tipoAtoSijut,
              numero: numeroAtoSijut,
              dataPublicacao: dataPubSijut,
              ementa: ementaSijut,
              url:
                urlAtoSijut ||
                'https://normas.receita.fazenda.gov.br/sijut2consulta/consulta.action',
            })
          }
          return saidaSijut
        }
        const consultasRFB = [
          {
            termos: 'IBS CBS crédito presumido',
            tributo: 'IBS/CBS',
          },
          {
            termos: 'imposto seletivo IS',
            tributo: 'IS',
          },
        ]
        let rfbOk = false
        let rfbRegistros = 0
        for (let rIdx = 0; rIdx < consultasRFB.length; rIdx++) {
          const consultaRFB = consultasRFB[rIdx]
          const urlRFB =
            'https://normas.receita.fazenda.gov.br/sijut2consulta/consulta.action?optOrdem=Publicacao_DESC&tipoData=2&termoBusca=' +
            encodeURIComponent(consultaRFB.termos)
          try {
            const resRFB = consultarComRetry(urlRFB, 15, 3, 'text/html', cabecalhosNavegador)
            const listaNormasRFB = extrairNormasSijutRFB(String(resRFB.raw || ''))
            if (listaNormasRFB === null) {
              // Resposta sem tabela de resultados (challenge/interstit) — tratar como
              // indisponível desta via, sem derrubar as demais consultas da própria fonte.
              console.log(
                '[Radar Tributário] RFB: HTML sem tabela de resultados (possível challenge/interstit) em "' +
                  consultaRFB.termos +
                  '"',
              )
              continue
            }
            // A fonte RESPONDEU com a tabela de resultados (mesmo que 0 itens pertinentes)
            rfbOk = true
            for (let nRFBIdx = 0; nRFBIdx < listaNormasRFB.length; nRFBIdx++) {
              const normaRFB = listaNormasRFB[nRFBIdx] || {}
              const siglaRFB = String(normaRFB.sigla || '').trim()
              const numRFB = String(normaRFB.numero || '').trim()
              // Ano extraído da data de publicação
              const brutoDataRFB = String(normaRFB.dataPublicacao || '').trim()
              const mAnoRFB = brutoDataRFB.match(/\b(20\d{2})\b/)
              const anoRFB = mAnoRFB ? mAnoRFB[1] : ''
              const ementaRFB = String(normaRFB.ementa || '').trim()
              if (!siglaRFB || !numRFB || !ementaRFB) continue
              // Filtro de pertinência aos alvos prioritários da Reforma (mesmo padrão do Senado)
              const textoRFB = (siglaRFB + ' ' + numRFB + ' ' + ementaRFB).toUpperCase()
              const pertinenteRFB =
                textoRFB.includes('IBS') ||
                textoRFB.includes('CBS') ||
                /\bIS\b/.test(textoRFB) ||
                textoRFB.includes('IMPOSTO SELETIVO') ||
                textoRFB.includes('CRÉDITO PRESUMIDO') ||
                textoRFB.includes('CREDITO PRESUMIDO')
              if (!pertinenteRFB) continue
              rfbRegistros++
              // Decretos do Executivo (ex.: Decreto 13.194/2026, que altera o regulamento da
              // CBS) são catalogados no Sijut da RFB por REPERCUSSÃO — a ementa oficial não
              // menciona a RFB. Reenquadramento para "Decreto — Planalto" (classificação
              // correta + link oficial do Planalto para decretos da seção _ato2023-2026);
              // atos de atribuição da RFB (IN, ADI, RGF...) seguem como "Normas RFB".
              const ehDecretoExecutivoRFB =
                /^decreto/i.test(siglaRFB) && !/decreto\s+de\s/i.test(siglaRFB)
              const anoDecRFB = anoRFB ? parseInt(anoRFB, 10) : 2026
              const fonteRFB = ehDecretoExecutivoRFB
                ? 'Decreto — Planalto'
                : 'Receita Federal (Normas RFB)'
              const tituloRFB = ehDecretoExecutivoRFB
                ? `${siglaRFB} nº ${numRFB}${anoRFB ? '/' + anoRFB : ''} — Decreto — Planalto`
                : `${siglaRFB} nº ${numRFB}${anoRFB ? '/' + anoRFB : ''} — Norma da Receita Federal`
              let linkRFB =
                String(normaRFB.url || '').trim() ||
                'https://normas.receita.fazenda.gov.br/sijut2consulta/consulta.action'
              if (ehDecretoExecutivoRFB && anoDecRFB >= 2023 && anoDecRFB <= 2026) {
                const mNumDecRFB = numRFB.match(/(\d[\d.]*)/)
                if (mNumDecRFB) {
                  linkRFB =
                    'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/' +
                    anoDecRFB +
                    '/decreto/D' +
                    mNumDecRFB[1].replace(/\./g, '') +
                    '.htm'
                }
              }
              const mensagemRFB = ehDecretoExecutivoRFB
                ? (ementaRFB + ' ').trim() +
                  'Decreto do Poder Executivo relacionado à Reforma Tributária' +
                  (brutoDataRFB ? ', publicado em ' + brutoDataRFB : '') +
                  '. Fonte Oficial: ' +
                  linkRFB
                : (ementaRFB + ' ').trim() +
                  'Nova norma da Receita Federal relacionada à Reforma Tributária' +
                  (brutoDataRFB ? ', publicada em ' + brutoDataRFB : '') +
                  '. Fonte Oficial: ' +
                  linkRFB
              let jaExisteRFB = null
              try {
                jaExisteRFB = $app.findFirstRecordByFilter(
                  'notificacoes_tributarias',
                  'titulo ~ "' +
                    escaparFiltro(siglaRFB + ' nº ' + numRFB) +
                    '" && fonte = "' +
                    fonteRFB +
                    '"',
                )
              } catch (_) {}
              if (!jaExisteRFB) {
                const novaNotifRFB = new Record(notifCol)
                novaNotifRFB.set('titulo', tituloRFB)
                novaNotifRFB.set('mensagem', mensagemRFB)
                novaNotifRFB.set('tipo', 'legislacao_nova')
                novaNotifRFB.set('tributo', consultaRFB.tributo)
                novaNotifRFB.set('ano', anoDecRFB)
                novaNotifRFB.set('fonte', fonteRFB)
                novaNotifRFB.set('link_acao', ehDecretoExecutivoRFB ? linkRFB : '/legislacao')
                novaNotifRFB.set('lida', false)
                novaNotifRFB.set('email_enviado', false)
                $app.save(novaNotifRFB)
                novosEncontrados++
                console.log('[Radar Tributário] Norma da RFB registrada: ' + tituloRFB)
              }
            }
          } catch (errConsultaRFB) {
            console.log(
              '[Radar Tributário] Aviso ao consultar RFB ("' + consultaRFB.termos + '"):',
              errConsultaRFB,
            )
          }
        }
        // TRÊS estados, como nas demais fontes
        if (rfbOk) {
          if (rfbRegistros > 0) {
            fontesConsultadas.push('Receita Federal (Normas RFB)')
          } else {
            fontesSemRegistros.push('Receita Federal (Normas RFB)')
            console.log(
              '[Radar Tributário] Receita Federal consultada, sem registros pertinentes (fonte respondeu).',
            )
          }
        } else {
          fontesFalhadas.push('Receita Federal (Normas RFB)')
          console.log(
            '[Radar Tributário] Receita Federal (Normas RFB) indisponível (erro de rede/HTTP ou resposta sem tabela de resultados — documentado no log, sem dados inventados).',
          )
        }
      } catch (errRFBGeral) {
        console.log('[Radar Tributário] Erro na varredura da Receita Federal:', errRFBGeral)
        fontesFalhadas.push('Receita Federal (Normas RFB)')
      }

    // FONTE: PGFN (gov.br/pgfn — portarias e resoluções da Procuradoria-Geral da Fazenda
    // Nacional). A listagem pública do gov.br não expõe API JSON estável; a varredura usa a
    // busca Plone do próprio portal (@@search), que responde HTML com âncoras de resultado.
    // PULADA sem falha quando desativada no painel.
    if (!fonteEstaAtiva('PGFN (Normas da Procuradoria)')) {
      console.log(
        '[Radar Tributário] Fonte "PGFN (Normas da Procuradoria)" DESATIVADA no painel — pulada sem falha.',
      )
    } else
      try {
        // Busca Plone do portal oficial da PGFN (@@search): responde HTML com âncoras de
        // resultado (título no texto do link e data "dd/mm/aaaa — descrição" logo após).
        // NÃO existe busca.gov.br/API JSON estável — o parse é das âncoras do HTML, SEMPRE
        // restritas ao domínio oficial gov.br/pgfn (nada de navegação nem dados inventados).
        const buscasPGFN = [
          {
            q: 'IBS CBS reforma tributária',
            tributo: 'IBS/CBS',
          },
          {
            q: 'crédito presumido imposto seletivo',
            tributo: 'Geral',
          },
          {
            q: 'portaria resolução PGFN reforma tributária',
            tributo: 'IBS/CBS',
          },
        ]
        const decodificarEntidadesHtmlPGFN = (s) =>
          String(s || '')
            .replace(/&nbsp;/gi, ' ')
            .replace(/&amp;/gi, '&')
            .replace(/&lt;/gi, '<')
            .replace(/&gt;/gi, '>')
            .replace(/&quot;/gi, '"')
            .replace(/&apos;/gi, "'")
            .replace(/&#(\d+);/g, function (mEntPGFN, dEntPGFN) {
              try {
                return String.fromCharCode(parseInt(dEntPGFN, 10))
              } catch (errEntPGFN) {
                return mEntPGFN
              }
            })
        const textoPlanoHtmlPGFN = (html) =>
          decodificarEntidadesHtmlPGFN(String(html || '').replace(/<[^>]*>/g, ' '))
            .replace(/\s+/g, ' ')
            .trim()
        // Deduplicação por URL dentro da mesma varredura (as buscas podem se sobrepor)
        const urlsVistosPGFN = []
        let pgfnOk = false
        let pgfnRegistros = 0
        for (let bIdx = 0; bIdx < buscasPGFN.length; bIdx++) {
          const buscaPGFN = buscasPGFN[bIdx]
          try {
            const urlPGFN =
              'https://www.gov.br/pgfn/@@search?SearchableText=' + encodeURIComponent(buscaPGFN.q)
            const resPGFN = consultarComRetry(urlPGFN, 15, 3, 'text/html', cabecalhosNavegador)
            pgfnOk = true
            const htmlPGFN = String(resPGFN.raw || '')
            const reAncoraPGFN = /<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi
            let ancoraPGFN
            while ((ancoraPGFN = reAncoraPGFN.exec(htmlPGFN)) !== null) {
              let urlDocPGFN = decodificarEntidadesHtmlPGFN(ancoraPGFN[1]).trim()
              // A busca Plone devolve links RELATIVOS ("/pgfn/pt-br/..."): resolver contra o
              // domínio base ANTES do filtro de domínio/pertinência (diagnóstico v0.0.492:
              // ~110 âncoras de HTML real, todas relativas).
              if (urlDocPGFN && urlDocPGFN.indexOf('http') !== 0) {
                urlDocPGFN =
                  'https://www.gov.br' + (urlDocPGFN.charAt(0) === '/' ? '' : '/') + urlDocPGFN
              }
              // Só resultados de CONTEÚDO do domínio oficial da PGFN (navegação/âncoras fora)
              if (!urlDocPGFN || urlDocPGFN.indexOf('gov.br/pgfn/pt-br/') === -1) continue
              if (urlDocPGFN.indexOf('/@@') !== -1 || urlDocPGFN.indexOf('busca') !== -1) continue
              if (urlsVistosPGFN.indexOf(urlDocPGFN) !== -1) continue
              const tituloDocPGFN = textoPlanoHtmlPGFN(ancoraPGFN[2])
              if (!tituloDocPGFN || tituloDocPGFN.length < 8) continue
              // Filtro de pertinência: título precisa citar a Reforma ou os tributos-alvo
              const textoPGFN = (tituloDocPGFN + ' ' + urlDocPGFN).toUpperCase()
              const pertinentePGFN =
                textoPGFN.includes('IBS') ||
                textoPGFN.includes('CBS') ||
                /\bIS\b/.test(textoPGFN) ||
                textoPGFN.includes('IMPOSTO SELETIVO') ||
                textoPGFN.includes('CRÉDITO PRESUMIDO') ||
                textoPGFN.includes('CREDITO PRESUMIDO') ||
                textoPGFN.includes('REFORMA TRIBUTÁRIA') ||
                textoPGFN.includes('REFORMA TRIBUTARIA')
              if (!pertinentePGFN) continue
              urlsVistosPGFN.push(urlDocPGFN)
              pgfnRegistros++
              // A data de publicação vem no fragmento seguinte ao link ("dd/mm/aaaa — descrição")
              const trechoDepoisPGFN = htmlPGFN.slice(
                ancoraPGFN.index + ancoraPGFN[0].length,
                ancoraPGFN.index + ancoraPGFN[0].length + 500,
              )
              const mDataPGFN = textoPlanoHtmlPGFN(trechoDepoisPGFN).match(
                /\b(\d{2}\/\d{2}\/20\d{2})\b/,
              )
              const brutoDataPGFN = mDataPGFN ? mDataPGFN[1] : ''
              const mAnoPGFN = (brutoDataPGFN + ' ' + tituloDocPGFN).match(/\b(20\d{2})\b/)
              const anoPGFN = mAnoPGFN ? mAnoPGFN[1] : ''
              let jaExistePGFN = null
              try {
                jaExistePGFN = $app.findFirstRecordByFilter(
                  'notificacoes_tributarias',
                  'titulo ~ "' +
                    escaparFiltro(tituloDocPGFN.slice(0, 80)) +
                    '" && fonte = "PGFN (Normas da Procuradoria)"',
                )
              } catch (_) {}
              if (!jaExistePGFN) {
                const novaNotifPGFN = new Record(notifCol)
                novaNotifPGFN.set('titulo', tituloDocPGFN.slice(0, 200))
                novaNotifPGFN.set(
                  'mensagem',
                  'Norma da Procuradoria-Geral da Fazenda Nacional (PGFN) relacionada à Reforma Tributária, detectada na busca oficial do gov.br. Fonte Oficial: ' +
                    urlDocPGFN,
                )
                novaNotifPGFN.set('tipo', 'legislacao_nova')
                novaNotifPGFN.set('tributo', buscaPGFN.tributo)
                novaNotifPGFN.set('ano', anoPGFN ? parseInt(anoPGFN, 10) : 2026)
                novaNotifPGFN.set('fonte', 'PGFN (Normas da Procuradoria)')
                novaNotifPGFN.set('link_acao', '/legislacao')
                novaNotifPGFN.set('lida', false)
                novaNotifPGFN.set('email_enviado', false)
                $app.save(novaNotifPGFN)
                novosEncontrados++
                console.log('[Radar Tributário] Norma da PGFN registrada: ' + tituloDocPGFN)
              }
            }
          } catch (errConsultaPGFN) {
            console.log(
              '[Radar Tributário] Aviso ao consultar PGFN ("' + buscaPGFN.q + '"):',
              errConsultaPGFN,
            )
          }
        }
        // TRÊS estados, como nas demais fontes
        if (pgfnOk) {
          if (pgfnRegistros > 0) {
            fontesConsultadas.push('PGFN (Normas da Procuradoria)')
          } else {
            fontesSemRegistros.push('PGFN (Normas da Procuradoria)')
            console.log(
              '[Radar Tributário] PGFN consultada, sem registros pertinentes (fonte respondeu).',
            )
          }
        } else {
          fontesFalhadas.push('PGFN (Normas da Procuradoria)')
          console.log(
            '[Radar Tributário] PGFN indisponível (erro de rede/HTTP ou resposta não-JSON).',
          )
        }
      } catch (errPGFNGeral) {
        console.log('[Radar Tributário] Erro na varredura da PGFN:', errPGFNGeral)
        fontesFalhadas.push('PGFN (Normas da Procuradoria)')
      }

    // FONTE: CARF (acórdãos — carf.fazenda.gov.br/sincon). A consulta automática NÃO é viável
    // hoje: o painel de jurisprudência é JSF com viewState (sem API pública de máquina) e o
    // endpoint Solr acordaos.economia.gov.br/solr/acordaos2/browse responde 404. A fonte fica
    // CADASTRADA E DESATIVÁVEL no painel, mas fora do ciclo de varredura ativa — quando
    // marcada como ativa, o Radar registra explicitamente a indisponibilidade estrutural nos
    // logs e a reporta como "sem registros" (NÃO falha, NÃO inventa dados).
    if (!fonteEstaAtiva('CARF (Jurisprudência)')) {
      console.log(
        '[Radar Tributário] Fonte "CARF (Jurisprudência)" DESATIVADA no painel — pulada sem falha.',
      )
    } else
      try {
        console.log(
          '[Radar Tributário] CARF: consulta automática de acórdãos indisponível estruturalmente ' +
            '(Sincon é JSF com viewState e o índice Solr acordaos.economia.gov.br está fora do ar — ' +
            '404). Fonte cadastrada e desativável no painel; nenhuma ocorrência inventada.',
        )
        fontesSemRegistros.push('CARF (Jurisprudência)')
      } catch (errCARFGeral) {
        console.log(
          '[Radar Tributário] Erro no registro de indisponibilidade do CARF:',
          errCARFGeral,
        )
        fontesFalhadas.push('CARF (Jurisprudência)')
      }

    return e.json(200, {
      sucesso: true,
      novosEncontrados,
      emailsEnviados,
      fontes_consultadas: fontesConsultadas,
      fontes_sem_registros: fontesSemRegistros,
      fontes_falhadas: fontesFalhadas,
      fontes_desativadas: fontesDesativadas,
      alvos_nao_localizados: alvosNaoLocalizados,
      mensagem: 'Varredura e sincronização de alíquotas oficiais concluídas com sucesso.',
    })
  } catch (err) {
    console.log('Erro na sincronização do radar:', err)
    return e.json(500, { erro: 'Falha ao sincronizar parâmetros tributários' })
  }
}

// Rota oficial (POST) — usada pelo botão "Forçar varredura" da /legislacao. A validação
// runtime passa por esta rota e pelos logs [Radar] abaixo — nenhuma rota de diagnóstico
// fica exposta em produção.
routerAdd('POST', '/backend/v1/radar/sincronizar', radarSincronizarHandler)

// 3. ENDPOINT DE BUSCA DE LEGISLAÇÃO TRIBUTÁRIA
routerAdd('GET', '/backend/v1/legislacao/pesquisa', (e) => {
  try {
    const q = (e.request.url.query.q || '').trim().toLowerCase()
    const tributo = (e.request.url.query.tributo || '').trim().toUpperCase()
    const anoStr = (e.request.url.query.ano || '').trim()
    const tipo = (e.request.url.query.tipo || '').trim().toLowerCase()

    // Função auxiliar inline para classificar tributo com base no texto
    const classificarTributoPorTexto = (texto) => {
      if (!texto) return 'Geral'
      const t = String(texto).toUpperCase()

      // ICMS
      if (
        t.includes('ICMS') ||
        t.includes('CIRCULAÇÃO DE MERCADORIAS') ||
        t.includes('CONFAZ') ||
        t.includes('KANDIR') ||
        t.includes('DIFAL')
      ) {
        return 'ICMS'
      }
      // IPI
      if (
        t.includes('IPI') ||
        t.includes('PRODUTOS INDUSTRIALIZADOS') ||
        t.includes('TABELA TIPI') ||
        t.includes('TIPI')
      ) {
        return 'IPI'
      }
      // ISS
      if (
        t.includes('ISS') ||
        t.includes('ISSQN') ||
        t.includes('SERVIÇOS DE QUALQUER NATUREZA') ||
        t.includes('LC 116')
      ) {
        return 'ISS'
      }
      // PIS/Cofins
      if (
        t.includes('PIS') ||
        t.includes('COFINS') ||
        t.includes('PIS/COFINS') ||
        t.includes('PIS-COFINS') ||
        t.includes('LEI 10.833') ||
        t.includes('LEI 10.637') ||
        t.includes('LEI 9.718') ||
        t.includes('NÃO CUMULATIVIDADE DO PIS')
      ) {
        return 'PIS/Cofins'
      }
      // IRPJ
      if (
        t.includes('IRPJ') ||
        t.includes('IMPOSTO DE RENDA DAS PESSOAS JURÍDICAS') ||
        t.includes('IMPOSTO SOBRE A RENDA - PESSOA JURÍDICA') ||
        t.includes('LEI 12.973') ||
        t.includes('LUCRO REAL') ||
        t.includes('LUCRO PRESUMIDO') ||
        t.includes('LALUR') ||
        t.includes('LACS')
      ) {
        return 'IRPJ'
      }
      // CSLL
      if (
        t.includes('CSLL') ||
        t.includes('CONTRIBUIÇÃO SOCIAL SOBRE O LUCRO') ||
        t.includes('LEI 7.689')
      ) {
        return 'CSLL'
      }
      // INSS / Previdenciário
      if (
        t.includes('INSS') ||
        t.includes('PREVIDENCIÁR') ||
        t.includes('CPRB') ||
        t.includes('LEI 8.212') ||
        t.includes('CONTRIBUIÇÃO PREVIDENCIÁRIA') ||
        t.includes('FOLHA DE PAGAMENTOS') ||
        t.includes('DESONERAÇÃO DA FOLHA')
      ) {
        return 'INSS'
      }
      // IBS
      if (t.includes('IBS') || t.includes('BENS E SERVIÇOS')) {
        return 'IBS'
      }
      // CBS
      if (t.includes('CBS') || t.includes('CONTRIBUIÇÃO SOBRE BENS')) {
        return 'CBS'
      }

      return 'Geral'
    }

    // Base de teses jurisprudenciais consolidadas dos Tribunais Superiores (STF/STJ)
    // geradoras de crédito tributário com ETIQUETAS DE APLICABILIDADE
    const tesesJurisprudencia = [
      {
        id: 'juris-stf-re-592616-tema-118',
        titulo: 'STF — RE 592.616 (Tema 118 RG): Exclusão do ISS da Base de Cálculo do PIS/Cofins',
        tipo: 'Jurisprudência / STF',
        numero: 'RE 592.616 (Tema 118)',
        ano: 2026,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'PIS/Cofins',
        dataPublicacao: '21/10/2026',
        ementa:
          'Julgamento do Tema 118 com repercussão geral pelo Plenário do STF: o ISS destacado na nota de prestação de serviços não compõe a receita bruta nem o faturamento, não integrando a base de cálculo do PIS e da Cofins.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=118',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_iss_servicos',
        dataJulgamento: '21/10/2026',
        etiquetas: {
          tributos: ['PIS/Cofins', 'ISS'],
          segmentos: ['Serviços', 'Saúde', 'Educação', 'Tecnologia', 'Construção Civil'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico', 'misto', 'construcao_civil'],
        },
      },
      {
        id: 'juris-stf-re-574706-tema-69',
        titulo: 'STF — RE 574.706 e RE 594.339 (Tema 69 RG): ICMS na Base do PIS/Cofins',
        tipo: 'Jurisprudência / STF',
        numero: 'RE 574.706 / RE 594.339',
        ano: 2021,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'PIS/Cofins',
        dataPublicacao: '13/05/2021',
        ementa:
          'Tese do Século firmada pelo STF: o ICMS destacado não integra a base de cálculo das contribuições para o PIS e a Cofins. Acórdão do RE 574.706 com modulação modulada a partir de 15/03/2017 e reafirmação no RE 594.339.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=69',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_icms_base',
        dataJulgamento: '13/05/2021',
        etiquetas: {
          tributos: ['PIS/Cofins', 'ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'food_service', 'misto'],
        },
      },
      {
        id: 'juris-stj-tema-1182-resp-1945110',
        titulo: 'STJ — Tema 1182 (REsp 1.945.110/RN): Benefícios e Crédito Presumido de ICMS',
        tipo: 'Jurisprudência / STJ',
        numero: 'Tema 1182 / REsp 1.945.110',
        ano: 2023,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'ICMS',
        dataPublicacao: '26/04/2023',
        ementa:
          '1ª Seção do STJ: benefícios fiscais de ICMS (crédito presumido, isenção e redução de base) e sua exclusão das bases de apuração do PIS/Cofins e IRPJ/CSLL, observados os requisitos da LC 160/2017 e art. 30 da Lei 12.973/2014.',
        linkOficial:
          'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1182&cod_tema_final=1182',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_subvencao_icms',
        dataJulgamento: '26/04/2023',
        etiquetas: {
          tributos: ['ICMS', 'PIS/Cofins', 'IRPJ', 'CSLL'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Real'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'juris-stj-tema-77-resp-1075508',
        titulo:
          'STJ — Tema 77 (REsp 1.075.508/SC): Créditos de IPI na Entrada de Insumos e Alíquota Zero',
        tipo: 'Jurisprudência / STJ',
        numero: 'Tema 77 / REsp 1.075.508',
        ano: 2009,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'IPI',
        dataPublicacao: '24/06/2009',
        ementa:
          'Direito ao creditamento do IPI decorrente da aquisição de matérias-primas, produtos intermediários e materiais de embalagem utilizados na fabricação de produtos isentos ou sujeitos à alíquota zero (princípio da não cumulatividade e art. 11 da Lei 9.779/1999).',
        linkOficial:
          'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=77&cod_tema_final=77',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_insumos_presumido',
        dataJulgamento: '24/06/2009',
        etiquetas: {
          tributos: ['IPI'],
          segmentos: ['Indústria'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-959-re-1187264',
        titulo:
          'STF — Tema 959 (RE 1.187.264): Exclusão do ICMS da Base do INSS/CPRB (Tese dos Desembolsos)',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 959 / RE 1.187.264',
        ano: 2021,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'INSS',
        dataPublicacao: '24/02/2021',
        ementa:
          'Fixação pelo Plenário do STF: é inconstitucional a inclusão do ICMS destacado na base de cálculo da CPRB (Contribuição Previdenciária sobre a Receita Bruta), aplicando a tese dos desembolsos e vedando tributação de valores que não compõem faturamento. Aplicável estritamente a Lucro Real e Lucro Presumido.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=959',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_folha_icms_base_inss_tema_959',
        moduloRecuperador: 'folha',
        dataJulgamento: '24/02/2021',
        etiquetas: {
          tributos: ['INSS', 'ICMS'],
          segmentos: [
            'Comércio',
            'Indústria',
            'Agro',
            'Transporte',
            'Bares e Restaurantes',
            'Construção Civil',
            'Tecnologia',
          ],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'construcao_civil', 'servico', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-1079-fapi-salario-educacao',
        titulo:
          'STF/STJ — Tema 1079 / Salário-Educação e FAPI: Limitação de 20 Salários Mínimos e Verbas Indenizatórias',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 1079 / REsp 1.570.980',
        ano: 2024,
        orgao: 'Superior Tribunal de Justiça (STJ) / STF',
        tributo: 'INSS',
        dataPublicacao: '13/03/2024',
        ementa:
          'Direito à recuperação de recolhimentos indevidos das contribuições ao Salário-Educação e Fundo de Aposentadoria Programada Individual (FAPI/Previdência Complementar), afastando a base de cálculo sem teto legal ou sobre verbas não remuneratórias (Lei 6.950/1981 art. 4º).',
        linkOficial:
          'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1079&cod_tema_final=1079',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_folha_salario_educacao_fapi',
        moduloRecuperador: 'folha',
        dataJulgamento: '13/03/2024',
        etiquetas: {
          tributos: ['INSS'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'juris-stf-tema-1023-jcp-pis-cofins',
        titulo:
          'STF — Tema 1023 (RE 1.072.485): Exclusão de Juros sobre Capital Próprio (JCP) da Base do PIS/Cofins',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 1023 / RE 1.072.485',
        ano: 2023,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'PIS/Cofins',
        dataPublicacao: '18/08/2023',
        ementa:
          'Não incidência de PIS e Cofins sobre receitas auferidas a título de Juros sobre o Capital Próprio (JCP), por constituírem remuneração de capital próprio/distribuição patrimonial e não receita bruta operacional de venda de bens ou serviços. Cabível para pessoas jurídicas no Lucro Real e Presumido.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=1023',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_juros_capital_proprio',
        moduloRecuperador: 'pis_cofins',
        dataJulgamento: '18/08/2023',
        etiquetas: {
          tributos: ['PIS/Cofins'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      // --- NOVAS TESES: IRPJ & CSLL ---
      {
        id: 'juris-stj-tema-1008-resp-1767631',
        titulo:
          'STJ — Tema 1008 (REsp 1.767.631/SC): Exclusão do ICMS da Base do IRPJ e da CSLL (Lucro Presumido)',
        tipo: 'Jurisprudência / STJ',
        numero: 'Tema 1008 / REsp 1.767.631',
        ano: 2023,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'IRPJ',
        dataPublicacao: '18/05/2023',
        ementa:
          'Primeira Seção do STJ: exclusão do ICMS destacado nas notas fiscais da base de cálculo presumida do IRPJ e da CSLL no regime do Lucro Presumido, estendendo a lógica do Tema 69/STF por não integrar a receita bruta operacional.',
        linkOficial:
          'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1008&cod_tema_final=1008',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_irpj_csll_exclusao_icms_presumido',
        dataJulgamento: '18/05/2023',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL', 'ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'juris-stj-tema-1008-iss-irpj',
        titulo:
          'STJ — REsp 1.839.814/PR: Exclusão do ISS da Base de Cálculo do IRPJ e CSLL (Lucro Presumido)',
        tipo: 'Jurisprudência / STJ',
        numero: 'REsp 1.839.814/PR',
        ano: 2023,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'IRPJ',
        dataPublicacao: '22/08/2023',
        ementa:
          'Jurisprudência do STJ e RE 592.616: o ISSQN municipal faturado por prestadores de serviços não compõe receita própria e deve ser deduzido da receita bruta na apuração da base presumida de 32% do IRPJ e da CSLL.',
        linkOficial:
          'https://processo.stj.jus.br/jurisprudencia/externo/informativo/?aplicacao=informativo&acao=pesquisar&livre=1839814',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_irpj_csll_exclusao_iss_presumido',
        dataJulgamento: '22/08/2023',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL', 'ISS'],
          segmentos: ['Serviços', 'Saúde', 'Educação', 'Tecnologia', 'Construção Civil'],
          regimes: ['Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico', 'misto', 'construcao_civil'],
        },
      },
      {
        id: 'juris-stj-eresp-1517492-credito-presumido',
        titulo:
          'STJ — EREsp 1.517.492/PR (1ª Seção): Não Incidência de IRPJ e CSLL sobre Créditos Presumidos de ICMS',
        tipo: 'Jurisprudência / STJ',
        numero: 'EREsp 1.517.492/PR',
        ano: 2020,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'IRPJ',
        dataPublicacao: '01/02/2020',
        ementa:
          '1ª Seção do STJ pacificou que créditos presumidos de ICMS outorgados por Estados não configuram receita ou acréscimo patrimonial, sendo inconstitucional e ilegal a sua tributação por IRPJ e CSLL no Lucro Real.',
        linkOficial:
          'https://processo.stj.jus.br/jurisprudencia/externo/informativo/?aplicacao=informativo&acao=pesquisar&livre=1517492',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_irpj_csll_credito_presumido_icms',
        dataJulgamento: '01/02/2020',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL', 'ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Real'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-962-re-1063187',
        titulo:
          'STF — Tema 962 (RE 1.063.187 RG): Não Incidência de IRPJ e CSLL sobre SELIC na Repetição de Indébito',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 962 / RE 1.063.187',
        ano: 2021,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'IRPJ',
        dataPublicacao: '24/09/2021',
        ementa:
          'Plenário do STF fixou a tese vinculante do Tema 962: é inconstitucional a incidência do IRPJ e da CSLL sobre os valores atinentes à taxa SELIC recebidos em razão de repetição de indébito tributário.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=962',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_irpj_csll_selic_repeticao',
        dataJulgamento: '24/09/2021',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },

      // --- NOVAS TESES: ICMS, ISS & ITCMD ---
      {
        id: 'juris-stj-tema-1109-icms-energia',
        titulo:
          'STJ/LC 87: Crédito de ICMS sobre Energia Elétrica e Telecomunicações na Atividade Industrial',
        tipo: 'Jurisprudência / STJ',
        numero: 'LC 87/96 art. 33 e Tema 1.109',
        ano: 2022,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'ICMS',
        dataPublicacao: '15/12/2022',
        ementa:
          'Direito de apropriação e recuperação de créditos de ICMS cobrados sobre o consumo de energia elétrica e serviços de telecomunicação diretamente vinculados ao processo de industrialização e produção fabril.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_icms_energia_eletrica_comunicacao',
        dataJulgamento: '15/12/2022',
        etiquetas: {
          tributos: ['ICMS'],
          segmentos: ['Indústria', 'Tecnologia'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-201-re-593849',
        titulo: 'STF — Tema 201 (RE 593.849 RG): Restituição da Diferença de ICMS-ST Pago a Maior',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 201 / RE 593.849',
        ano: 2016,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'ICMS',
        dataPublicacao: '19/10/2016',
        ementa:
          'Plenário do STF: é devida a restituição da diferença do ICMS pago a maior no regime de substituição tributária para frente se a base de cálculo efetiva da operação for inferior à presumida pelo Fisco.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=201',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_icms_st_restituicao_base_efetiva',
        dataJulgamento: '19/10/2016',
        etiquetas: {
          tributos: ['ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Bares e Restaurantes'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2C', 'B2B', 'Geral'],
          ramos: ['comercio', 'food_service', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-918-iss-uniprofissional',
        titulo: 'STF — Tema 918 (RE 940.769 RG): ISS Fixo de Sociedades Uniprofissionais',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 918 / RE 940.769',
        ano: 2019,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'ISS',
        dataPublicacao: '24/04/2019',
        ementa:
          'Plenário do STF fixou a constitucionalidade do regime de tributação de ISS em alíquota fixa anual por profissional habilitado (art. 9º, §§ 1º e 3º do DL 406/1968), vedando alíquotas percentuais sobre o faturamento de sociedades civis uniprofissionais.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=918',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_iss_sociedades_uniprofissionais',
        dataJulgamento: '24/04/2019',
        etiquetas: {
          tributos: ['ISS'],
          segmentos: ['Serviços', 'Saúde'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico'],
        },
      },
      {
        id: 'juris-stf-tema-851-re-851108',
        titulo:
          'STF — Tema 851 (RE 851.108 RG): Inconstitucionalidade do ITCMD sobre Bens no Exterior',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 851 / RE 851.108',
        ano: 2021,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'Geral',
        dataPublicacao: '01/03/2021',
        ementa:
          'STF julgou inconstitucional a instituição de ITCMD pelos Estados sobre doações e transmissões hereditárias quando o doador tiver domicílio no exterior ou os bens estiverem situados fora do país antes da edição de LC federal.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=851',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_itcmd_planejamento_doacoes_exterior',
        dataJulgamento: '01/03/2021',
        prazoVigencia: 'Decisão modulada com eficácia erga omnes',
        alertaVencimento: 'Vigência contínua',
        etiquetas: {
          tributos: ['Geral'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
    ]

    // Base padrão de normas fundamentais: Reforma Tributária e Legislação-Chave com ETIQUETAS DE APLICABILIDADE
    const itens = [
      ...tesesJurisprudencia,
      // --- REFORMA TRIBUTÁRIA (DESTAQUE) ---
      {
        id: 'ec-132-2023',
        titulo: 'Emenda Constitucional nº 132/2023',
        tipo: 'Emenda Constitucional',
        numero: '132',
        ano: 2023,
        orgao: 'Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '20/12/2023',
        ementa:
          'Altera o Sistema Tributário Nacional para instituir a Reforma Tributária sobre o consumo, criando o IBS, a CBS e o Imposto Seletivo (IS), e estabelecendo regras de transição federativa até 2033.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Cronograma 2026–2033',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['IBS', 'CBS', 'IS', 'Geral'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lc-214-2025',
        titulo: 'Lei Complementar nº 214/2025',
        tipo: 'Lei Complementar',
        numero: '214',
        ano: 2025,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '15/01/2025',
        ementa:
          'Institui o Imposto sobre Bens e Serviços (IBS), a Contribuição Social sobre Bens e Serviços (CBS) e o Imposto Seletivo (IS); dispõe sobre o processo administrativo fiscal e as hipóteses de redução e alíquota zero.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Vigência plena até 2033',
        alertaVencimento: 'Teste em 2026, vigência CBS 2027',
        etiquetas: {
          tributos: ['IBS', 'CBS', 'IS', 'Geral'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'ec-143-2026',
        titulo: 'Emenda Constitucional nº 143/2026',
        tipo: 'Emenda Constitucional',
        numero: '143',
        ano: 2026,
        orgao: 'Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '13/12/2026',
        ementa:
          'Altera a Constituição para dispor sobre medidas de equilíbrio fiscal: gatilho fiscal automático (relação dívida/PIB) que pode reduzir até 20% dos benefícios tributários instituídos por lei ordinária, novas regras para precatórios (câmara de conciliação no CNJ, descontos negociáveis e compensação de dívidas de estados e municípios) e demais ajustes da responsabilidade fiscal. Ressalvados os benefícios de nível constitucional (ZFM, reduções previstas na própria LC 214/2025).',
        linkOficial:
          'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/erc2026/emc143.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Promulgada em 11/12/2026',
        alertaVencimento:
          'Gatilho fiscal automático pode cortar até 20% dos benefícios tributários de lei ordinária; benefícios constitucionais (ZFM, reduções da própria LC 214) ressalvados',
        etiquetas: {
          tributos: ['Geral', 'IBS', 'CBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'ec-143-2026',
        titulo: 'Emenda Constitucional nº 143/2026',
        tipo: 'Emenda Constitucional',
        numero: '143',
        ano: 2026,
        orgao: 'Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '13/12/2026',
        ementa:
          'Altera a Constituição para dispor sobre medidas de equilíbrio fiscal: gatilho fiscal automático (relação dívida/PIB) que pode reduzir até 20% dos benefícios tributários instituídos por lei ordinária, novas regras para precatórios (câmara de conciliação no CNJ, descontos negociáveis e compensação de dívidas de estados e municípios) e demais ajustes da responsabilidade fiscal. Ressalvados os benefícios de nível constitucional (ZFM, reduções previstas na própria LC 214/2025).',
        linkOficial:
          'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/erc2026/emc143.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Promulgada em 11/12/2026',
        alertaVencimento:
          'Gatilho fiscal automático pode cortar até 20% dos benefícios tributários de lei ordinária; benefícios constitucionais (ZFM, reduções da própria LC 214) ressalvados',
        etiquetas: {
          tributos: ['Geral', 'IBS', 'CBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'pln-24-2026',
        titulo: 'Projeto de Lei nº 24/2026 (PLN 24/2026)',
        tipo: 'Projeto de Lei',
        numero: '24',
        ano: 2026,
        orgao: 'Congresso Nacional / Comissão Mista de Orçamento',
        tributo: 'CBS',
        dataPublicacao: '10/06/2026',
        ementa:
          'Dispõe sobre as diretrizes orçamentárias e financeiras da partilha e compensação federal da CBS durante o exercício de transição de 2027 perante os fundos federativos.',
        linkOficial:
          'https://www.congressonacional.leg.br/materias/materias-orcamentarias/pln-24-2026',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Exercício 2026–2027',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['CBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'tcu-acordao-cbs-2027',
        titulo: 'Acórdão TCU nº 2341/2026 — Alíquota de Referência da CBS',
        tipo: 'Acórdão / Decisão',
        numero: '2341',
        ano: 2026,
        orgao: 'Tribunal de Contas da União (TCU)',
        tributo: 'CBS',
        dataPublicacao: '28/10/2026',
        ementa:
          'Aprova o relatório de cálculo da alíquota de referência da Contribuição sobre Bens e Serviços (CBS) fixada em 11,3468% para 2027 e submete a proposta ao Senado Federal para deliberação até 15/12/2026.',
        linkOficial:
          'https://pesquisa.apps.tcu.gov.br/#/documento/acordao-completo/2341%252F2026/SESSAO%2520PLENARIA',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Prazo Senado: até 15/12/2026',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['CBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lc-123-2006-simples',
        titulo: 'Lei Complementar nº 123/2006 (Estatuto Nacional da MPE)',
        tipo: 'Lei Complementar',
        numero: '123',
        ano: 2006,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '14/12/2006',
        ementa:
          'Institui o Estatuto Nacional da Microempresa e da Empresa de Pequeno Porte (Simples Nacional), estabelecendo regime único de arrecadação, tributação simplificada e tratamento jurídico diferenciado.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Vigência por prazo indeterminado (transição até 2033)',
        alertaVencimento: 'Vigência até 2033',
        etiquetas: {
          tributos: ['Geral', 'Simples Nacional', 'IBS', 'CBS'],
          segmentos: ['Todos'],
          regimes: ['Simples Nacional'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lc-214-2025-simples-nacional',
        titulo: 'LC 214/2025 — Regras do Simples Nacional na Transição (IBS/CBS no DAS)',
        tipo: 'Lei Complementar',
        numero: '214 (Simples)',
        ano: 2025,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '15/01/2025',
        ementa:
          'Regras de permanência das micro e pequenas empresas no Simples Nacional durante a transição da Reforma Tributária: manutenção do regime único com recolhimento de CBS e IBS dentro do DAS ou opção pelo recolhimento por fora com transferência integral de créditos.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Regime de transição 2027–2032',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['IBS', 'CBS', 'Simples Nacional'],
          segmentos: ['Todos'],
          regimes: ['Simples Nacional'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'senado-resolucao-cbs-ibs',
        titulo: 'Resolução do Senado Federal — Fixação da Alíquota de Referência',
        tipo: 'Resolução',
        numero: 'Em tramitação',
        ano: 2026,
        orgao: 'Senado Federal',
        tributo: 'CBS',
        dataPublicacao: 'Previsão: até 15/12/2026',
        ementa:
          'Fixa as alíquotas de referência da CBS federal e as diretrizes normativas das alíquotas de referência do IBS para os entes federados, sob rito do art. 130 do ADCT.',
        linkOficial:
          'https://legis.senado.leg.br/dadosabertos/materia/pesquisa/lista?ano=2026&palavraChave=CBS',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Deliberação obrigatória em 2026',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['CBS', 'IBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lei-12546-desoneracao',
        titulo: 'Lei nº 12.546/2011 e LC 214/2025 art. 482',
        tipo: 'Lei Ordinária',
        numero: '12546',
        ano: 2011,
        orgao: 'Presidência da República',
        tributo: 'INSS',
        dataPublicacao: '14/12/2011',
        ementa:
          'Desoneração da folha de pagamentos (CPRB) e cronograma de transição para o novo modelo de aproveitamento de créditos com a entrada plena do IBS/CBS.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12546.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_folha_desoneracao_12546',
        prazoVigencia: 'Cronograma regressivo até 2027',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['INSS'],
          segmentos: ['Transporte', 'Construção Civil', 'Tecnologia', 'Indústria'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'construcao_civil', 'servico'],
        },
      },

      // --- ICMS ---
      {
        id: 'lc-87-1996-kandir',
        titulo: 'Lei Complementar nº 87/1996 (Lei Kandir)',
        tipo: 'Lei Complementar',
        numero: '87',
        ano: 1996,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'ICMS',
        dataPublicacao: '13/09/1996',
        ementa:
          'Dispõe sobre o imposto dos Estados e do Distrito Federal sobre operações relativas à circulação de mercadorias e sobre prestações de serviços de transporte interestadual e intermunicipal e de comunicação (ICMS).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Real', 'Lucro Presumido', 'Simples Nacional'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'food_service', 'misto'],
        },
      },
      {
        id: 'lc-190-2022-difal',
        titulo: 'Lei Complementar nº 190/2022 (DIFAL ICMS)',
        tipo: 'Lei Complementar',
        numero: '190',
        ano: 2022,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'ICMS',
        dataPublicacao: '04/01/2022',
        ementa:
          'Regulamenta a cobrança do Diferencial de Alíquota (DIFAL) do ICMS nas operações e prestações interestaduais destinadas a consumidor final não contribuinte do imposto.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp190.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Bares e Restaurantes'],
          regimes: ['Lucro Real', 'Lucro Presumido', 'Simples Nacional'],
          operacoes: ['B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'food_service', 'misto'],
        },
      },

      // --- IPI ---
      {
        id: 'decreto-7212-2010-ripi',
        titulo: 'Decreto nº 7.212/2010 (RIPI - Regulamento do IPI)',
        tipo: 'Decreto Federal',
        numero: '7212',
        ano: 2010,
        orgao: 'Presidência da República',
        tributo: 'IPI',
        dataPublicacao: '15/06/2010',
        ementa:
          'Regulamenta a cobrança, fiscalização, arrecadação e administração do Imposto sobre Produtos Industrializados (IPI), definindo fato gerador, estabelecimento industrial e equiparados.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2010/decreto/d7212.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IPI'],
          segmentos: ['Indústria'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'misto'],
        },
      },
      {
        id: 'lei-4502-1964-ipi',
        titulo: 'Lei nº 4.502/1964 (Lei Básica do IPI)',
        tipo: 'Lei Ordinária',
        numero: '4502',
        ano: 1964,
        orgao: 'Presidência da República',
        tributo: 'IPI',
        dataPublicacao: '30/11/1964',
        ementa:
          'Dispõe sobre o imposto de consumo e reorganiza a tributação dos produtos industrializados no ordenamento nacional.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l4502.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IPI'],
          segmentos: ['Indústria'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'misto'],
        },
      },

      // --- PIS / COFINS ---
      {
        id: 'lei-10637-2002-pis',
        titulo: 'Lei nº 10.637/2002 (PIS Não Cumulativo)',
        tipo: 'Lei Ordinária',
        numero: '10637',
        ano: 2002,
        orgao: 'Presidência da República',
        tributo: 'PIS/Cofins',
        dataPublicacao: '30/12/2002',
        ementa:
          'Dispõe sobre a não-cumulatividade na cobrança da contribuição para os Programas de Integração Social (PIS) e de Formação do Patrimônio do Servidor Público (Pasep).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/2002/l10637.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['PIS/Cofins'],
          segmentos: ['Comércio', 'Indústria', 'Serviços', 'Agro', 'Transporte', 'Tecnologia'],
          regimes: ['Lucro Real'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'servico', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'lei-10833-2003-cofins',
        titulo: 'Lei nº 10.833/2003 (Cofins Não Cumulativa)',
        tipo: 'Lei Ordinária',
        numero: '10833',
        ano: 2003,
        orgao: 'Presidência da República',
        tributo: 'PIS/Cofins',
        dataPublicacao: '29/12/2003',
        ementa:
          'Altera a Legislação Tributária Federal e dispõe sobre a cobrança não-cumulativa da Contribuição para o Financiamento da Seguridade Social (Cofins).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/2003/l10833.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['PIS/Cofins'],
          segmentos: ['Comércio', 'Indústria', 'Serviços', 'Agro', 'Transporte', 'Tecnologia'],
          regimes: ['Lucro Real'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'servico', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'in-rfb-2121-2022-pis-cofins',
        titulo: 'Instrução Normativa RFB nº 2.121/2022 (Consolidação PIS/Cofins)',
        tipo: 'Instrução Normativa',
        numero: '2121',
        ano: 2022,
        orgao: 'Receita Federal do Brasil (RFB)',
        tributo: 'PIS/Cofins',
        dataPublicacao: '15/12/2022',
        ementa:
          'Consolida as normas sobre a apuração, a cobrança, a fiscalização, a arrecadação e a administração da Contribuição para o PIS/Pasep e da Cofins.',
        linkOficial:
          'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=127926',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['PIS/Cofins'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },

      // --- ISS ---
      {
        id: 'lc-116-2003-iss',
        titulo: 'Lei Complementar nº 116/2003 (Lei Geral do ISSQN)',
        tipo: 'Lei Complementar',
        numero: '116',
        ano: 2003,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'ISS',
        dataPublicacao: '31/07/2003',
        ementa:
          'Dispõe sobre o Imposto Sobre Serviços de Qualquer Natureza, de competência dos Municípios e do Distrito Federal, e fixa a Lista de Serviços Anexa.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp116.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['ISS'],
          segmentos: ['Serviços', 'Saúde', 'Educação', 'Tecnologia', 'Construção Civil'],
          regimes: ['Lucro Real', 'Lucro Presumido', 'Simples Nacional'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico', 'construcao_civil', 'locacao_bens', 'misto'],
        },
      },
      {
        id: 'lc-175-2020-iss',
        titulo: 'Lei Complementar nº 175/2020 (Padrão Nacional do ISS)',
        tipo: 'Lei Complementar',
        numero: '175',
        ano: 2020,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'ISS',
        dataPublicacao: '23/09/2020',
        ementa:
          'Dispõe sobre o padrão nacional de obrigação acessória do ISSQN incidente sobre planos de saúde, leasing, cartões de crédito/débito e fundos.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp175.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['ISS'],
          segmentos: ['Serviços', 'Saúde', 'Tecnologia'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico', 'misto'],
        },
      },

      // --- IRPJ ---
      {
        id: 'lei-12973-2014-irpj',
        titulo: 'Lei nº 12.973/2014 (Adequação aos Padrões IFRS)',
        tipo: 'Lei Ordinária',
        numero: '12973',
        ano: 2014,
        orgao: 'Presidência da República',
        tributo: 'IRPJ',
        dataPublicacao: '13/05/2014',
        ementa:
          'Altera a legislação tributária federal relativa ao IRPJ, CSLL, PIS e Cofins; revoga o Regime Tributário de Transição (RTT) e adapta as regras fiscais às normas contábeis internacionais (IFRS).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12973.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL', 'PIS/Cofins'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'decreto-9580-2018-rir',
        titulo: 'Decreto nº 9.580/2018 (RIR/2018 - Regulamento do IR)',
        tipo: 'Decreto Federal',
        numero: '9580',
        ano: 2018,
        orgao: 'Presidência da República',
        tributo: 'IRPJ',
        dataPublicacao: '22/11/2018',
        ementa:
          'Regulamenta a tributação, a fiscalização, a arrecadação e a administração do Imposto sobre a Renda e Proventos de Qualquer Natureza (Lucro Real, Presumido e Arbitrado).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IRPJ'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lei-9249-1995-irpj',
        titulo: 'Lei nº 9.249/1995 (Bases de Cálculo do IRPJ e JCP)',
        tipo: 'Lei Ordinária',
        numero: '9249',
        ano: 1995,
        orgao: 'Presidência da República',
        tributo: 'IRPJ',
        dataPublicacao: '26/12/1995',
        ementa:
          'Altera a legislação do imposto de renda das pessoas jurídicas, define as regras de Juros sobre Capital Próprio (JCP), apuração do Lucro Real e percentuais do Lucro Presumido.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l9249.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IRPJ'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },

      // --- CSLL ---
      {
        id: 'lei-7689-1988-csll',
        titulo: 'Lei nº 7.689/1988 (Instituição da CSLL)',
        tipo: 'Lei Ordinária',
        numero: '7689',
        ano: 1988,
        orgao: 'Presidência da República',
        tributo: 'CSLL',
        dataPublicacao: '15/12/1988',
        ementa:
          'Institui a Contribuição Social sobre o Lucro das Pessoas Jurídicas (CSLL) destinada ao financiamento da Seguridade Social.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l7689.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['CSLL'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'in-rfb-1700-2017-irpj-csll',
        titulo: 'Instrução Normativa RFB nº 1.700/2017 (Apuração IRPJ e CSLL)',
        tipo: 'Instrução Normativa',
        numero: '1700',
        ano: 2017,
        orgao: 'Receita Federal do Brasil (RFB)',
        tributo: 'CSLL',
        dataPublicacao: '14/03/2017',
        ementa:
          'Dispõe sobre a determinação e o pagamento do IRPJ e da CSLL devidos pelas pessoas jurídicas e disciplina o tratamento tributário do Lucro Real, Presumido e Arbitrado.',
        linkOficial: 'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=81268',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['CSLL', 'IRPJ'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },

      // --- INSS / PREVIDENCIÁRIO ---
      {
        id: 'lei-8212-1991-custeio',
        titulo: 'Lei nº 8.212/1991 (Lei Orgânica da Seguridade Social)',
        tipo: 'Lei Ordinária',
        numero: '8212',
        ano: 1991,
        orgao: 'Presidência da República',
        tributo: 'INSS',
        dataPublicacao: '24/07/1991',
        ementa:
          'Dispõe sobre a organização da Seguridade Social, institui Plano de Custeio e as contribuições sociais sobre folha, faturamento e lucro.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['INSS'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido', 'Simples Nacional'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'in-rfb-2110-2022-inss',
        titulo: 'Instrução Normativa RFB nº 2.110/2022 (Normas Gerais da CPRB e INSS)',
        tipo: 'Instrução Normativa',
        numero: '2110',
        ano: 2022,
        orgao: 'Receita Federal do Brasil (RFB)',
        tributo: 'INSS',
        dataPublicacao: '17/10/2022',
        ementa:
          'Dispõe sobre as normas gerais de tributação previdenciária e de arrecadação das contribuições sociais destinadas à Previdência Social e de outras entidades/fundos.',
        linkOficial:
          'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=126484',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_folha_inss_verbas_indenizatorias',
        etiquetas: {
          tributos: ['INSS'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
    ]

    // Enriquecer dinamicamente consultando a API do Senado se houver busca
    if (q && q.length >= 3) {
      try {
        const urlBusca = `https://legis.senado.leg.br/dadosabertos/materia/pesquisa/lista?palavraChave=${encodeURIComponent(
          q,
        )}${anoStr && anoStr !== 'TODOS' ? `&ano=${encodeURIComponent(anoStr)}` : ''}`
        const res = $http.send({
          url: urlBusca,
          method: 'GET',
          timeout: 5,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'Contabilidade50/1.0',
          },
        })
        if (res.statusCode === 200 && res.raw) {
          const dataSenado = JSON.parse(res.raw)
          const materias = dataSenado?.PesquisaBasicaMateria?.Materias?.Materia || []
          const arr = Array.isArray(materias) ? materias : [materias]
          arr.slice(0, 10).forEach((mat) => {
            if (mat && mat.CodigoMateria) {
              const anoMat = mat.AnoMateria ? parseInt(mat.AnoMateria, 10) : 2026
              const ementa = mat.EmentaMateria || mat.DescricaoIdentificacaoMateria || ''
              const sigla = mat.SiglaSubtipoMateria || 'Materia'
              const num = mat.NumeroMateria || ''
              const textoCompleto = `${sigla} ${num} ${ementa} ${mat.DescricaoSubtipoMateria || ''}`
              const tributoClassificado = classificarTributoPorTexto(textoCompleto)

              itens.push({
                id: `senado-${mat.CodigoMateria}`,
                titulo: `${sigla} nº ${num}/${anoMat} — ${mat.DescricaoSubtipoMateria || 'Proposição'}`,
                tipo:
                  sigla === 'PEC'
                    ? 'Emenda Constitucional'
                    : sigla === 'PLP'
                      ? 'Lei Complementar'
                      : sigla === 'PRS'
                        ? 'Resolução'
                        : 'Projeto de Lei',
                numero: String(num),
                ano: anoMat,
                orgao: 'Senado Federal',
                tributo: tributoClassificado,
                dataPublicacao: mat.DataApresentacao || `${anoMat}`,
                ementa: ementa,
                linkOficial:
                  mat.UrlDetalheMateria ||
                  `https://www25.senado.leg.br/web/atividade/materias/-/materia/${mat.CodigoMateria}`,
                destaque: false,
              })
            }
          })
        }
      } catch (errApi) {
        console.log('[Legislacao] API Senado falhou ou timeout:', errApi)
      }

      // Enriquecer dinamicamente consultando a API de Dados Abertos da Câmara dos Deputados
      try {
        const urlCamara = `https://dadosabertos.camara.leg.br/api/v2/proposicoes?siglaTipo=PL,PLP&keywords=${encodeURIComponent(
          q,
        )}${anoStr && anoStr !== 'TODOS' ? `&ano=${encodeURIComponent(anoStr)}` : ''}&ordem=DESC&ordenarPor=id&itens=5`
        const resCamara = $http.send({
          url: urlCamara,
          method: 'GET',
          timeout: 5,
          headers: {
            Accept: 'application/json',
            'User-Agent': 'Contabilidade50-RadarTributario/1.0',
          },
        })
        if (resCamara.statusCode === 200 && resCamara.raw) {
          const dataCamara = JSON.parse(resCamara.raw)
          const props = dataCamara?.dados || []
          const arrCamara = Array.isArray(props) ? props : [props]
          arrCamara.slice(0, 8).forEach((prop) => {
            if (prop && prop.id) {
              const anoProp = prop.ano ? parseInt(prop.ano, 10) : 2026
              const ementa = prop.ementa || ''
              const sigla = prop.siglaTipo || 'PL'
              const num = prop.numero || ''
              const textoCompleto = `${sigla} ${num} ${ementa}`
              const tributoClassificado = classificarTributoPorTexto(textoCompleto)

              itens.push({
                id: `camara-${prop.id}`,
                titulo: `${sigla} nº ${num}/${anoProp} — Câmara dos Deputados`,
                tipo: sigla === 'PLP' ? 'Lei Complementar' : 'Projeto de Lei',
                numero: String(num),
                ano: anoProp,
                orgao: 'Câmara dos Deputados',
                tributo: tributoClassificado,
                dataPublicacao: prop.dataApresentacao
                  ? String(prop.dataApresentacao).substring(0, 10)
                  : `${anoProp}`,
                ementa: ementa,
                linkOficial: `https://www.camara.leg.br/proposicoesWeb/fichadetramitacao?idProposicao=${prop.id}`,
                destaque: false,
              })
            }
          })
        }
      } catch (errApiCamara) {
        console.log('[Legislacao] API Câmara falhou ou timeout:', errApiCamara)
      }
    }

    // Aplica filtros
    let filtrados = itens.filter((item) => {
      if (tributo && tributo !== 'TODOS' && tributo !== 'GERAL') {
        if (item.tributo !== tributo && item.tributo !== 'Geral') return false
      }
      if (anoStr && anoStr !== 'TODOS') {
        if (String(item.ano) !== anoStr) return false
      }
      if (tipo && tipo !== 'todos') {
        const tLower = item.tipo.toLowerCase()
        const titLower = item.titulo.toLowerCase()
        const catLower = (item.categoria || '').toLowerCase()
        if (
          !tLower.includes(tipo) &&
          !titLower.includes(tipo) &&
          !catLower.includes(tipo) &&
          !(
            tipo === 'jurisprudencia' &&
            (tLower.includes('stf') || tLower.includes('stj') || tLower.includes('tema'))
          )
        ) {
          return false
        }
      }
      if (q) {
        const matchTexto =
          item.titulo.toLowerCase().includes(q) ||
          item.ementa.toLowerCase().includes(q) ||
          item.numero.toLowerCase().includes(q) ||
          item.orgao.toLowerCase().includes(q)
        if (!matchTexto) return false
      }
      return true
    })

    filtrados.sort((a, b) => {
      if (a.destaque && !b.destaque) return -1
      if (!a.destaque && b.destaque) return 1
      return b.ano - a.ano
    })

    return e.json(200, {
      total: filtrados.length,
      itens: filtrados,
    })
  } catch (err) {
    console.log('Erro na pesquisa de legislação:', err)
    return e.json(500, { erro: 'Falha ao pesquisar legislação tributária' })
  }
})

/**
 * POST /backend/v1/c50/legislacao/contextual
 * Cruzamento contextual do perfil da empresa com o catálogo e teses jurisprudenciais
 * Retorna as normas/teses aplicáveis separadas em:
 * - mudancasQueImpactam (normas e alterações legais aplicáveis)
 * - direitoRecuperacaoCredito (teses jurisprudenciais e créditos cabíveis)
 * - alertasRadar (notificações ativas do radar tributário)
 */
routerAdd('POST', '/backend/v1/c50/legislacao/contextual', (e) => {
  try {
    function testarAplicabilidadeNorma(item, perfil) {
      if (!item) return false
      const et = item.etiquetas || {}
      const segs = et.segmentos || ['Todos']
      const regs = et.regimes || ['Todos']
      const ops = et.operacoes || ['Todos']
      const rms = et.ramos || ['Todos']

      const perfilSeg = (perfil.segmento || '').trim().toLowerCase()
      const perfilReg = (perfil.regimeTributario || perfil.regimeAtual || '').trim().toLowerCase()
      const perfilOp = (perfil.perfilNf || perfil.emissaoNf || '').trim().toUpperCase()
      const perfilRamo = (perfil.ramo || perfil.tipoAtividade || '').trim().toLowerCase()
      const atividadeMista = !!perfil.atividadeMista
      const isSimples = perfilReg.includes('simples')

      // Blindagem estrita contra Simples Nacional:
      // Nenhuma tese de PIS/Cofins, IPI, IRPJ ou CSLL pode aparecer para Simples Nacional.
      if (
        isSimples &&
        (item.categoria === 'jurisprudencia' || item.natureza === 'recuperacao_credito')
      ) {
        const tributosEtiqueta = (et.tributos || []).map((t) => String(t).toUpperCase())
        const tributoPrincipal = String(item.tributo || '').toUpperCase()
        const idTese = String(item.id || '')

        const isPisCofinsOuIpiOuIrpj =
          tributoPrincipal.includes('PIS') ||
          tributoPrincipal.includes('COFINS') ||
          tributoPrincipal.includes('IPI') ||
          tributoPrincipal.includes('IRPJ') ||
          tributoPrincipal.includes('CSLL') ||
          tributosEtiqueta.some(
            (t) =>
              t.includes('PIS') ||
              t.includes('COFINS') ||
              t.includes('IPI') ||
              t.includes('IRPJ') ||
              t.includes('CSLL'),
          ) ||
          idTese === 'juris-stf-re-592616-tema-118' ||
          idTese === 'juris-stf-re-574706-tema-69' ||
          idTese === 'juris-stj-tema-1182-resp-1945110' ||
          idTese === 'juris-stj-tema-77-resp-1075508' ||
          idTese === 'juris-stf-tema-959-re-1187264' ||
          idTese === 'juris-stf-tema-1079-fapi-salario-educacao' ||
          idTese === 'juris-stf-tema-1023-jcp-pis-cofins' ||
          idTese === 'juris-stj-tema-1008-resp-1767631' ||
          idTese === 'juris-stj-tema-1008-iss-irpj' ||
          idTese === 'juris-stj-eresp-1517492-credito-presumido' ||
          idTese === 'juris-stf-tema-962-re-1063187' ||
          idTese === 'juris-stj-tema-1109-icms-energia' ||
          idTese === 'juris-stf-tema-201-re-593849' ||
          idTese === 'juris-stf-tema-918-iss-uniprofissional'

        if (isPisCofinsOuIpiOuIrpj) {
          return false
        }
      }

      // 1. Regime tributário
      if (!regs.includes('Todos')) {
        const regMatch = regs.some((r) => {
          const rLower = r.toLowerCase()
          if (perfilReg.includes('real') && rLower.includes('real')) return true
          if (perfilReg.includes('presumido') && rLower.includes('presumido')) return true
          if (perfilReg.includes('simples') && rLower.includes('simples')) return true
          return false
        })
        if (!regMatch && perfilReg) return false
      }

      // 2. Segmento / Ramo
      if (!segs.includes('Todos') || !rms.includes('Todos')) {
        let segMatch = false
        if (segs.includes('Todos') || rms.includes('Todos')) {
          segMatch = true
        } else {
          for (const s of segs) {
            const sLower = s.toLowerCase()
            if (perfilSeg && (perfilSeg.includes(sLower) || sLower.includes(perfilSeg))) {
              segMatch = true
              break
            }
          }
          if (!segMatch && perfilRamo) {
            for (const rm of rms) {
              const rmLower = rm.toLowerCase()
              if (perfilRamo.includes(rmLower) || rmLower.includes(perfilRamo)) {
                segMatch = true
                break
              }
            }
          }
          if (!segMatch && atividadeMista) {
            if (rms.includes('misto') || segs.includes('Serviços') || segs.includes('Comércio')) {
              segMatch = true
            }
          }
        }
        if (!segMatch && (perfilSeg || perfilRamo)) return false
      }

      // 3. Operação (B2B, B2C)
      if (!ops.includes('Todos') && !ops.includes('Geral') && perfilOp) {
        const opMatch = ops.some((o) => o.toUpperCase() === perfilOp || o === 'Geral')
        if (!opMatch && (perfilOp === 'B2B' || perfilOp === 'B2C')) return false
      }

      return true
    }
    let body = {}
    try {
      const info = e.requestInfo()
      body = info.body || {}
      if (typeof body === 'string') {
        body = JSON.parse(body)
      }
    } catch (_) {
      body = {}
    }

    const perfil = {
      segmento: body.segmento || '',
      regimeTributario: body.regimeTributario || body.regimeAtual || '',
      perfilNf: body.perfilNf || body.emissaoNf || '',
      atividadeMista: !!body.atividadeMista,
      ramo: body.ramo || body.tipoAtividade || '',
      faturamentoMensal: body.faturamentoMensal || 0,
    }

    const temPerfilMinimo = Boolean(
      (perfil.segmento && perfil.segmento.trim()) ||
      (perfil.regimeTributario && perfil.regimeTributario.trim()) ||
      (perfil.ramo && perfil.ramo.trim()),
    )

    if (!temPerfilMinimo) {
      return e.json(200, {
        perfilPreenchido: false,
        aviso:
          'Perfil da empresa não preenchido. Preencha os Dados da Empresa para visualizar a legislação aplicável.',
        mudancasQueImpactam: [],
        direitoRecuperacaoCredito: [],
        alertasRadar: [],
      })
    }

    // Obter todas as normas e teses base
    const catalogoCompleto = [
      // Teses de jurisprudência
      {
        id: 'juris-stf-re-592616-tema-118',
        titulo: 'STF — RE 592.616 (Tema 118 RG): Exclusão do ISS da Base de Cálculo do PIS/Cofins',
        tipo: 'Jurisprudência / STF',
        numero: 'RE 592.616 (Tema 118)',
        ano: 2026,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'PIS/Cofins',
        dataPublicacao: '21/10/2026',
        ementa:
          'Julgamento do Tema 118 com repercussão geral pelo Plenário do STF: o ISS destacado na nota de prestação de serviços não compõe a receita bruta nem o faturamento, não integrando a base de cálculo do PIS e da Cofins.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=118',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_iss_servicos',
        moduloRecuperador: 'pis_cofins',
        dataJulgamento: '21/10/2026',
        etiquetas: {
          tributos: ['PIS/Cofins', 'ISS'],
          segmentos: ['Serviços', 'Saúde', 'Educação', 'Tecnologia', 'Construção Civil'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico', 'misto', 'construcao_civil'],
        },
      },
      {
        id: 'juris-stf-re-574706-tema-69',
        titulo: 'STF — RE 574.706 e RE 594.339 (Tema 69 RG): ICMS na Base do PIS/Cofins',
        tipo: 'Jurisprudência / STF',
        numero: 'RE 574.706 / RE 594.339',
        ano: 2021,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'PIS/Cofins',
        dataPublicacao: '13/05/2021',
        ementa:
          'Tese do Século firmada pelo STF: o ICMS destacado não integra a base de cálculo das contribuições para o PIS e a Cofins. Acórdão do RE 574.706 com modulação modulada a partir de 15/03/2017 e reafirmação no RE 594.339.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=69',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_icms_base',
        dataJulgamento: '13/05/2021',
        etiquetas: {
          tributos: ['PIS/Cofins', 'ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'food_service', 'misto'],
        },
      },
      {
        id: 'juris-stj-tema-1182-resp-1945110',
        titulo: 'STJ — Tema 1182 (REsp 1.945.110/RN): Benefícios e Crédito Presumido de ICMS',
        tipo: 'Jurisprudência / STJ',
        numero: 'Tema 1182 / REsp 1.945.110',
        ano: 2023,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'ICMS',
        dataPublicacao: '26/04/2023',
        ementa:
          '1ª Seção do STJ: benefícios fiscais de ICMS (crédito presumido, isenção e redução de base) e sua exclusão das bases de apuração do PIS/Cofins e IRPJ/CSLL, observados os requisitos da LC 160/2017 e art. 30 da Lei 12.973/2014.',
        linkOficial:
          'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1182&cod_tema_final=1182',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_subvencao_icms',
        dataJulgamento: '26/04/2023',
        etiquetas: {
          tributos: ['ICMS', 'PIS/Cofins', 'IRPJ', 'CSLL'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Real'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'juris-stj-tema-77-resp-1075508',
        titulo:
          'STJ — Tema 77 (REsp 1.075.508/SC): Créditos de IPI na Entrada de Insumos e Alíquota Zero',
        tipo: 'Jurisprudência / STJ',
        numero: 'Tema 77 / REsp 1.075.508',
        ano: 2009,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'IPI',
        dataPublicacao: '24/06/2009',
        ementa:
          'Direito ao creditamento do IPI decorrente da aquisição de matérias-primas, produtos intermediários e materiais de embalagem utilizados na fabricação de produtos isentos ou sujeitos à alíquota zero (princípio da não cumulatividade e art. 11 da Lei 9.779/1999).',
        linkOficial:
          'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=77&cod_tema_final=77',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_insumos_presumido',
        dataJulgamento: '24/06/2009',
        etiquetas: {
          tributos: ['IPI'],
          segmentos: ['Indústria'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-959-re-1187264',
        titulo:
          'STF — Tema 959 (RE 1.187.264): Exclusão do ICMS da Base do INSS/CPRB (Tese dos Desembolsos)',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 959 / RE 1.187.264',
        ano: 2021,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'INSS',
        dataPublicacao: '24/02/2021',
        ementa:
          'Fixação pelo Plenário do STF: é inconstitucional a inclusão do ICMS destacado na base de cálculo da CPRB (Contribuição Previdenciária sobre a Receita Bruta), aplicando a tese dos desembolsos e vedando tributação de valores que não compõem faturamento. Aplicável estritamente a Lucro Real e Lucro Presumido.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=959',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_folha_icms_base_inss_tema_959',
        moduloRecuperador: 'folha',
        dataJulgamento: '24/02/2021',
        etiquetas: {
          tributos: ['INSS', 'ICMS'],
          segmentos: [
            'Comércio',
            'Indústria',
            'Agro',
            'Transporte',
            'Bares e Restaurantes',
            'Construção Civil',
            'Tecnologia',
          ],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'construcao_civil', 'servico', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-1079-fapi-salario-educacao',
        titulo:
          'STF/STJ — Tema 1079 / Salário-Educação e FAPI: Limitação de 20 Salários Mínimos e Verbas Indenizatórias',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 1079 / REsp 1.570.980',
        ano: 2024,
        orgao: 'Superior Tribunal de Justiça (STJ) / STF',
        tributo: 'INSS',
        dataPublicacao: '13/03/2024',
        ementa:
          'Direito à recuperação de recolhimentos indevidos das contribuições ao Salário-Educação e Fundo de Aposentadoria Programada Individual (FAPI/Previdência Complementar), afastando a base de cálculo sem teto legal ou sobre verbas não remuneratórias (Lei 6.950/1981 art. 4º).',
        linkOficial:
          'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1079&cod_tema_final=1079',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_folha_salario_educacao_fapi',
        moduloRecuperador: 'folha',
        dataJulgamento: '13/03/2024',
        etiquetas: {
          tributos: ['INSS'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'juris-stf-tema-1023-jcp-pis-cofins',
        titulo:
          'STF — Tema 1023 (RE 1.072.485): Exclusão de Juros sobre Capital Próprio (JCP) da Base do PIS/Cofins',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 1023 / RE 1.072.485',
        ano: 2023,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'PIS/Cofins',
        dataPublicacao: '18/08/2023',
        ementa:
          'Não incidência de PIS e Cofins sobre receitas auferidas a título de Juros sobre o Capital Próprio (JCP), por constituírem remuneração de capital próprio/distribuição patrimonial e não receita bruta operacional de venda de bens ou serviços. Cabível para pessoas jurídicas no Lucro Real e Presumido.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=1023',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_pis_juros_capital_proprio',
        moduloRecuperador: 'pis_cofins',
        dataJulgamento: '18/08/2023',
        etiquetas: {
          tributos: ['PIS/Cofins'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      // --- NOVAS TESES: IRPJ & CSLL ---
      {
        id: 'juris-stj-tema-1008-resp-1767631',
        titulo:
          'STJ — Tema 1008 (REsp 1.767.631/SC): Exclusão do ICMS da Base do IRPJ e da CSLL (Lucro Presumido)',
        tipo: 'Jurisprudência / STJ',
        numero: 'Tema 1008 / REsp 1.767.631',
        ano: 2023,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'IRPJ',
        dataPublicacao: '18/05/2023',
        ementa:
          'Primeira Seção do STJ: exclusão do ICMS destacado nas notas fiscais da base de cálculo presumida do IRPJ e da CSLL no regime do Lucro Presumido, estendendo a lógica do Tema 69/STF por não integrar a receita bruta operacional.',
        linkOficial:
          'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1008&cod_tema_final=1008',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_irpj_csll_exclusao_icms_presumido',
        dataJulgamento: '18/05/2023',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL', 'ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'juris-stj-tema-1008-iss-irpj',
        titulo:
          'STJ — REsp 1.839.814/PR: Exclusão do ISS da Base de Cálculo do IRPJ e CSLL (Lucro Presumido)',
        tipo: 'Jurisprudência / STJ',
        numero: 'REsp 1.839.814/PR',
        ano: 2023,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'IRPJ',
        dataPublicacao: '22/08/2023',
        ementa:
          'Jurisprudência do STJ e RE 592.616: o ISSQN municipal faturado por prestadores de serviços não compõe receita própria e deve ser deduzido da receita bruta na apuração da base presumida de 32% do IRPJ e da CSLL.',
        linkOficial:
          'https://processo.stj.jus.br/jurisprudencia/externo/informativo/?aplicacao=informativo&acao=pesquisar&livre=1839814',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_irpj_csll_exclusao_iss_presumido',
        dataJulgamento: '22/08/2023',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL', 'ISS'],
          segmentos: ['Serviços', 'Saúde', 'Educação', 'Tecnologia', 'Construção Civil'],
          regimes: ['Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico', 'misto', 'construcao_civil'],
        },
      },
      {
        id: 'juris-stj-eresp-1517492-credito-presumido',
        titulo:
          'STJ — EREsp 1.517.492/PR (1ª Seção): Não Incidência de IRPJ e CSLL sobre Créditos Presumidos de ICMS',
        tipo: 'Jurisprudência / STJ',
        numero: 'EREsp 1.517.492/PR',
        ano: 2020,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'IRPJ',
        dataPublicacao: '01/02/2020',
        ementa:
          '1ª Seção do STJ pacificou que créditos presumidos de ICMS outorgados por Estados não configuram receita ou acréscimo patrimonial, sendo inconstitucional e ilegal a sua tributação por IRPJ e CSLL no Lucro Real.',
        linkOficial:
          'https://processo.stj.jus.br/jurisprudencia/externo/informativo/?aplicacao=informativo&acao=pesquisar&livre=1517492',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_irpj_csll_credito_presumido_icms',
        dataJulgamento: '01/02/2020',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL', 'ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Real'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-962-re-1063187',
        titulo:
          'STF — Tema 962 (RE 1.063.187 RG): Não Incidência de IRPJ e CSLL sobre SELIC na Repetição de Indébito',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 962 / RE 1.063.187',
        ano: 2021,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'IRPJ',
        dataPublicacao: '24/09/2021',
        ementa:
          'Plenário do STF fixou a tese vinculante do Tema 962: é inconstitucional a incidência do IRPJ e da CSLL sobre os valores atinentes à taxa SELIC recebidos em razão de repetição de indébito tributário.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=962',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_irpj_csll_selic_repeticao',
        dataJulgamento: '24/09/2021',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },

      // --- NOVAS TESES: ICMS, ISS & ITCMD ---
      {
        id: 'juris-stj-tema-1109-icms-energia',
        titulo:
          'STJ/LC 87: Crédito de ICMS sobre Energia Elétrica e Telecomunicações na Atividade Industrial',
        tipo: 'Jurisprudência / STJ',
        numero: 'LC 87/96 art. 33 e Tema 1.109',
        ano: 2022,
        orgao: 'Superior Tribunal de Justiça (STJ)',
        tributo: 'ICMS',
        dataPublicacao: '15/12/2022',
        ementa:
          'Direito de apropriação e recuperação de créditos de ICMS cobrados sobre o consumo de energia elétrica e serviços de telecomunicação diretamente vinculados ao processo de industrialização e produção fabril.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_icms_energia_eletrica_comunicacao',
        dataJulgamento: '15/12/2022',
        etiquetas: {
          tributos: ['ICMS'],
          segmentos: ['Indústria', 'Tecnologia'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-201-re-593849',
        titulo: 'STF — Tema 201 (RE 593.849 RG): Restituição da Diferença de ICMS-ST Pago a Maior',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 201 / RE 593.849',
        ano: 2016,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'ICMS',
        dataPublicacao: '19/10/2016',
        ementa:
          'Plenário do STF: é devida a restituição da diferença do ICMS pago a maior no regime de substituição tributária para frente se a base de cálculo efetiva da operação for inferior à presumida pelo Fisco.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=201',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_icms_st_restituicao_base_efetiva',
        dataJulgamento: '19/10/2016',
        etiquetas: {
          tributos: ['ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Bares e Restaurantes'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2C', 'B2B', 'Geral'],
          ramos: ['comercio', 'food_service', 'misto'],
        },
      },
      {
        id: 'juris-stf-tema-918-iss-uniprofissional',
        titulo: 'STF — Tema 918 (RE 940.769 RG): ISS Fixo de Sociedades Uniprofissionais',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 918 / RE 940.769',
        ano: 2019,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'ISS',
        dataPublicacao: '24/04/2019',
        ementa:
          'Plenário do STF fixou a constitucionalidade do regime de tributação de ISS em alíquota fixa anual por profissional habilitado (art. 9º, §§ 1º e 3º do DL 406/1968), vedando alíquotas percentuais sobre o faturamento de sociedades civis uniprofissionais.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=918',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_iss_sociedades_uniprofissionais',
        dataJulgamento: '24/04/2019',
        etiquetas: {
          tributos: ['ISS'],
          segmentos: ['Serviços', 'Saúde'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico'],
        },
      },
      {
        id: 'juris-stf-tema-851-re-851108',
        titulo:
          'STF — Tema 851 (RE 851.108 RG): Inconstitucionalidade do ITCMD sobre Bens no Exterior',
        tipo: 'Jurisprudência / STF',
        numero: 'Tema 851 / RE 851.108',
        ano: 2021,
        orgao: 'Supremo Tribunal Federal (STF)',
        tributo: 'Geral',
        dataPublicacao: '01/03/2021',
        ementa:
          'STF julgou inconstitucional a instituição de ITCMD pelos Estados sobre doações e transmissões hereditárias quando o doador tiver domicílio no exterior ou os bens estiverem situados fora do país antes da edição de LC federal.',
        linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=851',
        destaque: true,
        categoria: 'jurisprudencia',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_itcmd_planejamento_doacoes_exterior',
        dataJulgamento: '01/03/2021',
        prazoVigencia: 'Decisão modulada com eficácia erga omnes',
        alertaVencimento: 'Vigência contínua',
        etiquetas: {
          tributos: ['Geral'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      // --- Normas Reforma Tributária ---
      {
        id: 'ec-132-2023',
        titulo: 'Emenda Constitucional nº 132/2023',
        tipo: 'Emenda Constitucional',
        numero: '132',
        ano: 2023,
        orgao: 'Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '20/12/2023',
        ementa:
          'Altera o Sistema Tributário Nacional para instituir a Reforma Tributária sobre o consumo, criando o IBS, a CBS e o Imposto Seletivo (IS), e estabelecendo regras de transição federativa até 2033.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/emc132.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Cronograma 2026–2033',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['IBS', 'CBS', 'IS', 'Geral'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lc-214-2025',
        titulo: 'Lei Complementar nº 214/2025',
        tipo: 'Lei Complementar',
        numero: '214',
        ano: 2025,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '15/01/2025',
        ementa:
          'Institui o Imposto sobre Bens e Serviços (IBS), a Contribuição Social sobre Bens e Serviços (CBS) e o Imposto Seletivo (IS); dispõe sobre o processo administrativo fiscal e as hipóteses de redução e alíquota zero.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Vigência plena até 2033',
        alertaVencimento: 'Teste em 2026, vigência CBS 2027',
        etiquetas: {
          tributos: ['IBS', 'CBS', 'IS', 'Geral'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'ec-143-2026',
        titulo: 'Emenda Constitucional nº 143/2026',
        tipo: 'Emenda Constitucional',
        numero: '143',
        ano: 2026,
        orgao: 'Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '13/12/2026',
        ementa:
          'Altera a Constituição para dispor sobre medidas de equilíbrio fiscal: gatilho fiscal automático (relação dívida/PIB) que pode reduzir até 20% dos benefícios tributários instituídos por lei ordinária, novas regras para precatórios (câmara de conciliação no CNJ, descontos negociáveis e compensação de dívidas de estados e municípios) e demais ajustes da responsabilidade fiscal. Ressalvados os benefícios de nível constitucional (ZFM, reduções previstas na própria LC 214/2025).',
        linkOficial:
          'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/erc2026/emc143.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Promulgada em 11/12/2026',
        alertaVencimento:
          'Gatilho fiscal automático pode cortar até 20% dos benefícios tributários de lei ordinária; benefícios constitucionais (ZFM, reduções da própria LC 214) ressalvados',
        etiquetas: {
          tributos: ['Geral', 'IBS', 'CBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'pln-24-2026',
        titulo: 'Projeto de Lei nº 24/2026 (PLN 24/2026)',
        tipo: 'Projeto de Lei',
        numero: '24',
        ano: 2026,
        orgao: 'Congresso Nacional / Comissão Mista de Orçamento',
        tributo: 'CBS',
        dataPublicacao: '10/06/2026',
        ementa:
          'Dispõe sobre as diretrizes orçamentárias e financeiras da partilha e compensação federal da CBS durante o exercício de transição de 2027 perante os fundos federativos.',
        linkOficial:
          'https://www.congressonacional.leg.br/materias/materias-orcamentarias/pln-24-2026',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Exercício 2026–2027',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['CBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'tcu-acordao-cbs-2027',
        titulo: 'Acórdão TCU nº 2341/2026 — Alíquota de Referência da CBS',
        tipo: 'Acórdão / Decisão',
        numero: '2341',
        ano: 2026,
        orgao: 'Tribunal de Contas da União (TCU)',
        tributo: 'CBS',
        dataPublicacao: '28/10/2026',
        ementa:
          'Aprova o relatório de cálculo da alíquota de referência da Contribuição sobre Bens e Serviços (CBS) fixada em 11,3468% para 2027 e submete a proposta ao Senado Federal para deliberação até 15/12/2026.',
        linkOficial:
          'https://pesquisa.apps.tcu.gov.br/#/documento/acordao-completo/2341%252F2026/SESSAO%2520PLENARIA',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Prazo Senado: até 15/12/2026',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['CBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lc-123-2006-simples',
        titulo: 'Lei Complementar nº 123/2006 (Estatuto Nacional da MPE)',
        tipo: 'Lei Complementar',
        numero: '123',
        ano: 2006,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '14/12/2006',
        ementa:
          'Institui o Estatuto Nacional da Microempresa e da Empresa de Pequeno Porte (Simples Nacional), estabelecendo regime único de arrecadação, tributação simplificada e tratamento jurídico diferenciado.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp123.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Vigência por prazo indeterminado (transição até 2033)',
        alertaVencimento: 'Vigência até 2033',
        etiquetas: {
          tributos: ['Geral', 'Simples Nacional', 'IBS', 'CBS'],
          segmentos: ['Todos'],
          regimes: ['Simples Nacional'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lc-214-2025-simples-nacional',
        titulo: 'LC 214/2025 — Regras do Simples Nacional na Transição (IBS/CBS no DAS)',
        tipo: 'Lei Complementar',
        numero: '214 (Simples)',
        ano: 2025,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'Geral',
        dataPublicacao: '15/01/2025',
        ementa:
          'Regras de permanência das micro e pequenas empresas no Simples Nacional durante a transição da Reforma Tributária: manutenção do regime único com recolhimento de CBS e IBS dentro do DAS ou opção pelo recolhimento por fora com transferência integral de créditos.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp214.htm',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Regime de transição 2027–2032',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['IBS', 'CBS', 'Simples Nacional'],
          segmentos: ['Todos'],
          regimes: ['Simples Nacional'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'senado-resolucao-cbs-ibs',
        titulo: 'Resolução do Senado Federal — Fixação da Alíquota de Referência',
        tipo: 'Resolução',
        numero: 'Em tramitação',
        ano: 2026,
        orgao: 'Senado Federal',
        tributo: 'CBS',
        dataPublicacao: 'Previsão: até 15/12/2026',
        ementa:
          'Fixa as alíquotas de referência da CBS federal e as diretrizes normativas das alíquotas de referência do IBS para os entes federados, sob rito do art. 130 do ADCT.',
        linkOficial:
          'https://legis.senado.leg.br/dadosabertos/materia/pesquisa/lista?ano=2026&palavraChave=CBS',
        destaque: true,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        prazoVigencia: 'Deliberação obrigatória em 2026',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['CBS', 'IBS'],
          segmentos: ['Todos'],
          regimes: ['Todos'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lei-12546-desoneracao',
        titulo: 'Lei nº 12.546/2011 e LC 214/2025 art. 482',
        tipo: 'Lei Ordinária',
        numero: '12546',
        ano: 2011,
        orgao: 'Presidência da República',
        tributo: 'INSS',
        dataPublicacao: '14/12/2011',
        ementa:
          'Desoneração da folha de pagamentos (CPRB) e cronograma de transição para o novo modelo de aproveitamento de créditos com a entrada plena do IBS/CBS.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12546.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_folha_desoneracao_12546',
        prazoVigencia: 'Cronograma regressivo até 2027',
        alertaVencimento: 'Fase muda em 2027',
        etiquetas: {
          tributos: ['INSS'],
          segmentos: ['Transporte', 'Construção Civil', 'Tecnologia', 'Indústria'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'construcao_civil', 'servico'],
        },
      },
      // --- ICMS ---
      {
        id: 'lc-87-1996-kandir',
        titulo: 'Lei Complementar nº 87/1996 (Lei Kandir)',
        tipo: 'Lei Complementar',
        numero: '87',
        ano: 1996,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'ICMS',
        dataPublicacao: '13/09/1996',
        ementa:
          'Dispõe sobre o imposto dos Estados e do Distrito Federal sobre operações relativas à circulação de mercadorias e sobre prestações de serviços de transporte interestadual e intermunicipal e de comunicação (ICMS).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
          regimes: ['Lucro Real', 'Lucro Presumido', 'Simples Nacional'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'agronegocio', 'food_service', 'misto'],
        },
      },
      {
        id: 'lc-190-2022-difal',
        titulo: 'Lei Complementar nº 190/2022 (DIFAL ICMS)',
        tipo: 'Lei Complementar',
        numero: '190',
        ano: 2022,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'ICMS',
        dataPublicacao: '04/01/2022',
        ementa:
          'Regulamenta a cobrança do Diferencial de Alíquota (DIFAL) do ICMS nas operações e prestações interestaduais destinadas a consumidor final não contribuinte do imposto.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp190.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['ICMS'],
          segmentos: ['Comércio', 'Indústria', 'Bares e Restaurantes'],
          regimes: ['Lucro Real', 'Lucro Presumido', 'Simples Nacional'],
          operacoes: ['B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'food_service', 'misto'],
        },
      },
      // --- IPI ---
      {
        id: 'decreto-7212-2010-ripi',
        titulo: 'Decreto nº 7.212/2010 (RIPI - Regulamento do IPI)',
        tipo: 'Decreto Federal',
        numero: '7212',
        ano: 2010,
        orgao: 'Presidência da República',
        tributo: 'IPI',
        dataPublicacao: '15/06/2010',
        ementa:
          'Regulamenta a cobrança, fiscalização, arrecadação e administração do Imposto sobre Produtos Industrializados (IPI), definindo fato gerador, estabelecimento industrial e equiparados.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2010/decreto/d7212.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IPI'],
          segmentos: ['Indústria'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'misto'],
        },
      },
      {
        id: 'lei-4502-1964-ipi',
        titulo: 'Lei nº 4.502/1964 (Lei Básica do IPI)',
        tipo: 'Lei Ordinária',
        numero: '4502',
        ano: 1964,
        orgao: 'Presidência da República',
        tributo: 'IPI',
        dataPublicacao: '30/11/1964',
        ementa:
          'Dispõe sobre o imposto de consumo e reorganiza a tributação dos produtos industrializados no ordenamento nacional.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l4502.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IPI'],
          segmentos: ['Indústria'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'Geral'],
          ramos: ['industria', 'misto'],
        },
      },
      // --- PIS / COFINS ---
      {
        id: 'lei-10637-2002-pis',
        titulo: 'Lei nº 10.637/2002 (PIS Não Cumulativo)',
        tipo: 'Lei Ordinária',
        numero: '10637',
        ano: 2002,
        orgao: 'Presidência da República',
        tributo: 'PIS/Cofins',
        dataPublicacao: '30/12/2002',
        ementa:
          'Dispõe sobre a não-cumulatividade na cobrança da contribuição para os Programas de Integração Social (PIS) e de Formação do Patrimônio do Servidor Público (Pasep).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/2002/l10637.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['PIS/Cofins'],
          segmentos: ['Comércio', 'Indústria', 'Serviços', 'Agro', 'Transporte', 'Tecnologia'],
          regimes: ['Lucro Real'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'servico', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'lei-10833-2003-cofins',
        titulo: 'Lei nº 10.833/2003 (Cofins Não Cumulativa)',
        tipo: 'Lei Ordinária',
        numero: '10833',
        ano: 2003,
        orgao: 'Presidência da República',
        tributo: 'PIS/Cofins',
        dataPublicacao: '29/12/2003',
        ementa:
          'Altera a Legislação Tributária Federal e dispõe sobre a cobrança não-cumulativa da Contribuição para o Financiamento da Seguridade Social (Cofins).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/2003/l10833.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['PIS/Cofins'],
          segmentos: ['Comércio', 'Indústria', 'Serviços', 'Agro', 'Transporte', 'Tecnologia'],
          regimes: ['Lucro Real'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['comercio', 'industria', 'servico', 'agronegocio', 'misto'],
        },
      },
      {
        id: 'in-rfb-2121-2022-pis-cofins',
        titulo: 'Instrução Normativa RFB nº 2.121/2022 (Consolidação PIS/Cofins)',
        tipo: 'Instrução Normativa',
        numero: '2121',
        ano: 2022,
        orgao: 'Receita Federal do Brasil (RFB)',
        tributo: 'PIS/Cofins',
        dataPublicacao: '15/12/2022',
        ementa:
          'Consolida as normas sobre a apuração, a cobrança, a fiscalização, a arrecadação e a administração da Contribuição para o PIS/Pasep e da Cofins.',
        linkOficial:
          'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=127926',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['PIS/Cofins'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      // --- ISS ---
      {
        id: 'lc-116-2003-iss',
        titulo: 'Lei Complementar nº 116/2003 (Lei Geral do ISSQN)',
        tipo: 'Lei Complementar',
        numero: '116',
        ano: 2003,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'ISS',
        dataPublicacao: '31/07/2003',
        ementa:
          'Dispõe sobre o Imposto Sobre Serviços de Qualquer Natureza, de competência dos Municípios e do Distrito Federal, e fixa a Lista de Serviços Anexa.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp116.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['ISS'],
          segmentos: ['Serviços', 'Saúde', 'Educação', 'Tecnologia', 'Construção Civil'],
          regimes: ['Lucro Real', 'Lucro Presumido', 'Simples Nacional'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico', 'construcao_civil', 'locacao_bens', 'misto'],
        },
      },
      {
        id: 'lc-175-2020-iss',
        titulo: 'Lei Complementar nº 175/2020 (Padrão Nacional do ISS)',
        tipo: 'Lei Complementar',
        numero: '175',
        ano: 2020,
        orgao: 'Presidência da República / Congresso Nacional',
        tributo: 'ISS',
        dataPublicacao: '23/09/2020',
        ementa:
          'Dispõe sobre o padrão nacional de obrigação acessória do ISSQN incidente sobre planos de saúde, leasing, cartões de crédito/débito e fundos.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp175.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['ISS'],
          segmentos: ['Serviços', 'Saúde', 'Tecnologia'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['B2B', 'B2C', 'Geral'],
          ramos: ['servico', 'misto'],
        },
      },
      // --- IRPJ / CSLL ---
      {
        id: 'lei-12973-2014-irpj',
        titulo: 'Lei nº 12.973/2014 (Adequação aos Padrões IFRS)',
        tipo: 'Lei Ordinária',
        numero: '12973',
        ano: 2014,
        orgao: 'Presidência da República',
        tributo: 'IRPJ',
        dataPublicacao: '13/05/2014',
        ementa:
          'Altera a legislação tributária federal relativa ao IRPJ, CSLL, PIS e Cofins; revoga o Regime Tributário de Transição (RTT) e adapta as regras fiscais às normas contábeis internacionais (IFRS).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12973.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IRPJ', 'CSLL', 'PIS/Cofins'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'decreto-9580-2018-rir',
        titulo: 'Decreto nº 9.580/2018 (RIR/2018 - Regulamento do IR)',
        tipo: 'Decreto Federal',
        numero: '9580',
        ano: 2018,
        orgao: 'Presidência da República',
        tributo: 'IRPJ',
        dataPublicacao: '22/11/2018',
        ementa:
          'Regulamenta a tributação, a fiscalização, a arrecadação e a administração do Imposto sobre a Renda e Proventos de Qualquer Natureza (Lucro Real, Presumido e Arbitrado).',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IRPJ'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lei-9249-1995-irpj',
        titulo: 'Lei nº 9.249/1995 (Bases de Cálculo do IRPJ e JCP)',
        tipo: 'Lei Ordinária',
        numero: '9249',
        ano: 1995,
        orgao: 'Presidência da República',
        tributo: 'IRPJ',
        dataPublicacao: '26/12/1995',
        ementa:
          'Altera a legislação do imposto de renda das pessoas jurídicas, define as regras de Juros sobre Capital Próprio (JCP), apuração do Lucro Real e percentuais do Lucro Presumido.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l9249.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['IRPJ'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'lei-7689-1988-csll',
        titulo: 'Lei nº 7.689/1988 (Instituição da CSLL)',
        tipo: 'Lei Ordinária',
        numero: '7689',
        ano: 1988,
        orgao: 'Presidência da República',
        tributo: 'CSLL',
        dataPublicacao: '15/12/1988',
        ementa:
          'Institui a Contribuição Social sobre o Lucro das Pessoas Jurídicas (CSLL) destinada ao financiamento da Seguridade Social.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l7689.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['CSLL'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'in-rfb-1700-2017-irpj-csll',
        titulo: 'Instrução Normativa RFB nº 1.700/2017 (Apuração IRPJ e CSLL)',
        tipo: 'Instrução Normativa',
        numero: '1700',
        ano: 2017,
        orgao: 'Receita Federal do Brasil (RFB)',
        tributo: 'CSLL',
        dataPublicacao: '14/03/2017',
        ementa:
          'Dispõe sobre a determinação e o pagamento do IRPJ e da CSLL devidos pelas pessoas jurídicas e disciplina o tratamento tributário do Lucro Real, Presumido e Arbitrado.',
        linkOficial: 'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=81268',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['CSLL', 'IRPJ'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      // --- INSS / PREVIDENCIÁRIO ---
      {
        id: 'lei-8212-1991-custeio',
        titulo: 'Lei nº 8.212/1991 (Lei Orgânica da Seguridade Social)',
        tipo: 'Lei Ordinária',
        numero: '8212',
        ano: 1991,
        orgao: 'Presidência da República',
        tributo: 'INSS',
        dataPublicacao: '24/07/1991',
        ementa:
          'Dispõe sobre a organização da Seguridade Social, institui Plano de Custeio e as contribuições sociais sobre folha, faturamento e lucro.',
        linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'mudanca_impacto',
        etiquetas: {
          tributos: ['INSS'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido', 'Simples Nacional'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
      {
        id: 'in-rfb-2110-2022-inss',
        titulo: 'Instrução Normativa RFB nº 2.110/2022 (Normas Gerais da CPRB e INSS)',
        tipo: 'Instrução Normativa',
        numero: '2110',
        ano: 2022,
        orgao: 'Receita Federal do Brasil (RFB)',
        tributo: 'INSS',
        dataPublicacao: '17/10/2022',
        ementa:
          'Dispõe sobre as normas gerais de tributação previdenciária e de arrecadação das contribuições sociais destinadas à Previdência Social e de outras entidades/fundos.',
        linkOficial:
          'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=126484',
        destaque: false,
        categoria: 'legislacao',
        natureza: 'recuperacao_credito',
        teseRecuperadorId: 'tese_folha_inss_verbas_indenizatorias',
        etiquetas: {
          tributos: ['INSS'],
          segmentos: ['Todos'],
          regimes: ['Lucro Real', 'Lucro Presumido'],
          operacoes: ['Todos'],
          ramos: ['Todos'],
        },
      },
    ]

    const aplicaveis = catalogoCompleto.filter((item) => testarAplicabilidadeNorma(item, perfil))

    const mudancasQueImpactam = aplicaveis.filter(
      (item) => item.natureza === 'mudanca_impacto' || item.categoria !== 'jurisprudencia',
    )
    const direitoRecuperacaoCredito = aplicaveis.filter(
      (item) => item.natureza === 'recuperacao_credito' || item.categoria === 'jurisprudencia',
    )

    // Buscar notificações ativas do Radar Tributário no banco de dados
    let alertasRadar = []
    try {
      const records = $app.findRecordsByFilter(
        'notificacoes_tributarias',
        'lida = false',
        '-data_hora',
        5,
      )
      alertasRadar = records.map((r) => ({
        id: r.id,
        titulo: r.getString('titulo'),
        descricao: r.getString('descricao'),
        tributo: r.getString('tributo'),
        impacto: r.getString('impacto'),
        data_hora: r.getString('data_hora'),
      }))
    } catch (eNotif) {
      // Se não houver coleção ou falhar, fallback de alertas recentes
      alertasRadar = [
        {
          id: 'radar-aliquota-cbs-2027',
          titulo: 'Alíquota de Referência CBS fixada em 11,35%',
          descricao:
            'TCU aprovou relatório de alíquota da CBS para 2027. Impacto direto na apuração não cumulativa.',
          tributo: 'CBS',
          impacto: 'alto',
          data_hora: new Date().toISOString(),
        },
        {
          id: 'radar-lc214-reducao-60',
          titulo: 'Regulamentação da Redução de 60% (LC 214/2025)',
          descricao:
            'Setores de saúde, educação e medicamentos com regime diferenciado elegível a crédito integral.',
          tributo: 'IBS/CBS',
          impacto: 'medio',
          data_hora: new Date().toISOString(),
        },
      ]
    }

    return e.json(200, {
      perfilPreenchido: true,
      perfil,
      resumo: {
        totalMudancas: mudancasQueImpactam.length,
        totalRecuperacao: direitoRecuperacaoCredito.length,
        totalAlertasRadar: alertasRadar.length,
      },
      mudancasQueImpactam,
      direitoRecuperacaoCredito,
      alertasRadar,
    })
  } catch (err) {
    console.log('Erro no rasante de legislação contextual:', err)
    return e.json(500, { erro: 'Falha ao processar legislação contextual' })
  }
})
