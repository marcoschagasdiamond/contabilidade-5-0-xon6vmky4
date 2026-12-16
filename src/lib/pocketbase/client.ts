import PocketBase from 'pocketbase'

const pb = new PocketBase(import.meta.env.VITE_POCKETBASE_URL)
pb.autoCancellation(false)

/**
 * Sanitizador de filtros (bugs v0.0.552–555): componentes chamadores ainda
 * montam filtros PocketBase com campos que NÃO existem na coleção, o que
 * devolve 400 e lista vazia para o usuário. A correção é centralizada aqui,
 * no beforeSend, reescrevendo o campo errado pelo campo REAL antes de cada
 * requisição — assim todo chamador (presente ou futuro) fica coberto:
 *  - `diagnosticos`: `nome_empresa` / `cliente_nome` → `empresa`
 *  - `crm_clientes`: `nome` → `empresa_id.nome_empresa` (a fonte do nome é a
 *    empresa vinculada, mesma regra da carteira em carteiraPaginada.ts)
 *  - `clientes`: `cnpj` → `cnpj_cpf` (a coleção grava o documento em
 *    cnpj_cpf, só dígitos — padrão v0.0.552, ver também cnpjLookup.ts)
 */
const REESCRITAS: Record<string, Array<[RegExp, string]>> = {
  diagnosticos: [
    [/nome_empresa\s*~/g, 'empresa ~'],
    [/cliente_nome\s*~/g, 'empresa ~'],
  ],
  crm_clientes: [[/\bnome\s*~/g, 'empresa_id.nome_empresa ~']],
  clientes: [
    [/\bcnpj\s*~/g, 'cnpj_cpf ~'],
    [/\bcnpj\s*=/g, 'cnpj_cpf ='],
  ],
}

function colecaoDaUrl(url: string): string | null {
  const m = url.match(/\/api\/collections\/([a-z0-9_]+)\/records/)
  return m ? m[1] : null
}

function sanitizarFiltro(filtro: string, colecao: string): string {
  let saida = filtro
  for (const [padrao, substituicao] of REESCRITAS[colecao] ?? []) {
    saida = saida.replace(padrao, substituicao)
  }
  return saida
}

pb.beforeSend = function (url, options) {
  const colecao = colecaoDaUrl(url)
  if (colecao && REESCRITAS[colecao]) {
    const filtro =
      options.query?.filter ?? new URLSearchParams(url.split('?')[1] || '').get('filter')
    if (filtro) {
      const corrigido = sanitizarFiltro(String(filtro), colecao)
      if (corrigido !== filtro) {
        if (options.query) {
          options.query.filter = corrigido
        } else {
          const [base, qs = ''] = url.split('?')
          const params = new URLSearchParams(qs)
          params.set('filter', corrigido)
          url = `${base}?${params.toString()}`
        }
      }
    }
  }
  return { url, options }
}

export default pb
