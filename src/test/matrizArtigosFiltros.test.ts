/**
 * Consulta Artigo a Artigo (/reforma-tributaria/artigos) — normalização dos
 * campos json da coleção matriz_artigos.
 *
 * Relato corrigido aqui: ao filtrar por selo (Simples, PJ, MEI, real,
 * presumido, setor) a página sempre mostrava "Nenhum artigo encontrado".
 *
 * Causa raiz: os campos json (selos, vigencia_anos) podem chegar da API como
 * STRING JSON em vez de objeto/array parseado — o filtro da página faz
 * selos.perfil.includes(chip), que é undefined quando selos é string, e nada
 * casa (mesmo padrão já tratado em indicadoresAdmin.ts para json desta
 * instância). Com nenhum filtro a lista "aparece" só porque
 * String(vigencia).includes(ano) faz substring match.
 *
 * Os cenários usam os formatos que a API realmente devolve (objeto parseado,
 * string JSON, objeto vazio) — os valores dos selos são os gravados pelo seed
 * das migrações 0094/0095 (chaves fixas perfil/regimes/setores).
 */
import { describe, it, expect, vi } from 'vitest'
import {
  casaTermoBusca,
  listarMatrizArtigos,
  normalizarParaBusca,
  normalizarSelos,
  normalizarVigenciaAnos,
} from '@/services/matrizArtigos'

vi.mock('@/lib/pocketbase/client', () => {
  // Formato que dispara o bug: json serializado como string (registro real
  // lc214-art3-fato-gerador, seed 0094) + um registro já parseado.
  const artigos = [
    {
      id: 'y7u91ulur8273gb',
      chave: 'lc214-art3-fato-gerador',
      lei: 'LC 214/2025',
      numero_artigo: 'Arts. 3º a 8',
      livro: 'LC 214/2025',
      bloco: 'Incidência',
      tema: 'Fato gerador do IBS e da CBS',
      titulo: 'Quando o imposto é devido',
      explicacao_simples: 'O IBS/CBS nasce quando a empresa entrega um bem…',
      vigencia_anos: '[2026,2027,2028,2029,2030,2031,2032,2033]',
      selos:
        '{"perfil":["pj","simples","mei"],"regimes":["lucro_real","lucro_presumido"],"setores":["comercio","industria","servicos","agro"]}',
      na_pratica: '…',
      exemplo_numerico: '…',
      pontos_atencao: '…',
      norma_relacionada: '',
      created: '2026-12-11 17:29:45.365Z',
      updated: '2026-12-11 17:29:45.365Z',
    },
    {
      id: 'p1o9ya2ktn2mwu6',
      chave: 'cgsn196-credito-simples-2027',
      lei: 'CGSN 196',
      numero_artigo: 'Crédito do adquirente 2027',
      livro: 'CGSN 196',
      bloco: 'Simples Nacional',
      tema: 'Percentual creditável nas compras de Simples em 2027',
      titulo: 'Quanto dá crédito em 2027',
      explicacao_simples: 'A CGSN 196 fixou os percentuais de crédito…',
      vigencia_anos: [2027, 2028, 2029, 2030, 2031, 2032, 2033],
      selos: {
        perfil: ['pj'],
        regimes: ['lucro_real', 'lucro_presumido', 'simples'],
        setores: ['comercio', 'industria', 'servicos', 'agro'],
      },
      na_pratica: '…',
      exemplo_numerico: '…',
      pontos_atencao: '…',
      norma_relacionada: '',
      created: '2026-12-11 17:29:45.374Z',
      updated: '2026-12-11 17:29:45.374Z',
    },
  ]
  const pb = {
    // Sessão ativa: a coleção exige @request.auth.id != '' (a guarda do serviço
    // recusa a chamada sem token — caso real do bug da tela vazia).
    authStore: { token: 'token-fake-sessao', record: { id: 'user-teste' } },
    collection: (nome: string) => {
      if (nome !== 'matriz_artigos') throw new Error(`coleção inesperada: ${nome}`)
      return {
        getList: vi.fn(async (pagina: number) => ({
          page: pagina,
          totalPages: 1,
          items: artigos,
        })),
      }
    },
  }
  return { default: pb }
})

describe('normalizarSelos — aceita objeto, string JSON e lista plana', () => {
  it('objeto já parseado passa igual', () => {
    const selos = normalizarSelos({ perfil: ['pj'], regimes: ['simples'], setores: ['agro'] })
    expect(selos.perfil).toEqual(['pj'])
    expect(selos.regimes).toEqual(['simples'])
    expect(selos.setores).toEqual(['agro'])
  })

  it('string JSON é parseada (o caso do bug)', () => {
    const selos = normalizarSelos(
      '{"perfil":["pj","simples","mei"],"regimes":["lucro_real","lucro_presumido"],"setores":["comercio","industria","servicos","agro"]}',
    )
    expect(selos.perfil).toContain('simples')
    expect(selos.perfil).toContain('pj')
    expect(selos.regimes).toContain('lucro_real')
    expect(selos.setores).toContain('servicos')
  })

  it('lista plana classifica simples em perfil E regimes (chave dupla)', () => {
    const selos = normalizarSelos(['simples', 'comercio'])
    expect(selos.perfil).toContain('simples')
    expect(selos.regimes).toContain('simples')
    expect(selos.setores).toContain('comercio')
  })

  it('objeto vazio/null devolve grupos vazios (sem crash)', () => {
    expect(normalizarSelos({})).toEqual({ perfil: [], regimes: [], setores: [] })
    expect(normalizarSelos(null)).toEqual({ perfil: [], regimes: [], setores: [] })
  })
})

describe('normalizarVigenciaAnos — devolve number[] ordenado', () => {
  it('string JSON de anos é parseada', () => {
    expect(normalizarVigenciaAnos('[2026,2027,2033]')).toEqual([2026, 2027, 2033])
  })

  it('array de strings numéricas vira números (o falso match do slider)', () => {
    expect(normalizarVigenciaAnos(['2026', '2027'])).toEqual([2026, 2027])
  })

  it('anos fora da faixa 2026-2033 são descartados', () => {
    expect(normalizarVigenciaAnos([1999, 2026, 9999])).toEqual([2026])
  })

  it('vazio devolve lista vazia (sem crash)', () => {
    expect(normalizarVigenciaAnos(null)).toEqual([])
    expect(normalizarVigenciaAnos('')).toEqual([])
  })
})

describe('normalizarParaBusca — remove pontuação/símbolos (relato "art 10")', () => {
  it('ponto e vírgula viram espaço: "Art. 10, §§ 5º a 7º" → "art 10 5o a 7o"', () => {
    expect(normalizarParaBusca('Art. 10, §§ 5º a 7º')).toBe('art 10 5o a 7o')
  })

  it("termo com pontuação e conteúdo com pontuação produzem a MESMA chave ('art. 10' ≡ 'art 10')", () => {
    expect(normalizarParaBusca('art. 10')).toBe(normalizarParaBusca('art 10'))
    expect(normalizarParaBusca('§§ 5º')).toBe(normalizarParaBusca('5o'))
  })

  it('ordinal "º"/"ª" vira vogal ("5º" casa com "5o" digitado sem símbolo)', () => {
    expect(normalizarParaBusca('5º')).toBe('5o')
    expect(normalizarParaBusca('5a')).toBe('5a')
    expect(normalizarParaBusca('3º a 8')).toBe('3o a 8')
  })

  it('mantém acento/caixa: "Exportação" segue virando "exportacao"', () => {
    expect(normalizarParaBusca('Exportação')).toBe('exportacao')
  })

  it('espaços múltiplos colapsam em um (sem falsos "termos" vazios)', () => {
    expect(normalizarParaBusca('art   10')).toBe('art 10')
  })
})

describe('casaTermoBusca — conjunção multi-palavra (relato "art 10 antecipacao")', () => {
  // Ficha real do relato: gravada com ponto e símbolos no numero_artigo.
  const fichaArt10 = [
    'Art. 10, §§ 5º a 7º',
    'Antecipação interestadual do crédito',
    'Antecipação interestadual — recolhimento e crédito',
    'O adquirente aproveita crédito na aquisição interestadual…',
    'Créditos',
  ].join(' ')

  it('"art 10" (sem ponto) encontra a ficha gravada como "Art. 10, §§ 5º a 7º"', () => {
    expect(casaTermoBusca(fichaArt10, 'art 10')).toBe(true)
  })

  it('"art. 10" e "Art. 10" (com ponto) também encontram', () => {
    expect(casaTermoBusca(fichaArt10, 'art. 10')).toBe(true)
    expect(casaTermoBusca(fichaArt10, 'Art. 10')).toBe(true)
  })

  it('"art 10 antecipacao" (conjunção, ordem livre) encontra a MESMA ficha', () => {
    expect(casaTermoBusca(fichaArt10, 'art 10 antecipacao')).toBe(true)
    expect(casaTermoBusca(fichaArt10, 'antecipacao 10 art')).toBe(true)
  })

  it('conjunção exige TODAS as partes: "art 10 exportacao" não casa', () => {
    expect(casaTermoBusca(fichaArt10, 'art 10 exportacao')).toBe(false)
  })

  it('termo só com pontuação/espaço ("§§") não casa com nada (tratado como vazio)', () => {
    expect(casaTermoBusca(fichaArt10, '§§')).toBe(false)
    expect(casaTermoBusca(fichaArt10, '   ...  ')).toBe(false)
  })

  it('casos antigos seguem verdes: "exportacao", "exportação", "EXPORTACAO"', () => {
    const conteudo = 'Exportação e Não Incidência — Securitização e drawback'
    for (const termo of ['exportacao', 'exportação', 'EXPORTACAO']) {
      expect(casaTermoBusca(conteudo, termo)).toBe(true)
    }
  })
})

describe('normalizarParaBusca — busca sem acento e case-insensitive', () => {
  it('remove diacríticos e põe em minúsculas ("exportação" → "exportacao")', () => {
    expect(normalizarParaBusca('Exportação e Não Incidência')).toBe('exportacao e nao incidencia')
  })

  it('termos com e sem acento e em caixas distintas produzem a MESMA chave de busca', () => {
    const chaves = ['exportacao', 'exportação', 'EXPORTACAO', 'Securitizacao'].map((t) =>
      normalizarParaBusca(t.trim()),
    )
    expect(chaves[0]).toBe(chaves[1])
    expect(chaves[0]).toBe(chaves[2])
    expect(chaves[3]).toBe('securitizacao')
  })

  it('casa conteúdo com acento contra termo sem acento (o caso do relato)', () => {
    const conteudo = normalizarParaBusca('Exportação e Não Incidência — Securitização e drawback')
    for (const termo of ['exportacao', 'exportação', 'EXPORTACAO', 'securitizacao']) {
      expect(conteudo.includes(normalizarParaBusca(termo))).toBe(true)
    }
  })
})

describe('listarMatrizArtigos — filtros da página casam com o que o serviço devolve', () => {
  it('guarda de sessão: chamada de listagem é feita apenas com token no authStore', async () => {
    const pb = (await import('@/lib/pocketbase/client')).default
    // Sessão persistida (recarga de página autenticada): token presente ANTES
    // da chamada — exatamente o cenário da correção (guarda + reação ao user).
    expect(pb.authStore.token).toBeTruthy()
    expect(pb.authStore.record?.id).toBeTruthy()
    const lista = await listarMatrizArtigos()
    expect(lista.length).toBeGreaterThan(0)
  })

  it('com selo simples, o artigo em string JSON é encontrado (o bug do relato)', async () => {
    const lista = await listarMatrizArtigos()
    const comSeloSimples = lista.filter((a) => (a.selos.perfil ?? []).includes('simples'))
    expect(comSeloSimples.length).toBeGreaterThan(0)
    expect(comSeloSimples[0].chave).toBe('lc214-art3-fato-gerador')
  })

  it('filtro de ano 2027 casa numericamente (não por substring)', async () => {
    const lista = await listarMatrizArtigos()
    const ano = 2027
    const vigentes = lista.filter((a) => (a.vigencia_anos ?? []).includes(ano))
    expect(vigentes).toHaveLength(2) // ambos os registros cobrem 2027
  })

  it('filtro de ano 2026 exclui o artigo que só vale de 2027 em diante', async () => {
    const lista = await listarMatrizArtigos()
    const vigentes = lista.filter((a) => (a.vigencia_anos ?? []).includes(2026))
    expect(vigentes).toHaveLength(1)
    expect(vigentes[0].chave).toBe('lc214-art3-fato-gerador')
  })

  it('todos os artigos do banco passam inteiros (nenhum descartado na normalização)', async () => {
    const lista = await listarMatrizArtigos()
    expect(lista).toHaveLength(2)
  })
})
