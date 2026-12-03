import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  UploadCloud,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { useToast } from '@/hooks/use-toast'
import {
  parseArquivoCasos,
  type LinhaRejeitada,
  type ResumoImportacao,
} from '@/lib/casosReformaImportacao'
import { upsertCasos } from '@/services/casosReforma'
import type { CasoReforma } from '@/types/casoReforma'

/**
 * Importador XLSX/CSV da Base de Casos Práticos da Reforma Tributária.
 * Rota: /reforma-tributaria/casos/importar
 *
 * Parse 100% client-side no navegador (sem envio do arquivo a servidor).
 * Upsert por id_caso: reimportar o mesmo arquivo ATUALIZA, nunca duplica.
 * Resumo final: "X novos, Y atualizados, Z rejeitados" + relatório por linha.
 */
export default function ImportadorCasosReforma() {
  const { toast } = useToast()
  const inputRef = useRef<HTMLInputElement>(null)
  const [carregando, setCarregando] = useState(false)
  const [arquivoNome, setArquivoNome] = useState('')
  const [resumo, setResumo] = useState<ResumoImportacao | null>(null)
  const [rejeitados, setRejeitados] = useState<LinhaRejeitada[]>([])
  const [colunasFaltantes, setColunasFaltantes] = useState<string[]>([])
  const [falhas, setFalhas] = useState<Array<{ id_caso: string; motivo: string }>>([])
  const [totalLinhas, setTotalLinhas] = useState(0)

  useEffect(() => {
    document.title = 'Importar Casos Práticos — Reforma Tributária'
  }, [])

  async function handleArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setCarregando(true)
    setResumo(null)
    setRejeitados([])
    setColunasFaltantes([])
    setFalhas([])
    setArquivoNome(file.name)

    try {
      const { casos, rejeitados: rejeit, colunasFaltantes: faltam } = await parseArquivoCasos(file)
      setTotalLinhas(casos.length + rejeit.length)

      if (faltam.length > 0) {
        setColunasFaltantes(faltam)
        return
      }
      if (casos.length === 0) {
        setRejeitados(rejeit)
        return
      }

      const r = await upsertCasos(casos)
      setResumo({
        novos: r.novos,
        atualizados: r.atualizados,
        rejeitados: r.rejeitados + rejeit.length,
      })
      setRejeitados(rejeit)
      setFalhas(r.falhas)
      toast({
        title: 'Importação concluída',
        description: `${r.novos} novos, ${r.atualizados} atualizados, ${r.rejeitados + rejeit.length} rejeitados.`,
      })
    } catch (err) {
      toast({
        title: 'Falha ao processar o arquivo',
        description: err instanceof Error ? err.message : 'Erro desconhecido ao ler o arquivo.',
        variant: 'destructive',
      })
    } finally {
      setCarregando(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const algumaFalha = rejeitados.length > 0 || falhas.length > 0 || colunasFaltantes.length > 0

  return (
    <div className="min-h-dvh bg-[#F8FAFC] py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <Link
            to="/reforma-tributaria/casos"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#07132B] hover:text-[#D4AF37] mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar para Casos Práticos
          </Link>
          <h1 className="text-2xl sm:text-3xl font-heading font-black text-[#07132B]">
            Importar Casos Práticos
          </h1>
          <p className="text-slate-600 text-sm mt-2 leading-relaxed">
            Envie o arquivo da base de casos (CSV ou XLSX). O parse acontece no seu navegador e o
            cadastro usa <strong>id_caso</strong> como chave: reimportar o mesmo arquivo atualiza os
            casos existentes, sem duplicar.
          </p>
        </div>

        <Card>
          <CardContent className="p-6 space-y-5">
            <div className="flex items-start gap-3 text-sm text-slate-600">
              <FileSpreadsheet className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
              <p>
                Formatos aceitos: <strong>.csv</strong> (separador ; ou ,) e <strong>.xlsx</strong>.
                Colunas obrigatórias:{' '}
                <code className="text-xs bg-slate-100 px-1 rounded">id_caso</code> e{' '}
                <code className="text-xs bg-slate-100 px-1 rounded">titulo</code>. A prioridade
                (P1–P3) é calculada quando vier vazia: P1 = Impacto Alto + Risco Alto; P2 = Impacto
                Alto + Risco Médio; P3 = demais.
              </p>
            </div>

            <div>
              <label
                htmlFor="arquivo-casos"
                className="block text-sm font-semibold text-[#07132B] mb-2"
              >
                Arquivo de casos (CSV ou XLSX)
              </label>
              <input
                ref={inputRef}
                id="arquivo-casos"
                type="file"
                accept=".csv,.xlsx,.xls,text/csv"
                onChange={handleArquivo}
                disabled={carregando}
                className="block w-full text-sm text-slate-700 border border-slate-300 rounded-lg cursor-pointer bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] file:mr-4 file:py-2.5 file:px-4 file:rounded-l-lg file:border-0 file:bg-[#07132B] file:text-white file:text-sm file:font-bold file:cursor-pointer disabled:opacity-60"
              />
            </div>

            {carregando && (
              <div className="flex items-center gap-2 text-sm text-slate-600" role="status">
                <Loader2 className="w-4 h-4 animate-spin" />
                Processando {arquivoNome || 'arquivo'}…
              </div>
            )}

            {colunasFaltantes.length > 0 && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
                <p className="font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  Colunas obrigatórias ausentes: {colunasFaltantes.join(', ')}
                </p>
                <p className="mt-1">
                  Verifique o cabeçalho do arquivo — a primeira linha deve conter os nomes das
                  colunas.
                </p>
              </div>
            )}

            {resumo && (
              <div className="space-y-4" aria-live="polite">
                <div className="grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                    <span className="block text-2xl font-black text-emerald-700">
                      {resumo.novos}
                    </span>
                    <span className="text-xs font-semibold text-emerald-700">novos</span>
                  </div>
                  <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-center">
                    <span className="block text-2xl font-black text-sky-700">
                      {resumo.atualizados}
                    </span>
                    <span className="text-xs font-semibold text-sky-700">atualizados</span>
                  </div>
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-center">
                    <span className="block text-2xl font-black text-amber-700">
                      {resumo.rejeitados}
                    </span>
                    <span className="text-xs font-semibold text-amber-700">rejeitados</span>
                  </div>
                </div>
                <p className="text-sm text-slate-600">
                  Resumo da importação de <strong>{arquivoNome}</strong>: {resumo.novos} novos,{' '}
                  {resumo.atualizados} atualizados, {resumo.rejeitados} rejeitados
                  {totalLinhas > 0 ? ` (${totalLinhas} linhas lidas)` : ''}.
                </p>
                <div className="flex items-center gap-2 text-sm">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <Link
                    to="/reforma-tributaria/casos"
                    className="font-semibold text-[#07132B] hover:text-[#D4AF37] underline"
                  >
                    Consultar a base de casos
                  </Link>
                </div>
              </div>
            )}

            {algumaFalha && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-bold text-amber-800 flex items-center gap-2 mb-2">
                  <AlertTriangle className="w-4 h-4" />
                  Linhas rejeitadas ({rejeitados.length + falhas.length})
                </p>
                <ul className="text-xs text-amber-900 space-y-1 max-h-48 overflow-y-auto">
                  {rejeitados.map((r) => (
                    <li key={`l${r.linha}`}>
                      <Badge variant="outline" className="mr-2 text-[10px]">
                        linha {r.linha}
                      </Badge>
                      {r.motivo}
                    </li>
                  ))}
                  {falhas.map((f, i) => (
                    <li key={`f${i}`}>
                      <Badge variant="outline" className="mr-2 text-[10px]">
                        {f.id_caso || '—'}
                      </Badge>
                      erro no cadastro: {f.motivo}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <UploadCloud className="w-4 h-4" />
          Nada é enviado a servidores: o arquivo é lido e validado no seu navegador.
        </div>

        <Button asChild variant="outline" className="border-[#07132B] text-[#07132B]">
          <Link to="/reforma-tributaria/casos">Ver casos importados</Link>
        </Button>
      </div>
    </div>
  )
}
