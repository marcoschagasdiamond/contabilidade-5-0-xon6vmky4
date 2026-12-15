import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Passo0SelecaoModulos } from './Passo0SelecaoModulos'
import {
  MODULOS_PASSO0,
  RelatorioCompleto360,
  SecaoRelatorio,
  lerModulosSelecionados,
  salvarModulosSelecionados,
  type IdModuloPasso0,
} from '@/lib/relatorioCompleto360'

interface Props {
  relatorio: RelatorioCompleto360
  onGerarPdf: () => void
  pdfGerando?: boolean
  /** Fonte única na página (recomendado): quando passadas, o Passo 0 é controlado. */
  modulos?: IdModuloPasso0[]
  aoAlternarModulo?: (id: IdModuloPasso0, marcado: boolean) => void
  aoConfirmarModulos?: () => void
}

function AvisoPendenciaSecao({ secao }: { secao: SecaoRelatorio }) {
  return (
    <div className="bg-amber-50 border border-amber-300 rounded-lg p-3 text-xs text-amber-900 space-y-2">
      <p className="font-bold uppercase tracking-wide text-[11px]">⚠ {secao.avisoPendencia}</p>
      {secao.rotaCompletar && secao.rotuloCompletar && (
        <Button
          asChild
          variant="outline"
          size="sm"
          className="text-xs h-7 border-amber-400 text-amber-900 hover:bg-amber-100"
        >
          <a href={secao.rotaCompletar}>{secao.rotuloCompletar}</a>
        </Button>
      )}
    </div>
  )
}

function BlocoSecao({ secao }: { secao: SecaoRelatorio }) {
  const pendente = secao.status === 'pendente'
  return (
    <section
      aria-labelledby={`sec-${secao.id}`}
      className={`bg-white rounded-2xl p-6 border shadow-sm space-y-4 ${
        pendente ? 'border-amber-300' : 'border-slate-200'
      }`}
    >
      <header className="flex items-center gap-3 flex-wrap">
        <span className="font-mono font-black text-sm text-[#D4AF37]">§ {secao.numero}</span>
        <h3
          id={`sec-${secao.id}`}
          className="text-base font-heading font-black text-[#07132B] flex-1 min-w-40"
        >
          {secao.titulo}
        </h3>
        {pendente && (
          <span className="text-[10px] font-bold uppercase tracking-wider bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">
            pendente
          </span>
        )}
      </header>

      {pendente ? (
        <AvisoPendenciaSecao secao={secao} />
      ) : (
        <>
          {secao.linhas.length > 0 && (
            <dl className="divide-y divide-slate-100">
              {secao.linhas.map((l) => (
                <div key={l.rotulo} className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {l.rotulo}
                  </dt>
                  <dd className="text-sm font-bold text-[#07132B] text-right">{l.valor}</dd>
                </div>
              ))}
            </dl>
          )}
          {secao.itens && secao.itens.length > 0 && (
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              {secao.itens.map((i, idx) => (
                <li key={idx}>{i}</li>
              ))}
            </ul>
          )}
          {secao.risco && (
            <div
              className={`rounded-lg p-4 border ${
                secao.risco.nivel === 'alto'
                  ? 'bg-red-50 border-red-300'
                  : secao.risco.nivel === 'medio'
                    ? 'bg-amber-50 border-amber-300'
                    : 'bg-emerald-50 border-emerald-300'
              }`}
            >
              <p className="text-xs font-black uppercase tracking-wider">
                Risco de fornecedores:{' '}
                {secao.risco.nivel === 'alto'
                  ? 'ALTO'
                  : secao.risco.nivel === 'medio'
                    ? 'MÉDIO'
                    : 'BAIXO'}
              </p>
              {(secao.risco.recomendacoes || []).slice(0, 5).map((r, i) => (
                <p key={i} className="text-xs mt-1 text-slate-700">
                  • {r}
                </p>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}

/**
 * Aba "Relatório Completo 360°" da página /diagnostico-relatorio —
 * tela do relatório completo (capa/sumário, seções 01–10, passo 0).
 */
export function AbaRelatorioCompleto({
  relatorio,
  onGerarPdf,
  pdfGerando,
  modulos: modulosProp,
  aoAlternarModulo,
  aoConfirmarModulos,
}: Props) {
  const [modulosInterno, setModulosInterno] = useState<IdModuloPasso0[]>(() =>
    lerModulosSelecionados(),
  )
  const modulos = modulosProp ?? modulosInterno
  // Quadro do Passo 0: fica FECHADO por padrão (o relatório vem primeiro) e abre
  // quando o usuário quer ajustar a seleção; fecha de novo ao confirmar.
  const [passo0Aberto, setPasso0Aberto] = useState(false)

  const pendentes = useMemo(
    () => relatorio.secoes.filter((s) => s.status === 'pendente'),
    [relatorio.secoes],
  )

  function alternarModulo(id: IdModuloPasso0, marcado: boolean) {
    if (aoAlternarModulo) {
      aoAlternarModulo(id, marcado)
      return
    }
    setModulosInterno((atual) => {
      if (marcado) {
        return atual.includes(id) ? atual : [...atual, id]
      }
      const novo = atual.filter((x) => x !== id)
      if (novo.length === 0) return atual // nunca ficar sem nenhum módulo
      return novo
    })
  }

  function confirmarPasso0() {
    if (aoConfirmarModulos) {
      aoConfirmarModulos()
    } else {
      salvarModulosSelecionados(modulos)
    }
    setPasso0Aberto(false)
  }

  return (
    <div className="space-y-6">
      {/* BARRA DO PASSO 0: sempre visível (resumo da seleção); o quadro de
          checkboxes abre só quando o usuário clica em "Ajustar seleção". */}
      <div
        className="bg-white rounded-xl border border-[#D4AF37]/40 px-4 py-3 shadow-sm flex flex-wrap items-center justify-between gap-3"
        data-testid="passo0-barra"
      >
        <p className="text-xs text-slate-600">
          <span className="font-bold text-[#07132B]">Passo 0 — módulos desta rodada:</span>{' '}
          {MODULOS_PASSO0.filter((m) => modulos.includes(m.id)).length} de {MODULOS_PASSO0.length}{' '}
          incluídos. Seções de módulos desmarcados aparecem como “não incluído/pendente”.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={passo0Aberto}
          onClick={() => setPasso0Aberto((a) => !a)}
          className="h-8 text-xs border-[#D4AF37] text-[#07132B] hover:bg-amber-50 font-semibold"
        >
          {passo0Aberto ? 'Fechar seleção' : 'Ajustar seleção de módulos'}
        </Button>
      </div>
      {passo0Aberto && (
        <Passo0SelecaoModulos
          modulos={modulos}
          aoAlternar={alternarModulo}
          aoConfirmar={confirmarPasso0}
        />
      )}

      {/* ----- CAPA / SUMÁRIO EXECUTIVO ----- */}
      <section
        aria-labelledby="capa-titulo"
        className="bg-gradient-to-br from-[#07132B] to-[#122a5c] rounded-2xl p-8 text-white shadow-lg space-y-6"
      >
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-[11px] font-mono font-extrabold uppercase tracking-widest text-[#D4AF37]">
              Relatório Completo 360°
            </p>
            <h2 id="capa-titulo" className="text-2xl font-heading font-black mt-1">
              {relatorio.clienteNome}
            </h2>
            {relatorio.cnpj && <p className="text-xs text-slate-300 mt-1">CNPJ {relatorio.cnpj}</p>}
          </div>
          <div className="text-right">
            <p className="text-[11px] text-slate-400">Gerado em</p>
            <p className="text-xs font-bold">{relatorio.geradoEm}</p>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4AF37] mb-1">
            Frase-síntese
          </p>
          <p className="text-sm leading-relaxed text-slate-100">
            {relatorio.fraseSintese ??
              'Complete as etapas do diagnóstico para gerar a frase-síntese deste cliente.'}
          </p>
        </div>

        <div>
          <p className="text-[11px] font-mono uppercase tracking-wider text-[#D4AF37] mb-2">
            3 números-destaque
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatorio.numerosDestaque.map((n) => (
              <div key={n.rotulo} className="bg-white/10 rounded-xl p-4 border border-white/20">
                <p className="text-lg font-black text-[#D4AF37] leading-tight">{n.valor}</p>
                <p className="text-[11px] text-slate-300 mt-1">{n.rotulo}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 flex-wrap pt-2 border-t border-white/15">
          <p className="text-xs text-slate-300">
            {pendentes.length > 0
              ? `${pendentes.length} seção(ões) pendente(s) — listadas no Plano de Ação (§ 10).`
              : 'Diagnóstico completo — nenhuma pendência registrada.'}
          </p>
          <Button
            type="button"
            onClick={onGerarPdf}
            disabled={pdfGerando}
            className="bg-[#D4AF37] text-[#07132B] hover:bg-[#c5a02f] font-heading font-bold text-xs"
          >
            {pdfGerando ? 'Gerando PDF…' : 'Exportar PDF Completo'}
          </Button>
        </div>
      </section>

      {/* ----- SEÇÕES 01–10 ----- */}
      <div className="space-y-4">
        {relatorio.secoes.map((s) => (
          <BlocoSecao key={s.id} secao={s} />
        ))}
      </div>

      <p className="text-[11px] text-slate-400 text-center">
        Módulos do Passo 0: {MODULOS_PASSO0.filter((m) => modulos.includes(m.id)).length} de{' '}
        {MODULOS_PASSO0.length} incluídos nesta rodada.
      </p>
    </div>
  )
}
