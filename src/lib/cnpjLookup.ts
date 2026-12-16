/**
 * Resolução de CNPJ a partir do id de um cliente/empresa do dossiê.
 *
 * (bug v0.0.481) As abas do dossiê em /clientes/:id consultam os históricos
 * por cliente_id, mas muitos registros foram gravados com o id da EMPRESA
 * (clientes_empresas) ou com cliente_id vazio + CNPJ preenchido. O fluxo
 * (padrão v0.0.480, já usado pela aba Evidências) é: resolver o registro
 * canônico da coleção `clientes` pelo id recebido e, se ele não carregar o
 * vínculo, resolver a empresa via getClienteEmpresaPorClienteAtivo — a busca
 * por CNPJ cobre os registros antigos sem cliente_id.
 */

import pb from '@/lib/pocketbase/client'
import { getClienteEmpresaPorClienteAtivo } from '@/services/clientesEmpresas'

/** Formata dígitos de CNPJ como 00.000.000/0000-00. */
export function formatarCnpj(digitos: string): string {
  const d = digitos.replace(/\D/g, '').slice(0, 14).padStart(14, '0')
  return `${d.slice(0, 2)}.${d.slice(2, 5)}.${d.slice(5, 8)}/${d.slice(8, 12)}-${d.slice(12, 14)}`
}

/**
 * Devolve o CNPJ (só dígitos) associado a um id que pode ser de cliente
 * (coleção `clientes`) ou de empresa (clientes_empresas). Nunca lança.
 */
export async function resolverCnpjDoCliente(id: string): Promise<string> {
  if (!id) return ''

  // 1) id direto na coleção clientes → cnpj_cpf (gravado como só dígitos)
  try {
    const cli = await pb.collection('clientes').getOne(id)
    const cnpj = String((cli as any)?.cnpj_cpf || '').replace(/\D/g, '')
    if (cnpj) return cnpj
  } catch {
    /* não é id de cliente — segue */
  }

  // 2) id direto na coleção clientes_empresas → cnpj (gravado formatado)
  try {
    const emp = await pb.collection('clientes_empresas').getOne(id)
    const cnpj = String((emp as any)?.cnpj || '').replace(/\D/g, '')
    if (cnpj) return cnpj
  } catch {
    /* não é id de empresa — segue */
  }

  // 3) id de cliente sem CNPJ → resolve a empresa vinculada (empresa_id →
  //    CNPJ → nome) e usa o CNPJ dela
  try {
    const cli = await pb.collection('clientes').getOne(id)
    const empresa = await getClienteEmpresaPorClienteAtivo(cli as any)
    const cnpj = String(empresa?.cnpj || '').replace(/\D/g, '')
    if (cnpj) return cnpj
  } catch {
    /* sem correspondente — devolve vazio */
  }

  return ''
}

/** CNPJ nos dois formatos possíveis (só dígitos e formatado). */
export function variantesCnpj(cnpj: string): string[] {
  const digitos = (cnpj || '').replace(/\D/g, '')
  if (!digitos) return []
  const formatado = formatarCnpj(digitos)
  return digitos === formatado ? [digitos] : [digitos, formatado]
}

/**
 * Campo de CNPJ de cada coleção conhecida. A coleção `clientes` grava o
 * documento em `cnpj_cpf` (só dígitos) — filtrar por `cnpj` nela devolve 400
 * (bug v0.0.552). Coleções novas passam o campo explicitamente.
 */
function campoCnpjDaColecao(colecao: string): string {
  if (colecao === 'clientes') return 'cnpj_cpf'
  return 'cnpj'
}

/**
 * Busca registros de uma coleção por CNPJ, cobrindo os dois formatos de
 * gravação (só dígitos e 00.000.000/0000-00). Nunca lança — devolve [].
 */
export async function buscarRegistrosPorCnpj<T = any>(
  colecao: string,
  cnpj: string,
  sort = '-created',
  campo?: string,
): Promise<T[]> {
  const variantes = variantesCnpj(cnpj)
  if (variantes.length === 0) return []
  const campoCnpj = campo || campoCnpjDaColecao(colecao)
  const filtro = variantes.map((v) => `${campoCnpj} = "${v}"`).join(' || ')
  try {
    return await pb.collection(colecao).getFullList<T>({ filter: filtro, sort })
  } catch (err) {
    console.warn(`[cnpjLookup] Erro ao buscar ${colecao} por CNPJ:`, err)
    return []
  }
}

/** Clientes (coleção `clientes`) por CNPJ/CPF — cobre as duas formatações. */
export function buscarClientesPorCnpj(cnpj: string) {
  return buscarRegistrosPorCnpj('clientes', cnpj, '-created', 'cnpj_cpf')
}

/** Simulações da Calculadora IBS/CBS de um CNPJ (cliente_id vazio incluído). */
export function buscarSimulacoesCalculadoraPorCnpj(cnpj: string) {
  return buscarRegistrosPorCnpj('simulacoes_calculadora', cnpj)
}

/** Simulações do Recuperador de Créditos de um CNPJ (cliente_id vazio incluído). */
export function buscarSimulacoesRecuperadorPorCnpj(cnpj: string) {
  return buscarRegistrosPorCnpj('simulacoes_recuperador', cnpj)
}
