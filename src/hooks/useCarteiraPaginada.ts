import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Cliente } from '@/types/cliente'
import {
  buscarLoteCarteira,
  estadoPaginasInicial,
  TAMANHO_PAGINA_CARTEIRA,
  limparCnpj,
  type EstadoPaginasFontes,
} from '@/services/carteiraPaginada'

/**
 * Chaves de deduplicação de um cliente — MESMA regra de listarClientes():
 * id, CNPJ limpo (quando existir), id da empresa vinculada e id do registro
 * CRM. Registros sem CNPJ nunca compartilham chave (o `''` não entra no set).
 */
export function chavesDedupeCliente(c: Cliente): string[] {
  const chaves: string[] = [`id:${c.id}`]
  const cnpj = limparCnpj(c.cnpj_cpf)
  if (cnpj) chaves.push(`cnpj:${cnpj}`)
  if (c.empresa_id) chaves.push(`id:${c.empresa_id}`)
  if (c.crm_cliente_id) chaves.push(`id:${c.crm_cliente_id}`)
  return chaves
}

/**
 * Deduplica um lote pelo MESMO conjunto de chaves — usada na carga inicial e
 * no merge incremental, para que a mesma empresa presente em DUAS coleções
 * (`clientes` e `clientes_empresas`, mesmo CNPJ) renda UM único card na
 * /carteira. A paginação por fonte (EstadoPaginasFontes) não muda: a dedupe é
 * só na camada de renderização/merge, como o hook já fazia entre lotes.
 */
export function deduplicarClientes(lote: Cliente[]): Cliente[] {
  const vistas = new Set<string>()
  const unicos: Cliente[] = []
  for (const c of lote) {
    const chaves = chavesDedupeCliente(c)
    if (chaves.some((k) => vistas.has(k))) continue
    chaves.forEach((k) => vistas.add(k))
    unicos.push(c)
  }
  unicos.sort((a, b) => (a.nome || '').localeCompare(b.nome || ''))
  return unicos
}

/**
 * Hook da paginação server-side da /carteira (Fase 2).
 *
 * Mantém a lista ACUMULADA das páginas já carregadas (o agrupamento por
 * técnico opera sobre o que já veio do servidor), busca o próximo lote ao
 * pedir "Carregar mais" e re-carrega do início quando o termo de busca muda —
 * porque o servidor filtra por página, um termo novo precisa reiniciar.
 *
 * Cada fonte (clientes / crm_clientes / clientes_empresas) tem seu próprio
 * contador de página: como as coleções têm tamanhos diferentes, paginar as
 * três por um índice único deixaria buracos.
 *
 * Regras preservadas: as fontes e a deduplicação seguem listarClientes()
 * (mesmas chaves: CNPJ limpo ou id), e a busca por CNPJ ignora pontuação
 * (limparCnpj dos dois lados).
 */
export function useCarteiraPaginada(termoBusca: string) {
  const [clientes, setClientes] = useState<Cliente[]>([])
  const [carregando, setCarregando] = useState(true)
  const [carregandoMais, setCarregandoMais] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [esgotado, setEsgotado] = useState(false)

  const termoChave = useMemo(() => termoBusca.trim().toLowerCase(), [termoBusca])
  const termoRef = useRef(termoChave)
  const carregandoRef = useRef(false)
  const estadoRef = useRef<EstadoPaginasFontes>(estadoPaginasInicial())

  const carregar = useCallback(async (termo: string, eProxima: boolean) => {
    if (carregandoRef.current) return
    carregandoRef.current = true
    setErro(null)
    if (eProxima) setCarregandoMais(true)
    try {
      const lote = await buscarLoteCarteira(estadoRef.current, TAMANHO_PAGINA_CARTEIRA, termo)
      if (termoRef.current !== termo.trim().toLowerCase()) return
      estadoRef.current = lote.estado
      setClientes((atual) => {
        // Carga inicial: substitui pelo lote DEDUPLICADO (a mesma empresa pode
        // vir das coleções `clientes` E `clientes_empresas` no MESMO lote —
        // merge sem dedupe rendia dois cards por empresa, bug v0.0.480).
        const base = eProxima ? atual : []
        return deduplicarClientes([...base, ...lote.clientes])
      })
      setEsgotado(lote.esgotado)
    } catch (e) {
      console.error('Erro ao carregar lote da carteira:', e)
      setErro('Não foi possível carregar a carteira. Tente novamente.')
    } finally {
      carregandoRef.current = false
      setCarregando(false)
      setCarregandoMais(false)
    }
  }, [])

  // Primeira carga e re-carga quando o termo debounced muda
  useEffect(() => {
    termoRef.current = termoChave
    estadoRef.current = estadoPaginasInicial()
    setCarregando(true)
    setEsgotado(false)
    void carregar(termoBusca, false)
  }, [termoChave]) // eslint-disable-line react-hooks/exhaustive-deps

  const carregarMais = useCallback(async () => {
    if (carregandoRef.current || esgotado || carregando) return
    await carregar(termoBusca, true)
  }, [carregar, carregando, esgotado, termoBusca])

  /** Recarrega do zero (ex.: após criar/editar cliente). */
  const recarregar = useCallback(() => {
    estadoRef.current = estadoPaginasInicial()
    setEsgotado(false)
    return carregar(termoBusca, false)
  }, [carregar, termoBusca])

  return {
    clientes,
    carregando,
    carregandoMais,
    erro,
    esgotado,
    carregarMais,
    recarregar,
    /** termo efetivamente aplicado na carga atual */
    termoAplicado: termoChave,
  }
}
