import { useMemo } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { ItemLegislacao } from '@/services/radarTributario'

export interface EstadoFiltroAvancado {
  busca: string
  fonte: string
  tipo: string
  jurisdicao: string
  tema: string
  dataDe: string
  dataAte: string
}

export const ESTADO_FILTRO_LIMPO: EstadoFiltroAvancado = {
  busca: '',
  fonte: 'TODAS',
  tipo: 'TODOS',
  jurisdicao: 'TODAS',
  tema: 'TODOS',
  dataDe: '',
  dataAte: '',
}

/** Normaliza texto para a busca textual (sem acento, minúsculo). */
export function normalizarTextoBusca(v: string): string {
  return (v || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/** Parseia datas em pt-BR (dd/mm/aaaa), ISO (aaaa-mm-dd) ou apenas o ano. */
export function parsearDataNorma(valor: string): Date | null {
  const bruto = (valor || '').trim()
  if (!bruto) return null
  let m = bruto.match(/(\d{2})\/(\d{2})\/(\d{4})/)
  if (m) {
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]))
    return Number.isNaN(d.getTime()) ? null : d
  }
  m = bruto.match(/(\d{4})-(\d{2})-(\d{2})/)
  if (m) {
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
    return Number.isNaN(d.getTime()) ? null : d
  }
  m = bruto.match(/\d{4}/)
  if (m) {
    const d = new Date(Number(m[0]), 0, 1)
    return Number.isNaN(d.getTime()) ? null : d
  }
  return null
}

/** Deriva a jurisdição a partir do órgão/fonte quando o acervo não traz o campo pronto. */
export function derivarJurisdicao(orgao: string, tipo: string): string {
  const t = `${orgao || ''} ${tipo || ''}`.toLowerCase()
  if (t.includes('municipal') || t.includes('prefeitura') || t.includes('prefeito')) {
    return 'Municipal'
  }
  if (t.includes('estadual') || t.includes('estado')) {
    return 'Estadual/DF'
  }
  return 'Federal'
}

export interface OpcoesFiltro {
  fontes: string[]
  tipos: string[]
  jurisdicoes: string[]
  temas: string[]
}

export function extrairOpcoesFiltro(itens: ItemLegislacao[]): OpcoesFiltro {
  const fontes = new Set<string>()
  const tipos = new Set<string>()
  const jurisdicoes = new Set<string>()
  const temas = new Set<string>()
  itens.forEach((it) => {
    if (it.orgao && it.orgao.trim()) fontes.add(it.orgao.trim())
    if (it.tipo && it.tipo.trim()) tipos.add(it.tipo.trim())
    jurisdicoes.add(derivarJurisdicao(it.orgao || '', it.tipo || ''))
    const tributos = it.etiquetas?.tributos?.length
      ? it.etiquetas.tributos
      : [it.tributo || 'Geral']
    tributos.forEach((t) => {
      const v = (t || '').trim()
      if (v) temas.add(v)
    })
  })
  const ordenar = (a: string, b: string) => a.localeCompare(b, 'pt-BR')
  return {
    fontes: Array.from(fontes).sort(ordenar),
    tipos: Array.from(tipos).sort(ordenar),
    jurisdicoes: Array.from(jurisdicoes).sort(ordenar),
    temas: Array.from(temas).sort(ordenar),
  }
}

/** Aplica os filtros avançados combináveis (E lógico) sobre o acervo carregado. */
export function aplicarFiltroAvancado(
  itens: ItemLegislacao[],
  filtro: EstadoFiltroAvancado,
): ItemLegislacao[] {
  const qBusca = normalizarTextoBusca(filtro.busca).trim()
  const de = filtro.dataDe ? new Date(`${filtro.dataDe}T00:00:00`) : null
  const ate = filtro.dataAte ? new Date(`${filtro.dataAte}T23:59:59`) : null

  return itens.filter((it) => {
    const fonteAlvo = normalizarTextoBusca(filtro.fonte)
    if (fonteAlvo && fonteAlvo !== 'todas') {
      const orgaoNorm = normalizarTextoBusca(it.orgao || '')
      if (!orgaoNorm.includes(fonteAlvo) && !fonteAlvo.includes(orgaoNorm)) {
        return false
      }
    }
    if (filtro.tipo && filtro.tipo !== 'TODOS') {
      const tipoNorm = normalizarTextoBusca(it.tipo || '')
      const escolhido = normalizarTextoBusca(filtro.tipo)
      if (!tipoNorm.includes(escolhido) && !escolhido.includes(tipoNorm)) return false
    }
    if (filtro.jurisdicao && filtro.jurisdicao !== 'TODAS') {
      const jur = derivarJurisdicao(it.orgao || '', it.tipo || '')
      if (jur !== filtro.jurisdicao) return false
    }
    if (filtro.tema && filtro.tema !== 'TODOS') {
      const tributos = it.etiquetas?.tributos?.length
        ? it.etiquetas.tributos
        : [it.tributo || 'Geral']
      const temaAlvo = normalizarTextoBusca(filtro.tema)
      const casou = tributos.some((t) => normalizarTextoBusca(t || '') === temaAlvo)
      if (!casou) return false
    }
    if (de || ate) {
      const dPub = parsearDataNorma(it.dataPublicacao || '')
      const dJul = parsearDataNorma(it.dataJulgamento || '')
      const d = dJul || dPub
      if (!d) return false
      if (de && d < de) return false
      if (ate && d > ate) return false
    }
    if (qBusca) {
      const haystack = normalizarTextoBusca(
        `${it.titulo || ''} ${it.ementa || ''} ${it.numero || ''}`,
      )
      if (!haystack.includes(qBusca)) return false
    }
    return true
  })
}

interface Props {
  itens: ItemLegislacao[]
  filtro: EstadoFiltroAvancado
  onChange: (novo: EstadoFiltroAvancado) => void
  onLimpar: () => void
}

/**
 * Filtro avançado da Legislação: fonte, tipo, jurisdição, período (de/até),
 * tema (etiquetas.tributos) e busca textual na ementa — combináveis (E lógico),
 * com contagem de resultados e botão "Limpar filtros".
 */
export default function FiltroAvancadoLegislacao({ itens, filtro, onChange, onLimpar }: Props) {
  const opcoes = useMemo(() => extrairOpcoesFiltro(itens), [itens])
  const temFiltroAtivo =
    filtro.busca.trim() !== '' ||
    filtro.fonte !== 'TODAS' ||
    filtro.tipo !== 'TODOS' ||
    filtro.jurisdicao !== 'TODAS' ||
    filtro.tema !== 'TODOS' ||
    filtro.dataDe !== '' ||
    filtro.dataAte !== ''

  const set = (chave: keyof EstadoFiltroAvancado) => (valor: string) =>
    onChange({ ...filtro, [chave]: valor })

  const assinaturaFiltro = `${filtro.fonte}|${filtro.tipo}|${filtro.jurisdicao}|${filtro.tema}|${filtro.dataDe}|${filtro.dataAte}|${normalizarTextoBusca(filtro.busca).trim()}`
  const contagem = useMemo(
    () => aplicarFiltroAvancado(itens, filtro).length,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [itens, assinaturaFiltro],
  )

  return (
    <div className="rounded-2xl border-2 border-slate-200 bg-white p-5 shadow-md space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-heading font-extrabold text-base text-[#07132B]">
            Filtro Avançado do Acervo
          </h3>
          <p className="text-xs text-slate-500">
            Combine fonte, tipo, jurisdição, período e tema — todos aplicados juntos (E lógico).
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-mono font-bold bg-[#07132B] text-[#D4AF37] px-3 py-1.5 rounded-lg">
            {contagem} de {itens.length} norma(s)
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onLimpar}
            disabled={!temFiltroAtivo}
            className="text-xs font-bold h-8"
          >
            Limpar filtros
          </Button>
        </div>
      </div>

      {/* Busca textual na ementa/título — combinável com os demais */}
      <div>
        <label
          htmlFor="filtro-avancado-busca"
          className="text-xs font-semibold text-slate-600 block mb-1"
        >
          Buscar na ementa/título
        </label>
        <Input
          id="filtro-avancado-busca"
          type="text"
          placeholder="Ex.: crédito presumido, split payment, LC 214..."
          value={filtro.busca}
          onChange={(e) => set('busca')(e.target.value)}
          className="h-10 text-xs"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label
            htmlFor="filtro-avancado-fonte"
            className="text-xs font-semibold text-slate-600 block mb-1"
          >
            Fonte / Órgão
          </label>
          <Select value={filtro.fonte} onValueChange={set('fonte')}>
            <SelectTrigger id="filtro-avancado-fonte" className="h-10 text-xs bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="TODAS">Todas as fontes</SelectItem>
              {opcoes.fontes.map((f) => (
                <SelectItem key={f} value={f}>
                  {f}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label
            htmlFor="filtro-avancado-tipo"
            className="text-xs font-semibold text-slate-600 block mb-1"
          >
            Tipo de Ato
          </label>
          <Select value={filtro.tipo} onValueChange={set('tipo')}>
            <SelectTrigger id="filtro-avancado-tipo" className="h-10 text-xs bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="TODOS">Todos os tipos</SelectItem>
              {opcoes.tipos.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label
            htmlFor="filtro-avancado-jurisdicao"
            className="text-xs font-semibold text-slate-600 block mb-1"
          >
            Jurisdição
          </label>
          <Select value={filtro.jurisdicao} onValueChange={set('jurisdicao')}>
            <SelectTrigger id="filtro-avancado-jurisdicao" className="h-10 text-xs bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="TODAS">Todas as jurisdições</SelectItem>
              {opcoes.jurisdicoes.map((j) => (
                <SelectItem key={j} value={j}>
                  {j}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label
            htmlFor="filtro-avancado-tema"
            className="text-xs font-semibold text-slate-600 block mb-1"
          >
            Tema / Tributo
          </label>
          <Select value={filtro.tema} onValueChange={set('tema')}>
            <SelectTrigger id="filtro-avancado-tema" className="h-10 text-xs bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              <SelectItem value="TODOS">Todos os temas</SelectItem>
              {opcoes.temas.map((t) => (
                <SelectItem key={t} value={t}>
                  {t}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Período (de/até) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor="filtro-avancado-data-de"
            className="text-xs font-semibold text-slate-600 block mb-1"
          >
            Publicação/julgamento de
          </label>
          <Input
            id="filtro-avancado-data-de"
            type="date"
            value={filtro.dataDe}
            onChange={(e) => set('dataDe')(e.target.value)}
            className="h-10 text-xs"
          />
        </div>
        <div>
          <label
            htmlFor="filtro-avancado-data-ate"
            className="text-xs font-semibold text-slate-600 block mb-1"
          >
            Publicação/julgamento até
          </label>
          <Input
            id="filtro-avancado-data-ate"
            type="date"
            value={filtro.dataAte}
            onChange={(e) => set('dataAte')(e.target.value)}
            className="h-10 text-xs"
          />
        </div>
      </div>
    </div>
  )
}
