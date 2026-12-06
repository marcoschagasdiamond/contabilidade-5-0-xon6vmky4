import { useCallback, useEffect, useRef, useState } from 'react'
import { useMarca } from '@/context/MarcaEscritorioContext'
import {
  MarcaEscritorio,
  MARCA_PADRAO_C50,
  marcaPadraoCompleta,
  normalizarCorHex,
  CORES_PREDEFINIDAS,
} from '@/types/marcaEscritorio'
import {
  salvarMarca,
  validarImagemLogo,
  obterMarcaDoEscritorioLogado,
  urlLogoMarca,
} from '@/services/marcaEscritorio'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/hooks/use-toast'

/**
 * Painel de personalização da marca do escritório parceiro (Fase 3 — Frente 2).
 *
 * O analista configura logo, cores, nome e mensagens; um preview ao vivo mostra
 * o cabeçalho e um card exatamente como o cliente verá no Relatório Consolidado.
 * Acessível a analista/master via /personalizacao-marca.
 */

const ROTULOS_CORES: {
  campo: 'cor_primaria' | 'cor_secundaria' | 'cor_acento'
  rotulo: string
  descricao: string
}[] = [
  { campo: 'cor_primaria', rotulo: 'Cor primária', descricao: 'Usada no topo e nos títulos' },
  { campo: 'cor_secundaria', rotulo: 'Cor secundária', descricao: 'Usada em destaques e bordas' },
  { campo: 'cor_acento', rotulo: 'Cor de acento', descricao: 'Usada em botões e links' },
]

export default function PersonalizacaoMarca() {
  const { recarregarMarca } = useMarca()
  const { toast } = useToast()

  const [carregando, setCarregando] = useState(true)
  const [salvando, setSalvando] = useState(false)
  const [salvoUmaVez, setSalvoUmaVez] = useState(false)

  const [escritorioNome, setEscritorioNome] = useState(MARCA_PADRAO_C50.escritorio_nome)
  const [corPrimaria, setCorPrimaria] = useState(MARCA_PADRAO_C50.cor_primaria)
  const [corSecundaria, setCorSecundaria] = useState(MARCA_PADRAO_C50.cor_secundaria)
  const [corAcento, setCorAcento] = useState(MARCA_PADRAO_C50.cor_acento)
  const [mensagemTopo, setMensagemTopo] = useState(MARCA_PADRAO_C50.mensagem_topo || '')
  const [mensagemRodape, setMensagemRodape] = useState(MARCA_PADRAO_C50.mensagem_rodape || '')
  const [ativo, setAtivo] = useState(true)

  const [logoFile, setLogoFile] = useState<File | null>(null)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [logoRemovido, setLogoRemovido] = useState(false)
  const [erroLogo, setErroLogo] = useState<string | null>(null)
  const inputArquivoRef = useRef<HTMLInputElement>(null)

  // Última marca persistida — fallback para cores digitadas inválidas no salvar.
  const marcaSalvaRef = useRef<MarcaEscritorio | null>(null)

  // Carrega a configuração salva (persistida) ao abrir a tela
  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const marca = await obterMarcaDoEscritorioLogado()
        if (!vivo) return
        if (marca) {
          marcaSalvaRef.current = marca
          setEscritorioNome(marca.escritorio_nome)
          setCorPrimaria(marca.cor_primaria)
          setCorSecundaria(marca.cor_secundaria)
          setCorAcento(marca.cor_acento)
          setMensagemTopo(marca.mensagem_topo || '')
          setMensagemRodape(marca.mensagem_rodape || '')
          setAtivo(marca.ativo)
        }
      } catch (err) {
        console.warn('[PersonalizacaoMarca] falha ao carregar marca', err)
      } finally {
        if (vivo) setCarregando(false)
      }
    })()
    return () => {
      vivo = false
    }
  }, [])

  // Limpa o objectURL do preview do logo ao trocar/desmontar
  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview)
    }
  }, [logoPreview])

  const aoEscolherLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    setErroLogo(null)
    const arquivo = e.target.files?.[0]
    if (!arquivo) return
    const erro = validarImagemLogo(arquivo)
    if (erro) {
      setErroLogo(erro)
      e.target.value = ''
      return
    }
    if (logoPreview) URL.revokeObjectURL(logoPreview)
    setLogoFile(arquivo)
    setLogoRemovido(false)
    setLogoPreview(URL.createObjectURL(arquivo))
  }

  const removerLogo = () => {
    if (logoPreview) URL.revokeObjectURL(logoPreview)
    setLogoFile(null)
    setLogoPreview(null)
    setLogoRemovido(true)
    if (inputArquivoRef.current) inputArquivoRef.current.value = ''
  }

  const salvar = useCallback(async () => {
    setSalvando(true)
    try {
      // Upsert por owner_user (o serviço resolve existente/criação). O arquivo do
      // logo só é reenviado quando o usuário trocou a imagem nesta sessão.
      // Hex livre é normalizado para #RRGGBB; inválido cai no valor padrão C50.
      const resultado = await salvarMarca({
        escritorio_nome: escritorioNome.trim() || MARCA_PADRAO_C50.escritorio_nome,
        logo: logoRemovido ? null : logoFile,
        cor_primaria:
          normalizarCorHex(corPrimaria) ||
          normalizarCorHex(marcaSalvaRef.current?.cor_primaria || '') ||
          MARCA_PADRAO_C50.cor_primaria,
        cor_secundaria:
          normalizarCorHex(corSecundaria) ||
          normalizarCorHex(marcaSalvaRef.current?.cor_secundaria || '') ||
          MARCA_PADRAO_C50.cor_secundaria,
        cor_acento:
          normalizarCorHex(corAcento) ||
          normalizarCorHex(marcaSalvaRef.current?.cor_acento || '') ||
          MARCA_PADRAO_C50.cor_acento,
        mensagem_topo: mensagemTopo.trim(),
        mensagem_rodape: mensagemRodape.trim(),
        ativo,
      })
      if (!resultado.success || !resultado.marca) {
        throw new Error(resultado.error || 'Falha ao salvar a marca do escritório.')
      }
      marcaSalvaRef.current = resultado.marca
      await recarregarMarca()
      setSalvoUmaVez(true)
      setLogoFile(null)
      setLogoRemovido(false)
      setLogoPreview(null)
      toast({
        title: 'Marca salva',
        description: 'A personalização já aparece para os seus clientes no Relatório Consolidado.',
      })
    } catch (err) {
      console.error('[PersonalizacaoMarca] erro ao salvar', err)
      toast({
        title: 'Não foi possível salvar',
        description: 'Verifique a conexão e tente novamente. O logo deve ter no máximo 2MB.',
        variant: 'destructive',
      })
    } finally {
      setSalvando(false)
    }
  }, [
    escritorioNome,
    corPrimaria,
    corSecundaria,
    corAcento,
    mensagemTopo,
    mensagemRodape,
    ativo,
    logoFile,
    logoRemovido,
    recarregarMarca,
    toast,
  ])

  if (carregando) {
    return (
      <div className="p-6 space-y-4 max-w-5xl mx-auto" aria-busy="true">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  // Preview ao vivo: marca persistida como base (logo salvo aparece enquanto não
  // há upload novo) + campos do formulário por cima.
  const logoPreviewUrl = logoRemovido ? null : logoPreview || urlLogoMarca(marcaSalvaRef.current)
  const marcaPreview: MarcaEscritorio = {
    ...(marcaSalvaRef.current ?? marcaPadraoCompleta()),
    escritorio_nome: escritorioNome.trim() || MARCA_PADRAO_C50.escritorio_nome,
    cor_primaria: normalizarCorHex(corPrimaria) || MARCA_PADRAO_C50.cor_primaria,
    cor_secundaria: normalizarCorHex(corSecundaria) || MARCA_PADRAO_C50.cor_secundaria,
    cor_acento: normalizarCorHex(corAcento) || MARCA_PADRAO_C50.cor_acento,
    mensagem_topo: mensagemTopo,
    mensagem_rodape: mensagemRodape,
    ativo,
    logo: logoPreviewUrl || '',
  }

  return (
    <div className="min-h-dvh bg-slate-50 py-8 px-4">
      <div className="max-w-5xl mx-auto space-y-6">
        <header>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900">Personalização da marca</h1>
          <p className="text-slate-600 mt-1">
            Configure logo, cores, nome e mensagens do seu escritório. A marca aparece para os seus
            clientes no Relatório Consolidado do Diagnóstico.
          </p>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1fr_420px] items-start">
          {/* Formulário */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Identidade do escritório</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="marca-nome">Nome do escritório</Label>
                  <Input
                    id="marca-nome"
                    value={escritorioNome}
                    onChange={(e) => setEscritorioNome(e.target.value)}
                    maxLength={200}
                    placeholder="Ex.: Escritório Contábil Silva & Associados"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="marca-logo">Logo (PNG, JPG, SVG ou WebP — até 2MB)</Label>
                  <input
                    ref={inputArquivoRef}
                    id="marca-logo"
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    onChange={aoEscolherLogo}
                    className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-slate-700 hover:file:bg-slate-200"
                    aria-describedby={erroLogo ? 'marca-logo-erro' : undefined}
                  />
                  {erroLogo && (
                    <p id="marca-logo-erro" className="text-sm text-red-600" role="alert">
                      {erroLogo}
                    </p>
                  )}
                  {logoPreview && (
                    <div className="flex items-center gap-3 mt-2">
                      <img
                        src={logoPreview}
                        alt={`Logo selecionado de ${escritorioNome}`}
                        className="h-14 w-auto max-w-[180px] object-contain rounded border border-slate-200 bg-white p-1"
                      />
                      <Button type="button" variant="outline" size="sm" onClick={removerLogo}>
                        Remover logo
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Cores</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                {ROTULOS_CORES.map(({ campo, rotulo, descricao }) => {
                  const valor =
                    campo === 'cor_primaria'
                      ? corPrimaria
                      : campo === 'cor_secundaria'
                        ? corSecundaria
                        : corAcento
                  const setValor =
                    campo === 'cor_primaria'
                      ? setCorPrimaria
                      : campo === 'cor_secundaria'
                        ? setCorSecundaria
                        : setCorAcento
                  return (
                    <div key={campo} className="space-y-2">
                      <Label htmlFor={`marca-cor-${campo}`}>
                        {rotulo} <span className="font-normal text-slate-500">— {descricao}</span>
                      </Label>
                      <div className="flex items-center gap-2 flex-wrap">
                        <input
                          type="color"
                          aria-label={`${rotulo} — seletor visual`}
                          value={/^#[0-9a-fA-F]{6}$/.test(valor) ? valor : '#000000'}
                          onChange={(e) => setValor(e.target.value)}
                          className="h-10 w-14 rounded border border-slate-300 cursor-pointer bg-white p-1"
                        />
                        <Input
                          id={`marca-cor-${campo}`}
                          value={valor}
                          onChange={(e) => setValor(e.target.value)}
                          className="w-32 font-mono"
                          maxLength={7}
                          aria-label={`${rotulo} em hexadecimal`}
                        />
                        <div className="flex gap-1.5 flex-wrap">
                          {CORES_PREDEFINIDAS.map((c) => (
                            <button
                              key={`${campo}-${c}`}
                              type="button"
                              aria-label={`Aplicar ${rotulo}: ${c}`}
                              onClick={() => setValor(c)}
                              className="h-7 w-7 rounded-full border border-slate-300 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-slate-500"
                              style={{ backgroundColor: c }}
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Mensagens</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="marca-msg-topo">Mensagem do topo</Label>
                  <Input
                    id="marca-msg-topo"
                    value={mensagemTopo}
                    onChange={(e) => setMensagemTopo(e.target.value)}
                    maxLength={200}
                    placeholder="Ex.: Bem-vindo ao portal do seu diagnóstico tributário"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="marca-msg-rodape">Mensagem do rodapé</Label>
                  <Textarea
                    id="marca-msg-rodape"
                    value={mensagemRodape}
                    onChange={(e) => setMensagemRodape(e.target.value)}
                    maxLength={300}
                    rows={3}
                    placeholder="Ex.: Este relatório foi preparado pela equipe técnica do escritório. Dúvidas? Fale com seu contador."
                  />
                </div>
                <div className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                  <div>
                    <Label htmlFor="marca-ativo">Marca ativa</Label>
                    <p className="text-sm text-slate-500">
                      Desligue para voltar à aparência padrão Contabilidade 5.0.
                    </p>
                  </div>
                  <Switch id="marca-ativo" checked={ativo} onCheckedChange={setAtivo} />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Preview ao vivo */}
          <div className="lg:sticky lg:top-6 space-y-3">
            <p className="text-sm font-medium text-slate-700">Preview ao vivo</p>
            <PreviewMarca marca={marcaPreview} logoUrl={logoPreviewUrl} />
            <p className="text-xs text-slate-500">
              Simulação de como o cabeçalho e um card do Relatório Consolidado aparecem para o seu
              cliente.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 pb-4">
          <Button onClick={salvar} disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar marca'}
          </Button>
          {salvoUmaVez && !salvando && (
            <span className="text-sm text-emerald-700" role="status">
              Salvo. Volte a esta tela para conferir a configuração recarregada.
            </span>
          )}
        </div>
      </div>
    </div>
  )
}

/** Preview ao vivo: cabeçalho + card com a marca aplicada (igual ao do relatório). */
function PreviewMarca({ marca, logoUrl }: { marca: MarcaEscritorio; logoUrl: string | null }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      <div
        className="px-4 py-3 flex items-center gap-3"
        style={{ backgroundColor: marca.cor_primaria }}
      >
        {logoUrl ? (
          <img
            src={logoUrl}
            alt={`Logo de ${marca.escritorio_nome}`}
            className="h-9 w-auto max-w-[120px] object-contain rounded bg-white/90 p-0.5"
          />
        ) : (
          <div
            className="h-9 w-9 rounded-full bg-white/90 flex items-center justify-center text-sm font-bold"
            style={{ color: marca.cor_primaria }}
          >
            {marca.escritorio_nome.charAt(0)}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-white font-semibold truncate">{marca.escritorio_nome}</p>
          {marca.mensagem_topo && (
            <p className="text-white/80 text-xs truncate">{marca.mensagem_topo}</p>
          )}
        </div>
      </div>
      <div className="p-4 space-y-3">
        <div
          className="rounded-lg p-3"
          style={{ borderColor: marca.cor_secundaria, borderWidth: 1 }}
        >
          <h3 className="font-bold" style={{ color: marca.cor_primaria }}>
            Diagnóstico Tributário
          </h3>
          <p className="text-sm text-slate-600 mt-1">
            Resumo da análise da reforma tributária para a sua empresa.
          </p>
        </div>
        <div
          className="inline-flex items-center rounded-full px-3 py-1 text-xs font-medium text-white"
          style={{ backgroundColor: marca.cor_acento }}
        >
          Economia identificada: R$ 12.400
        </div>
        {marca.mensagem_rodape && (
          <p
            className="text-xs text-slate-500 border-t pt-2"
            style={{ borderColor: marca.cor_secundaria }}
          >
            {marca.mensagem_rodape}
          </p>
        )}
      </div>
    </div>
  )
}
