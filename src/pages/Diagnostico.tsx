import React, { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import {
  Building2,
  DollarSign,
  Users2,
  Percent,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  TrendingDown,
  Info,
  Send,
  Loader2,
  RotateCcw,
  AlertTriangle,
  Building,
  HelpCircle,
  FileCheck2,
  ShoppingCart,
  Briefcase,
  Factory,
  HeartPulse,
  GraduationCap,
  Sprout,
  Truck,
  Cpu,
  Hammer,
  UtensilsCrossed,
  Scale,
  Zap,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  AlertCircle,
  Download,
} from 'lucide-react'
import { gerarRelatorioDiagnosticoPDF } from '@/lib/pdfRelatorio'
import { gerarDiagnosticoCompletoPDF } from '@/lib/pdfDiagnosticoCompleto'
import { listarSimulacoes } from '@/services/simulacoesCalculadora'
import { listarSimulacoesRecuperador } from '@/services/simulacoesRecuperador'
import type { SimulacaoCalculadora } from '@/types/simulacaoCalculadora'
import type { SimulacaoRecuperador } from '@/types/recuperadorCreditos'
import {
  executarDiagnosticoTributario,
  executarDiagnosticoTributario as calcularDiagnostico,
  type SegmentoEmpresa,
  type ResultadoDiagnosticoCompleto,
  LISTA_SEGMENTOS,
  CIDADES_ISS_MAPA,
  obterAliquotaISS,
  obterAliquotaIcmsUf,
  LIMITE_SIMPLES,
  LIMITE_PRESUMIDO,
} from '@/lib/regimes'
import { LISTA_UFS_ICMS } from '@/types/calculadoraIbsCbs'
import {
  type AnoBaseSimulacao,
  ANOS_SIMULACAO_DISPONIVEIS,
  CRONOGRAMA_REFORMA,
  TAXA_CBS_REFERENCIA,
  TAXA_IBS_REFERENCIA,
} from '@/lib/reformaTributaria'
import pb from '@/lib/pocketbase/client'
import { useAuth } from '@/context/AuthContext'
import { useClienteAtivo } from '@/context/ClienteAtivoContext'
import { BannerIdentificacaoEmpresaBloqueada } from '@/components/dadosEmpresa/BannerIdentificacaoEmpresaBloqueada'
import { SeletorClienteAtivo } from '@/components/clientes/SeletorClienteAtivo'
import { createDiagnostico } from '@/services/diagnosticos'
import { registrarSnapshotSeClienteAtivo } from '@/services/historicoRelatorios'
import { registrarDiagnosticoUsado } from '@/services/freemium'
import { PaywallModal } from '@/components/freemium/PaywallModal'
import { FreemiumBadge } from '@/components/freemium/FreemiumBadge'
import { Lock } from 'lucide-react'
import { createLead } from '@/services/leads'
import { formatarCNPJ, validarCNPJ, limparCNPJ } from '@/lib/cnpj'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { carregarDadosEmpresa, existeDadosEmpresaSalvos } from '@/types/dadosEmpresa'
import TrilhaDiagnosticoNav from '@/components/diagnosticos/TrilhaDiagnosticoNav'
import { BadgeOrigemPropagada } from '@/components/calculadora/BadgeOrigemPropagada'
import { BotaoRetornarDadosIniciais } from '@/components/common/BotaoRetornarDadosIniciais'
import { useFonteMestraSync } from '@/hooks/useFonteMestraSync'
import { camposDivergem } from '@/lib/fonteMestra'
import { PainelSucessoFluxoGuiado } from '@/components/diagnosticos/PainelSucessoFluxoGuiado'
import { Passo0SelecaoModulos } from '@/components/diagnosticos/Passo0SelecaoModulos'
import {
  lerModulosSelecionados,
  salvarModulosSelecionados,
  type IdModuloPasso0,
} from '@/lib/relatorioCompleto360'
import { useToast } from '@/hooks/use-toast'
import { useAvisoDiagnosticoSemVinculo } from '@/hooks/useAvisoDiagnosticoSemVinculo'
import { CampoBuscaCnpj } from '@/components/dadosEmpresa/CampoBuscaCnpj'
import { BadgeProvenienciaCnpj } from '@/components/dadosEmpresa/BadgeProvenienciaCnpj'
import { CampoBuscaCnae } from '@/components/dadosEmpresa/CampoBuscaCnae'
import { BadgeProvenienciaCnae } from '@/components/dadosEmpresa/BadgeProvenienciaCnae'
import type { ItemResultadoCnae } from '@/services/consultaCnae'
import type { OpcoesConfirmacaoCnae } from '@/components/dadosEmpresa/ModalConfirmarDadosCnae'
import {
  mapearCnaeParaSegmento,
  mapearCidadeIss,
  type DadosCnpjConsulta,
} from '@/services/consultaCnpj'
import type { CamposAplicacaoCnpj } from '@/components/dadosEmpresa/ModalConfirmarDadosCnpj'

interface FormErrors {
  nome?: string
  email?: string
  telefone?: string
  empresa?: string
  cnpj?: string
  segmento?: string
  rbt12?: string
  folha12?: string
  folhaMensal?: string
  despesasCreditos?: string
  percentualExportacao?: string
  margemLucro?: string
}

export default function Diagnostico() {
  const navigate = useNavigate()
  const {
    user,
    isPremium,
    podeDiagnosticar,
    podeBaixarPdfDiagnostico,
    diagnosticosUsados,
    recarregarUsuario,
    isEmpresario,
  } = useAuth()
  const { clienteAtivo, clienteAtivoId } = useClienteAtivo()
  const { toast } = useToast()
  // Aviso visual quando o diagnóstico é salvo sem vínculo com o Cliente Ativo
  useAvisoDiagnosticoSemVinculo()
  const [paywallModalOpen, setPaywallModalOpen] = useState(false)
  const [paywallMotivo, setPaywallMotivo] = useState<'diagnostico' | 'pdf'>('diagnostico')

  // Fonte Mestra: dados cadastrais sincronizados
  const dadosMestres = useFonteMestraSync()

  // Carrega dados da empresa salvos para pré-preenchimento
  const perfilEmpresaInicial = React.useMemo(() => carregarDadosEmpresa(), [])
  const [temPerfilSalvo, setTemPerfilSalvo] = useState(() => existeDadosEmpresaSalvos())

  // Wizard state (etapa 1 a 4; etapa 5 = resultado)
  const [etapa, setEtapa] = useState<number>(1)
  const [isCalculando, setIsCalculando] = useState(false)
  const [resultado, setResultado] = useState<ResultadoDiagnosticoCompleto | null>(null)
  const [sucessoTrilhaAberto, setSucessoTrilhaAberto] = useState(false)

  // Estado React local da simulação de ano da transição (default: anoBase do formulário/diagnóstico, tipicamente 2027)
  const [anoSimulacao, setAnoSimulacao] = useState<AnoBaseSimulacao>(() => {
    const anoInicial = perfilEmpresaInicial.anoBaseTransicao || 2027
    return (anoInicial >= 2026 && anoInicial <= 2033 ? anoInicial : 2027) as AnoBaseSimulacao
  })

  // Valores iniciais calculados do perfil
  const fatAnualInicial = perfilEmpresaInicial.faturamentoMensal
    ? perfilEmpresaInicial.faturamentoMensal * 12
    : 600000
  const folhaAnualInicial = perfilEmpresaInicial.folhaPagamentoMensal
    ? perfilEmpresaInicial.folhaPagamentoMensal * 12
    : 120000
  const folhaMensalInicial = perfilEmpresaInicial.folhaPagamentoMensal || 10000
  const despesasCreditosInicial = perfilEmpresaInicial.despesasComCreditosMensais || 15000
  const margemLucroInicial = perfilEmpresaInicial.margemLucroEstimada ?? 25
  const exportacaoInicial = perfilEmpresaInicial.percentualExportacao ?? 0

  // Formulário pré-preenchido com o perfil completo de Dados da Empresa
  const [formData, setFormData] = useState<{
    nome: string
    email: string
    telefone: string
    empresa: string
    cnpj: string
    cidade: string
    segmento: SegmentoEmpresa
    rbt12: number
    folha12: number
    folhaMensal: number
    despesasCreditos: number
    percentualExportacao: number
    ufOrigem: string
    margemLucro: number
    funcionarios: string
    emissaoNf: string
    atividadeMista: boolean
    regimeAtual: string
    anoBase: AnoBaseSimulacao
  }>(() => ({
    nome: perfilEmpresaInicial.nomeContato || '',
    email: perfilEmpresaInicial.email || '',
    telefone: perfilEmpresaInicial.telefone || '',
    empresa: perfilEmpresaInicial.nomeEmpresa || '',
    cnpj: perfilEmpresaInicial.cnpj || '',
    cidade: perfilEmpresaInicial.cidade || 'sp-sao-paulo',
    segmento: (perfilEmpresaInicial.segmento as SegmentoEmpresa) || 'Serviços',
    rbt12: fatAnualInicial,
    folha12: folhaAnualInicial,
    folhaMensal: folhaMensalInicial,
    despesasCreditos: despesasCreditosInicial,
    percentualExportacao: exportacaoInicial,
    ufOrigem: perfilEmpresaInicial.ufOrigem || 'SP',
    margemLucro: margemLucroInicial,
    funcionarios: perfilEmpresaInicial.funcionarios || '1 a 5 funcionários',
    emissaoNf: perfilEmpresaInicial.emissaoNf || 'Predominante para Pessoas Jurídicas (B2B)',
    atividadeMista:
      typeof perfilEmpresaInicial.atividadeMista === 'boolean'
        ? perfilEmpresaInicial.atividadeMista
        : perfilEmpresaInicial.tipoAtividade === 'misto',
    regimeAtual: perfilEmpresaInicial.regimeAtual || 'Simples Nacional',
    anoBase: perfilEmpresaInicial.anoBaseTransicao || 2026,
  }))

  // Sincroniza em tempo real se o perfil de Dados da Empresa for atualizado
  useEffect(() => {
    const handleAtualizacaoPerfil = () => {
      setTemPerfilSalvo(existeDadosEmpresaSalvos())
    }
    window.addEventListener('contabilidade5_dados_empresa_updated', handleAtualizacaoPerfil)
    return () => {
      window.removeEventListener('contabilidade5_dados_empresa_updated', handleAtualizacaoPerfil)
    }
  }, [])

  // Sincronização automática com a fonte mestra (quando não houver edição manual do usuário no wizard)
  useEffect(() => {
    if (dadosMestres.nomeEmpresa && etapa === 1) {
      setFormData((prev) => {
        // Se os dados essenciais estão vazios ou batem com o perfil, atualiza
        const fatAnual = dadosMestres.faturamentoMensal
          ? dadosMestres.faturamentoMensal * 12
          : prev.rbt12
        const folhaAnual = dadosMestres.folhaPagamentoMensal
          ? dadosMestres.folhaPagamentoMensal * 12
          : prev.folha12
        const folhaMensal = dadosMestres.folhaPagamentoMensal || prev.folhaMensal
        return {
          ...prev,
          nome: prev.nome || dadosMestres.nomeContato || '',
          email: prev.email || dadosMestres.email || '',
          telefone: prev.telefone || dadosMestres.telefone || '',
          empresa: prev.empresa || dadosMestres.nomeEmpresa || '',
          cnpj: prev.cnpj || dadosMestres.cnpj || '',
          cidade: prev.cidade || dadosMestres.cidade || 'sp-sao-paulo',
          segmento: (dadosMestres.segmento as SegmentoEmpresa) || prev.segmento,
          rbt12: fatAnual,
          folha12: folhaAnual,
          folhaMensal: folhaMensal,
          despesasCreditos: dadosMestres.despesasComCreditosMensais || prev.despesasCreditos,
          percentualExportacao: dadosMestres.percentualExportacao ?? prev.percentualExportacao,
          ufOrigem: dadosMestres.ufOrigem || prev.ufOrigem,
          margemLucro: dadosMestres.margemLucroEstimada ?? prev.margemLucro,
          funcionarios: dadosMestres.funcionarios || prev.funcionarios,
          emissaoNf: dadosMestres.emissaoNf || prev.emissaoNf,
          atividadeMista:
            typeof dadosMestres.atividadeMista === 'boolean'
              ? dadosMestres.atividadeMista
              : prev.atividadeMista,
          regimeAtual: dadosMestres.regimeAtual || prev.regimeAtual,
          anoBase: (dadosMestres.anoBaseTransicao as AnoBaseSimulacao) || prev.anoBase,
        }
      })
    }
  }, [dadosMestres, etapa])

  // Detecção de divergência manual entre formData e Fonte Mestra
  const temDivergenciaDiagnostico = React.useMemo(() => {
    return (
      camposDivergem(formData.segmento, dadosMestres.segmento) ||
      camposDivergem(formData.regimeAtual, dadosMestres.regimeAtual) ||
      camposDivergem(formData.ufOrigem, dadosMestres.ufOrigem) ||
      camposDivergem(formData.empresa, dadosMestres.nomeEmpresa) ||
      camposDivergem(formData.cnpj, dadosMestres.cnpj)
    )
  }, [
    formData.segmento,
    formData.regimeAtual,
    formData.ufOrigem,
    formData.empresa,
    formData.cnpj,
    dadosMestres.segmento,
    dadosMestres.regimeAtual,
    dadosMestres.ufOrigem,
    dadosMestres.nomeEmpresa,
    dadosMestres.cnpj,
  ])

  // Função para retornar aos dados iniciais da fonte mestra no Diagnóstico
  const handleRestaurarDadosDiagnostico = React.useCallback(() => {
    const p = carregarDadosEmpresa()
    const fatAnual = p.faturamentoMensal ? p.faturamentoMensal * 12 : 600000
    const folhaAnual = p.folhaPagamentoMensal ? p.folhaPagamentoMensal * 12 : 120000
    const folhaMensal = p.folhaPagamentoMensal || 10000
    setFormData({
      nome: p.nomeContato || '',
      email: p.email || '',
      telefone: p.telefone || '',
      empresa: p.nomeEmpresa || '',
      cnpj: p.cnpj || '',
      cidade: p.cidade || 'sp-sao-paulo',
      segmento: (p.segmento as SegmentoEmpresa) || 'Serviços',
      rbt12: fatAnual,
      folha12: folhaAnual,
      folhaMensal: folhaMensal,
      despesasCreditos: p.despesasComCreditosMensais || 15000,
      percentualExportacao: p.percentualExportacao ?? 0,
      ufOrigem: p.ufOrigem || 'SP',
      margemLucro: p.margemLucroEstimada ?? 25,
      funcionarios: p.funcionarios || '1 a 5 funcionários',
      emissaoNf: p.emissaoNf || 'Predominante para Pessoas Jurídicas (B2B)',
      atividadeMista:
        typeof p.atividadeMista === 'boolean' ? p.atividadeMista : p.tipoAtividade === 'misto',
      regimeAtual: p.regimeAtual || 'Simples Nacional',
      anoBase: (p.anoBaseTransicao as AnoBaseSimulacao) || 2026,
    })
    setRbt12Input(formatMoedaInput(fatAnual))
    setFolha12Input(formatMoedaInput(folhaAnual))
    setFolhaMensalInput(formatMoedaInput(folhaMensal))
    toast({
      title: 'Dados restaurados',
      description: 'O Diagnóstico retornou aos dados originais do cadastro do cliente.',
    })
  }, [toast])

  // Visualização ativa na tela de resultado: 'novo' (Reforma IBS/CBS), 'atual' (Legislação Atual) ou 'comparativo' (lado a lado)
  const [visaoSistema, setVisaoSistema] = useState<'novo' | 'comparativo' | 'atual'>('novo')

  // Lista de anos para o seletor da transição na tela de resultado: 2027 a 2040
  // (inclui 2026 se for o ano base inicial/salvo). 2034+ = regime definitivo (transição concluída).
  const anosOpcoesSimulacao = React.useMemo<AnoBaseSimulacao[]>(() => {
    const anosBase: AnoBaseSimulacao[] = [
      2027, 2028, 2029, 2030, 2031, 2032, 2033, 2034, 2035, 2036, 2037, 2038, 2039, 2040,
    ]
    if (formData.anoBase === 2026 || (resultado && resultado.anoBase === 2026)) {
      return [2026, ...anosBase]
    }
    return anosBase
  }, [formData.anoBase, resultado?.anoBase])

  // Recálculo imediato do diagnóstico ao trocar o ano na tela de resultado (mantendo anoSimulacao sincronizado)
  const handleTrocarAnoSimulado = (ano: AnoBaseSimulacao) => {
    setAnoSimulacao(ano)
    const recalculado = executarDiagnosticoTributario({
      segmento: formData.segmento,
      rbt12: formData.rbt12,
      folha12: formData.folha12,
      folhaMensal: formData.folhaMensal,
      despesasCreditosMensais: formData.despesasCreditos,
      percentualExportacao: formData.percentualExportacao,
      ufOrigem: formData.ufOrigem,
      margemLucro: formData.margemLucro,
      funcionarios: formData.funcionarios,
      emissaoNf: formData.emissaoNf,
      atividadeMista: formData.atividadeMista,
      regimeAtual: formData.regimeAtual,
      cidade: formData.cidade,
      anoBase: ano,
    })
    setResultado(recalculado)
  }

  // Inputs raw em string para facilitar digitação com formatação
  const [rbt12Input, setRbt12Input] = useState(() =>
    fatAnualInicial.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  )
  const [folha12Input, setFolha12Input] = useState(() =>
    folhaAnualInicial.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  )
  const [folhaMensalInput, setFolhaMensalInput] = useState(() =>
    folhaMensalInicial.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  )
  const [despesasCreditosInput, setDespesasCreditosInput] = useState(() =>
    despesasCreditosInicial.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }),
  )
  const [exportacaoInput, setExportacaoInput] = useState(() => String(exportacaoInicial))
  const [margemInput, setMargemInput] = useState(() => String(margemLucroInicial))

  // Função para restaurar os dados originais do perfil da empresa
  const restaurarDadosDaEmpresaNoDiagnostico = () => {
    const p = carregarDadosEmpresa()
    const rbt = p.faturamentoMensal ? p.faturamentoMensal * 12 : 600000
    const fMensal = p.folhaPagamentoMensal || 10000
    const f12 = fMensal * 12
    const dCred = p.despesasComCreditosMensais || 15000
    const marg = p.margemLucroEstimada ?? 25
    const exp = p.percentualExportacao ?? 0

    setFormData((prev) => ({
      ...prev,
      nome: p.nomeContato || prev.nome,
      email: p.email || prev.email,
      telefone: p.telefone || prev.telefone,
      empresa: p.nomeEmpresa || prev.empresa,
      cnpj: p.cnpj || prev.cnpj,
      cidade: p.cidade || prev.cidade,
      segmento: (p.segmento as SegmentoEmpresa) || prev.segmento,
      rbt12: rbt,
      folha12: f12,
      folhaMensal: fMensal,
      despesasCreditos: dCred,
      percentualExportacao: exp,
      ufOrigem: p.ufOrigem || prev.ufOrigem,
      margemLucro: marg,
      funcionarios: p.funcionarios || prev.funcionarios,
      emissaoNf: p.emissaoNf || prev.emissaoNf,
      atividadeMista:
        typeof p.atividadeMista === 'boolean' ? p.atividadeMista : p.tipoAtividade === 'misto',
      regimeAtual: p.regimeAtual || prev.regimeAtual,
      anoBase: p.anoBaseTransicao || prev.anoBase,
    }))

    setRbt12Input(
      rbt.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    )
    setFolha12Input(
      f12.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    )
    setFolhaMensalInput(
      fMensal.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    )
    setDespesasCreditosInput(
      dCred.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    )
    setExportacaoInput(String(exp))
    setMargemInput(String(marg))
  }

  const [errors, setErrors] = useState<FormErrors>({})
  const [isLeadSubmitting, setIsLeadSubmitting] = useState(false)
  const [leadEnviado, setLeadEnviado] = useState(false)
  const [isEspecialistaModalOpen, setIsEspecialistaModalOpen] = useState(false)
  const [mostrarDetalhesTecnicos, setMostrarDetalhesTecnicos] = useState(false)
  const [isGerandoPDF, setIsGerandoPDF] = useState(false)
  const [isGerandoCompletoPDF, setIsGerandoCompletoPDF] = useState(false)
  const [simulacoesCalculadora, setSimulacoesCalculadora] = useState<SimulacaoCalculadora[]>([])
  const [simulacoesRecuperador, setSimulacoesRecuperador] = useState<SimulacaoRecuperador[]>([])

  // Carrega simulações da Calculadora IBS/CBS e do Recuperador de Créditos uma vez ao montar.
  // Com cliente ativo (analista/master trabalhando na empresa do cliente) usa escopo
  // 'todos' para enxergar as simulações do cliente gravadas por qualquer usuário;
  // sem cliente ativo, apenas as do próprio usuário logado (inclusive master).
  useEffect(() => {
    let isMounted = true
    const carregarSimulacoes = async () => {
      try {
        const escopo = clienteAtivoId ? 'todos' : 'proprio'
        const [listaCalc, listaRec] = await Promise.all([
          listarSimulacoes(user?.id, escopo),
          listarSimulacoesRecuperador(user?.id, escopo),
        ])
        if (isMounted) {
          setSimulacoesCalculadora(listaCalc || [])
          setSimulacoesRecuperador(listaRec || [])
        }
      } catch (err) {
        console.error('Erro ao carregar simulações para diagnóstico completo:', err)
      }
    }
    carregarSimulacoes()
    return () => {
      isMounted = false
    }
  }, [user?.id, clienteAtivoId])

  // Computa a condição das 3 análises para o Diagnóstico Completo
  const temCalculadora = simulacoesCalculadora.length > 0
  const temRecuperador = simulacoesRecuperador.length > 0
  const temDiagnostico = Boolean(formData.empresa?.trim() && formData.rbt12 > 0 && !isCalculando)
  const todasAnalisesPreenchidas = temCalculadora && temRecuperador && temDiagnostico

  // Texto discreto indicando o que falta para habilitar o Diagnóstico Completo
  const textoFaltantes = React.useMemo(() => {
    const faltam: string[] = []
    if (!temDiagnostico) faltam.push('o Diagnóstico Tributário')
    if (!temCalculadora) faltam.push('a Calculadora IBS/CBS')
    if (!temRecuperador) faltam.push('o Recuperador de Créditos')

    if (faltam.length === 0) return null
    if (faltam.length === 1) {
      return `Complete ${faltam[0]} para gerar o diagnóstico completo`
    }
    if (faltam.length === 2) {
      return `Complete ${faltam[0]} e ${faltam[1]} para gerar o diagnóstico completo`
    }
    return `Complete ${faltam[0]}, ${faltam[1]} e ${faltam[2]} para gerar o diagnóstico completo`
  }, [temDiagnostico, temCalculadora, temRecuperador])

  // Emissão do relatório unificado das 3 análises (Diagnóstico Completo)
  const handleGerarDiagnosticoCompleto = async () => {
    if (!todasAnalisesPreenchidas) return

    if (!podeBaixarPdfDiagnostico) {
      setPaywallMotivo('pdf')
      setPaywallModalOpen(true)
      return
    }

    setIsGerandoCompletoPDF(true)
    try {
      const diagResultado =
        resultado ||
        executarDiagnosticoTributario({
          segmento: formData.segmento,
          rbt12: formData.rbt12,
          folha12: formData.folha12,
          folhaMensal: formData.folhaMensal,
          despesasCreditosMensais: formData.despesasCreditos,
          percentualExportacao: formData.percentualExportacao,
          ufOrigem: formData.ufOrigem,
          margemLucro: formData.margemLucro,
          funcionarios: formData.funcionarios,
          emissaoNf: formData.emissaoNf,
          atividadeMista: formData.atividadeMista,
          regimeAtual: formData.regimeAtual,
          cidade: formData.cidade,
          anoBase: formData.anoBase,
        })

      const perfil = carregarDadosEmpresa()

      gerarDiagnosticoCompletoPDF({
        empresa: formData.empresa || perfil?.nomeEmpresa || 'Empresa',
        cnpj: formData.cnpj || perfil?.cnpj,
        dadosEmpresa: perfil,
        resultadoDiagnostico: diagResultado,
        simulacaoCalculadora: simulacoesCalculadora[0] || null,
        simulacaoRecuperador: simulacoesRecuperador[0] || null,
        responsavelNome: user?.nome,
      })
    } catch (err) {
      console.error('Erro ao gerar Diagnóstico Completo:', err)
    } finally {
      setIsGerandoCompletoPDF(false)
    }
  }

  const handleBaixarPDF = async () => {
    if (!resultado) return
    // Regra freemium: plano gratuito não consegue imprimir nem gerar PDF
    if (!podeBaixarPdfDiagnostico) {
      setPaywallMotivo('pdf')
      setPaywallModalOpen(true)
      return
    }

    setIsGerandoPDF(true)
    try {
      gerarRelatorioDiagnosticoPDF({
        dados: {
          nome: formData.nome,
          email: formData.email,
          telefone: formData.telefone,
          empresa: formData.empresa,
          cnpj: formData.cnpj,
          segmento: formData.segmento,
          rbt12: formData.rbt12,
          folha12: formData.folha12,
          folhaMensal: formData.folhaMensal,
          despesasCreditosMensais: formData.despesasCreditos,
          percentualExportacao: formData.percentualExportacao,
          ufOrigem: formData.ufOrigem,
          margemLucro: formData.margemLucro,
          funcionarios: formData.funcionarios,
          emissaoNf: formData.emissaoNf,
          atividadeMista: formData.atividadeMista,
          regimeAtual: formData.regimeAtual,
          cidade: formData.cidade,
          anoBase: formData.anoBase,
        },
        resultado,
      })

      // Ao concluir a análise com emissão de parecer/relatório PDF, restaura os dados locais para os do cadastro do cliente
      if (temDivergenciaDiagnostico) {
        handleRestaurarDadosDiagnostico()
      }
    } catch (err) {
      console.error('Erro ao gerar relatório em PDF:', err)
    } finally {
      setIsGerandoPDF(false)
    }
  }

  // Formatador de telefone idêntico ao LeadForm
  const formatPhoneBR = (value: string) => {
    let digits = value.replace(/\D/g, '')
    if (digits.startsWith('55') && digits.length > 2) {
      digits = digits.slice(2)
    }
    digits = digits.slice(0, 11)
    if (digits.length === 0) return ''
    if (digits.length <= 2) return `+55 (${digits}`
    if (digits.length <= 6) return `+55 (${digits.slice(0, 2)}) ${digits.slice(2)}`
    if (digits.length <= 10) {
      return `+55 (${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
    }
    return `+55 (${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7, 11)}`
  }

  // Parse de moeda brasileira para número
  const parseMoeda = (val: string): number => {
    if (!val) return 0
    const limpo = val.replace(/\./g, '').replace(',', '.')
    const num = parseFloat(limpo)
    return isNaN(num) ? 0 : num
  }

  // Formatação de número para moeda pt-BR sem R$
  const formatMoedaInput = (num: number): string => {
    return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPhoneBR(e.target.value)
    setFormData((prev) => ({ ...prev, telefone: formatted }))
    if (errors.telefone) {
      setErrors((prev) => ({ ...prev, telefone: undefined }))
    }
  }

  const [dadosCnpjConsultaDiag, setDadosCnpjConsultaDiag] = useState<DadosCnpjConsulta | null>(null)
  const [dadosCnaeConsultaDiag, setDadosCnaeConsultaDiag] = useState<ItemResultadoCnae | null>(null)

  const handleAplicarDadosCnaeDiagnostico = (
    cnae: ItemResultadoCnae,
    opcoes: OpcoesConfirmacaoCnae,
  ) => {
    setDadosCnaeConsultaDiag(cnae)
    setFormData((prev) => {
      const atualizado = { ...prev }

      if (opcoes.aplicarSegmento && cnae.segmentoSugerido) {
        if (!opcoes.apenasCamposEmBranco || !atualizado.segmento) {
          atualizado.segmento = cnae.segmentoSugerido as SegmentoEmpresa
        }
      }

      return atualizado
    })

    if (errors.segmento) {
      setErrors((prev) => ({ ...prev, segmento: undefined }))
    }
  }

  const handleCnpjChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatarCNPJ(e.target.value)
    setFormData((prev) => ({ ...prev, cnpj: formatted }))
    if (errors.cnpj) {
      setErrors((prev) => ({ ...prev, cnpj: undefined }))
    }
  }

  const handleAplicarDadosCnpjDiagnostico = (
    dados: DadosCnpjConsulta,
    opcoes: CamposAplicacaoCnpj,
  ) => {
    setDadosCnpjConsultaDiag(dados)
    setFormData((prev) => {
      const atualizado = { ...prev }

      atualizado.cnpj = dados.cnpjFormatado || formatarCNPJ(dados.cnpj)

      if (opcoes.nomeEmpresa && dados.razaoSocial) {
        if (!opcoes.apenasVazios || !atualizado.empresa?.trim()) {
          atualizado.empresa = dados.razaoSocial
        }
      }

      if (opcoes.segmento && dados.cnaePrincipalCodigo) {
        if (!opcoes.apenasVazios || !atualizado.segmento) {
          atualizado.segmento = mapearCnaeParaSegmento(
            dados.cnaePrincipalCodigo,
            dados.cnaePrincipalDescricao,
          ) as SegmentoEmpresa
        }
      }

      if (opcoes.ufOrigem && dados.uf) {
        if (!opcoes.apenasVazios || !atualizado.ufOrigem) {
          atualizado.ufOrigem = dados.uf
        }
      }

      if (opcoes.cidade && dados.municipio) {
        if (!opcoes.apenasVazios || !atualizado.cidade) {
          const cid = mapearCidadeIss(dados.municipio, dados.uf)
          atualizado.cidade = cid.cidadeId
        }
      }

      if (opcoes.email && dados.email) {
        if (!opcoes.apenasVazios || !atualizado.email?.trim()) {
          atualizado.email = dados.email
        }
      }

      if (opcoes.telefone && dados.telefone) {
        if (!opcoes.apenasVazios || !atualizado.telefone?.trim()) {
          atualizado.telefone = formatPhoneBR(dados.telefone)
        }
      }

      return atualizado
    })

    setErrors((prev) => ({
      ...prev,
      cnpj: undefined,
      empresa: undefined,
      email: undefined,
      telefone: undefined,
    }))
  }

  const handleRbt12Change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^\d,.]/g, '')
    setRbt12Input(val)
    const num = parseMoeda(val)
    setFormData((prev) => ({ ...prev, rbt12: num }))
    if (errors.rbt12) setErrors((prev) => ({ ...prev, rbt12: undefined }))
  }

  const handleFolha12Change = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^\d,.]/g, '')
    setFolha12Input(val)
    const num = parseMoeda(val)
    const mensal = Math.round(num / 12)
    setFormData((prev) => ({ ...prev, folha12: num, folhaMensal: mensal }))
    setFolhaMensalInput(formatMoedaInput(mensal))
    if (errors.folha12) setErrors((prev) => ({ ...prev, folha12: undefined }))
  }

  const handleFolhaMensalChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^\d,.]/g, '')
    setFolhaMensalInput(val)
    const num = parseMoeda(val)
    const anual = num * 12
    setFormData((prev) => ({ ...prev, folhaMensal: num, folha12: anual }))
    setFolha12Input(formatMoedaInput(anual))
    if (errors.folhaMensal) setErrors((prev) => ({ ...prev, folhaMensal: undefined }))
    if (errors.folha12) setErrors((prev) => ({ ...prev, folha12: undefined }))
  }

  const handleDespesasCreditosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^\d,.]/g, '')
    setDespesasCreditosInput(val)
    const num = parseMoeda(val)
    setFormData((prev) => ({ ...prev, despesasCreditos: num }))
    if (errors.despesasCreditos) setErrors((prev) => ({ ...prev, despesasCreditos: undefined }))
  }

  const handleExportacaoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^\d,.]/g, '')
    setExportacaoInput(val)
    const num = parseFloat(val.replace(',', '.')) || 0
    const clamped = Math.min(100, Math.max(0, num))
    setFormData((prev) => ({ ...prev, percentualExportacao: clamped }))
    if (errors.percentualExportacao)
      setErrors((prev) => ({ ...prev, percentualExportacao: undefined }))
  }

  const handleMargemChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value.replace(/[^\d,.]/g, '')
    setMargemInput(val)
    const num = parseFloat(val.replace(',', '.')) || 0
    setFormData((prev) => ({ ...prev, margemLucro: num }))
    if (errors.margemLucro) setErrors((prev) => ({ ...prev, margemLucro: undefined }))
  }

  // Validação por etapa
  const validarEtapa = (step: number): boolean => {
    const newErrors: FormErrors = {}

    if (step === 1) {
      if (!formData.nome.trim()) newErrors.nome = 'Nome é obrigatório (mínimo 3 caracteres)'
      else if (formData.nome.trim().length < 3) newErrors.nome = 'Informe seu nome completo'

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
      if (!formData.email.trim()) newErrors.email = 'E-mail corporativo é obrigatório'
      else if (!emailRegex.test(formData.email.trim()))
        newErrors.email = 'Informe um e-mail válido (ex: seu.nome@empresa.com.br)'

      const digitsOnly = formData.telefone.replace(/\D/g, '')
      const cleanDigits = digitsOnly.startsWith('55') ? digitsOnly.slice(2) : digitsOnly
      if (!formData.telefone.trim()) newErrors.telefone = 'Telefone/WhatsApp é obrigatório'
      else if (cleanDigits.length < 10)
        newErrors.telefone = 'Informe um telefone válido com DDD (mínimo 10 dígitos)'

      if (!formData.empresa.trim()) newErrors.empresa = 'Nome da empresa é obrigatório'

      const cnpjDigits = limparCNPJ(formData.cnpj)
      if (!formData.cnpj.trim()) {
        newErrors.cnpj = 'Informe um CNPJ válido com 14 dígitos'
      } else if (cnpjDigits.length !== 14 || !validarCNPJ(formData.cnpj)) {
        newErrors.cnpj = 'Informe um CNPJ válido com 14 dígitos'
      }

      if (!formData.segmento) newErrors.segmento = 'Selecione o segmento principal de atuação'
    }

    if (step === 2) {
      if (formData.rbt12 <= 0) {
        newErrors.rbt12 = 'Informe a receita bruta dos últimos 12 meses (valor maior que zero)'
      }
    }

    if (step === 3) {
      if (formData.folha12 < 0 || formData.folhaMensal < 0) {
        newErrors.folha12 =
          'A folha não pode ser negativa (use 0 se não houver funcionários/pró-labore)'
      }
      if (formData.folha12 > formData.rbt12 * 1.5 && formData.rbt12 > 0) {
        newErrors.folha12 =
          'Atenção: a folha anual informada supera 150% do faturamento bruto. Verifique se o valor está correto.'
      }
    }

    if (step === 4) {
      if (formData.margemLucro < 0 || formData.margemLucro > 100) {
        newErrors.margemLucro = 'A margem de lucro estimada deve ficar entre 0% e 100%'
      }
      if (formData.despesasCreditos < 0) {
        newErrors.despesasCreditos = 'Despesas não podem ser negativas'
      }
      if (formData.percentualExportacao < 0 || formData.percentualExportacao > 100) {
        newErrors.percentualExportacao = 'O percentual de exportação deve ficar entre 0% e 100%'
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const avancarEtapa = async () => {
    if (!validarEtapa(etapa)) {
      const wizardContainer = document.getElementById('wizard-diagnostico-container')
      if (wizardContainer) {
        wizardContainer.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
      return
    }

    if (etapa < 4) {
      setEtapa((prev) => prev + 1)
      const wizardContainer = document.getElementById('wizard-diagnostico-container')
      if (wizardContainer) {
        wizardContainer.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    } else {
      // Bloqueio freemium: cliente gratuito só consegue fazer 1 diagnóstico
      if (!podeDiagnosticar) {
        setPaywallMotivo('diagnostico')
        setPaywallModalOpen(true)
        return
      }

      // Finalizar wizard: calcular diagnóstico e persistir no PocketBase
      setIsCalculando(true)
      try {
        const diagResult = executarDiagnosticoTributario({
          segmento: formData.segmento,
          rbt12: formData.rbt12,
          folha12: formData.folha12,
          folhaMensal: formData.folhaMensal,
          despesasCreditosMensais: formData.despesasCreditos,
          percentualExportacao: formData.percentualExportacao,
          ufOrigem: formData.ufOrigem,
          margemLucro: formData.margemLucro,
          funcionarios: formData.funcionarios,
          emissaoNf: formData.emissaoNf,
          atividadeMista: formData.atividadeMista,
          regimeAtual: formData.regimeAtual,
          cidade: formData.cidade,
          anoBase: formData.anoBase,
        })

        // Persistir na coleção 'diagnosticos' incluindo novos campos da Reforma Tributária e vinculação de user_id e cliente_id
        try {
          const authUserId = pb.authStore.record?.id || undefined
          await createDiagnostico({
            user_id: authUserId,
            cliente_id: clienteAtivoId || undefined,
            tipo_diagnostico: 'enquadramento',
            nome: formData.nome.trim(),
            email: formData.email.trim().toLowerCase(),
            telefone: formData.telefone.trim(),
            empresa: formData.empresa.trim(),
            cnpj: formData.cnpj.trim(),
            cidade: diagResult.cidade,
            aliquota_iss: diagResult.aliquotaISS,
            segmento: formData.segmento,
            rbt12: formData.rbt12,
            folha12: formData.folha12,
            margem_lucro: formData.margemLucro,
            regime_recomendado: diagResult.novoSistema.regimeRecomendado,
            carga_simples: diagResult.simples.cargaAnual,
            carga_presumido: diagResult.presumido.cargaAnual,
            carga_real: diagResult.real.cargaAnual,
            economia_anual: diagResult.novoSistema.economiaAnual,
            // Novos campos Reforma Tributária & Operacionais
            ano_base: formData.anoBase,
            sistema_recomendado_atual: diagResult.regimeRecomendado,
            sistema_recomendado_novo: diagResult.novoSistema.regimeRecomendado,
            carga_simples_novo: diagResult.novoSistema.simples.cargaAnual,
            carga_presumido_novo: diagResult.novoSistema.presumido.cargaAnual,
            carga_real_novo: diagResult.novoSistema.real.cargaAnual,
            economia_anual_novo: diagResult.novoSistema.economiaAnual,
            folha_pagamento: formData.folhaMensal,
            despesas_creditos: formData.despesasCreditos,
            percentual_exportacao: formData.percentualExportacao,
            uf_origem: formData.ufOrigem,
            aliquota_icms: obterAliquotaIcmsUf(formData.ufOrigem),
            detalhes_reforma_json: {
              anoBase: formData.anoBase,
              explicacaoTransicao: diagResult.novoSistema.explicacaoTransicao,
              projecaoAnos: diagResult.novoSistema.projecaoAnos,
              rankingNovo: diagResult.novoSistema.ranking,
            },
            funcionarios: formData.funcionarios,
            emissao_nf: formData.emissaoNf,
            atividade_mista: formData.atividadeMista,
            regime_atual: formData.regimeAtual,
            ranking_json: diagResult.ranking.map((item) => ({
              posicao: item.posicao,
              regime: item.regime,
              cargaAnual: item.cargaAnual,
              aliquotaEfetiva: item.aliquotaEfetiva,
              elegivel: item.elegivel,
              diferencaValor: item.diferencaValor,
              diferencaPercent: item.diferencaPercent,
            })),
            configuracoes_diagnostico_json: {
              regime_atual: formData.regimeAtual,
              segmento: formData.segmento,
              atividade_mista: formData.atividadeMista,
              ano_base_transicao: formData.anoBase,
              uf_origem: formData.ufOrigem,
              cidade: formData.cidade,
              funcionarios: formData.funcionarios,
              emissao_nf: formData.emissaoNf,
              cnpj: formData.cnpj,
              razao_social: formData.empresa,
              nome_contato: formData.nome,
            },
          })

          // Registra o uso no backend/localStorage e atualiza contexto
          await registrarDiagnosticoUsado(authUserId)
          await recarregarUsuario()

          if (clienteAtivoId) {
            const perfilSalvo = carregarDadosEmpresa()
            await registrarSnapshotSeClienteAtivo(
              clienteAtivoId,
              clienteAtivo?.nome,
              perfilSalvo,
              'Enquadramento Completo finalizado',
            )
          }
        } catch (dbErr) {
          console.error('Aviso: diagnóstico gerado, mas falha ao salvar no banco:', dbErr)
        }

        setResultado(diagResult)
        setAnoSimulacao(formData.anoBase)
        setEtapa(5)
        setSucessoTrilhaAberto(true)

        // Ao concluir a análise, reverte os dados locais modificados do formulário para os dados do cadastro do cliente
        if (temDivergenciaDiagnostico) {
          handleRestaurarDadosDiagnostico()
        }
        const wizardContainer = document.getElementById('wizard-diagnostico-container')
        if (wizardContainer) {
          wizardContainer.scrollIntoView({ behavior: 'smooth', block: 'start' })
        } else {
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }
      } catch (err) {
        console.error('Erro ao calcular diagnóstico:', err)
      } finally {
        setIsCalculando(false)
      }
    }
  }

  const voltarEtapa = () => {
    if (etapa > 1) {
      setEtapa((prev) => prev - 1)
      const wizardContainer = document.getElementById('wizard-diagnostico-container')
      if (wizardContainer) {
        wizardContainer.scrollIntoView({ behavior: 'smooth', block: 'start' })
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' })
      }
    }
  }

  // ---------- PASSO 0: seleção de módulos antes de rodar o diagnóstico ----------
  // MESMA FONTE da aba "Relatório Completo" do relatório consolidado: localStorage
  // (lerModulosSelecionados/salvarModulosSelecionados). O diagnóstico só roda
  // depois de o usuário confirmar a seleção; se ele não escolher nada, todos os
  // módulos ficam marcados por padrão.
  const [modulosPasso0, setModulosPasso0] = useState<IdModuloPasso0[]>(() =>
    lerModulosSelecionados(),
  )
  const [passo0Confirmado, setPasso0Confirmado] = useState(false)

  const aoAlternarModuloPasso0 = (id: IdModuloPasso0, marcado: boolean) => {
    setModulosPasso0((atual) => {
      if (marcado) return atual.includes(id) ? atual : [...atual, id]
      const novo = atual.filter((x) => x !== id)
      return novo.length === 0 ? atual : novo // nunca ficar sem nenhum módulo
    })
  }
  const aoConfirmarPasso0 = () => {
    salvarModulosSelecionados(modulosPasso0)
    setPasso0Confirmado(true)
    const wizardContainer = document.getElementById('wizard-diagnostico-container')
    if (wizardContainer) {
      wizardContainer.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const reiniciarDiagnostico = () => {
    setResultado(null)
    setEtapa(1)
    setLeadEnviado(false)
    // Nova rodada: volta a perguntar os módulos (Passo 0) antes de rodar.
    setPasso0Confirmado(false)
    const wizardContainer = document.getElementById('wizard-diagnostico-container')
    if (wizardContainer) {
      wizardContainer.scrollIntoView({ behavior: 'smooth', block: 'start' })
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  // Falar com especialista: cria um lead na coleção 'leads' citando o diagnóstico
  const handleFalarEspecialista = async () => {
    if (!resultado) return
    setIsLeadSubmitting(true)
    try {
      const mensagemPreenchida = `Solicitei diagnóstico tributário no simulador.
Empresa: ${formData.empresa} (CNPJ: ${formData.cnpj || 'Não informado'}) (${formData.segmento})
Cidade/UF: ${resultado.cidade} (ISS: ${resultado.aliquotaISS}%)
Regime Atual: ${formData.regimeAtual}
Porte: ${formData.funcionarios}
Emissão de NF: ${formData.emissaoNf}
Operação Mista: ${formData.atividadeMista ? 'Sim (Comércio + Serviço)' : 'Não'}
RBT12: R$ ${formData.rbt12.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
Folha 12m: R$ ${formData.folha12.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (Fator R: ${resultado.fatorR}%)
Margem Lucro: ${formData.margemLucro}%
Regime recomendado: ${resultado.regimeRecomendado} ${resultado.empateTecnico ? `(Empate técnico com ${resultado.regimeEmpatado})` : ''}
Economia estimada: R$ ${resultado.economiaAnual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/ano.`

      let leadFuncionario = '1–5'
      if (formData.funcionarios.includes('6 a 15')) leadFuncionario = '6–20'
      else if (formData.funcionarios.includes('16 a 50')) leadFuncionario = '21–50'
      else if (formData.funcionarios.includes('Mais de 50')) leadFuncionario = '51–200'

      await createLead({
        nome: formData.nome.trim(),
        email: formData.email.trim().toLowerCase(),
        telefone: formData.telefone.trim(),
        empresa: formData.empresa.trim(),
        segmento: formData.segmento,
        funcionarios: leadFuncionario as any,
        mensagem: mensagemPreenchida,
      })

      setLeadEnviado(true)
      setIsEspecialistaModalOpen(true)
    } catch (err) {
      console.error('Erro ao gravar lead do diagnóstico:', err)
      setIsEspecialistaModalOpen(true)
    } finally {
      setIsLeadSubmitting(false)
    }
  }

  // Atalhos rápidos para faturamento e folha
  const preencherPreset = (rbt: number, folha: number, margem: number) => {
    const mensal = Math.round(folha / 12)
    setFormData((prev) => ({
      ...prev,
      rbt12: rbt,
      folha12: folha,
      folhaMensal: mensal,
      margemLucro: margem,
    }))
    setRbt12Input(formatMoedaInput(rbt))
    setFolha12Input(formatMoedaInput(folha))
    setFolhaMensalInput(formatMoedaInput(mensal))
    setMargemInput(margem.toString())
  }

  // Calcular proporções para o gráfico de barras comparativo
  const maxCarga = resultado
    ? Math.max(
        resultado.simples.elegivel ? resultado.simples.cargaAnual : 0,
        resultado.presumido.elegivel ? resultado.presumido.cargaAnual : 0,
        resultado.real.cargaAnual,
        1,
      )
    : 1

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased pt-20 sm:pt-24 pb-20">
      {/* SELETOR CLIENTE ATIVO NO TOPO DO DIAGNÓSTICO */}
      <div className="bg-[#07132B] border-b border-[#D4AF37]/20 py-2.5 px-4 sm:px-6">
        <div className="max-w-[1000px] mx-auto">
          <SeletorClienteAtivo labelCustomizado="Carteira • Cliente Ativo no Diagnóstico:" />
        </div>
      </div>

      {/* TRILHA DE NAVEGAÇÃO DOS 4 DIAGNÓSTICOS */}
      <TrilhaDiagnosticoNav
        paginaAtual="enquadramento"
        nomeEmpresa={formData.empresa}
        temDadosSalvos={temPerfilSalvo}
        onRestaurarDados={restaurarDadosDaEmpresaNoDiagnostico}
      />

      {/* HERO SECTION DA FERRAMENTA */}
      <section className="relative py-12 md:py-16 bg-gradient-to-r from-[#0A1A13] via-[#0D2A1C] to-[#145A32] text-white border-b border-white/10 overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-5 bg-[radial-gradient(#2ECC71_1px,transparent_1px)] [background-size:24px_24px]"
          aria-hidden="true"
        />
        <div className="absolute top-1/2 right-10 w-80 h-80 bg-[#2ECC71]/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative max-w-[1100px] mx-auto px-4 sm:px-6 text-center">
          <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#2ECC71]/40 bg-[#145A32]/60 text-xs sm:text-sm font-medium text-emerald-300 backdrop-blur-md">
              <Sparkles className="w-4 h-4 text-[#2ECC71]" />
              <span>Simulador Tributário 2025 • Inteligência Fiscal</span>
            </div>
            <FreemiumBadge tipo="diagnostico" />
          </div>

          <h1 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight text-white mb-4">
            Diagnóstico de Enquadramento{' '}
            <span className="text-[#2ECC71] underline decoration-[#2ECC71]/30 underline-offset-4">
              Tributário
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Descubra em menos de 2 minutos se o <strong>Simples Nacional</strong>,{' '}
            <strong>Lucro Presumido</strong> ou <strong>Lucro Real</strong> é a opção que gera maior
            economia líquida e segurança fiscal para a sua empresa.
          </p>
        </div>
      </section>
      {/* CONTAINER PRINCIPAL DO WIZARD / RESULTADO */}
      <div
        id="wizard-diagnostico-container"
        className="max-w-[1000px] mx-auto px-4 sm:px-6 -mt-6 scroll-mt-28"
      >
        {/* ========================================================= */}
        {/* PASSO 0: ESCOLHA DOS MÓDULOS (antes das etapas)          */}
        {/* Mesmo estado da aba "Relatório Completo" — localStorage. */}
        {/* ========================================================= */}
        {!passo0Confirmado && (
          <div className="mb-6">
            <Passo0SelecaoModulos
              modulos={modulosPasso0}
              aoAlternar={aoAlternarModuloPasso0}
              aoConfirmar={aoConfirmarPasso0}
            />
            <p className="text-[11px] text-slate-400 text-center mt-2">
              Padrão: todos os módulos marcados. Desmarque o que não deve entrar nesta rodada — as
              seções correspondentes do Relatório Completo 360° aparecem como “não
              incluído/pendente”.
            </p>
          </div>
        )}

        {/* BARRA DE CONSUMO FREEMIUM NO TOPO DO WIZARD */}
        {passo0Confirmado && etapa <= 4 && (
          <FreemiumBadge tipo="diagnostico" variante="barra" className="mb-4 shadow-sm" />
        )}

        {/* AVISO DE DADOS DA EMPRESA INTEGRADOS (quando etapa <= 4) */}
        {passo0Confirmado && etapa <= 4 && (
          <div className="mb-4 bg-white border border-[#D4AF37]/40 rounded-2xl px-4 py-3 sm:px-5 sm:py-3.5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs min-h-[auto]">
            <div className="flex items-center gap-3 py-1">
              <div className="w-9 h-9 rounded-lg bg-[#07132B] text-[#D4AF37] flex items-center justify-center shrink-0">
                <Building2 className="w-4 h-4" />
              </div>
              <div className="py-2 min-w-0">
                <span className="font-bold text-[#07132B] block text-xs sm:text-sm leading-relaxed sm:leading-6">
                  {temPerfilSalvo
                    ? 'Formulário pré-preenchido com seus Dados da Empresa'
                    : 'Usando valores padrão da plataforma Contabilidade 5.0'}
                </span>
                <span className="text-slate-500 text-[11px] sm:text-xs leading-relaxed block mt-0.5">
                  {temPerfilSalvo
                    ? 'As alterações feitas neste wizard valem apenas para este diagnóstico.'
                    : 'Cadastre sua empresa uma única vez para preencher todos os módulos automaticamente.'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
              {temPerfilSalvo && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={restaurarDadosDaEmpresaNoDiagnostico}
                  className="h-8 text-xs border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold gap-1.5"
                  title="Restaura os valores do perfil global de Dados da Empresa"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#07132B]" />
                  Restaurar dados da empresa
                </Button>
              )}
              <Link
                to="/dados-empresa"
                className="inline-flex items-center gap-1 text-xs font-bold text-[#07132B] hover:text-[#D4AF37] underline py-1"
              >
                {temPerfilSalvo ? 'Ver perfil cadastrado →' : 'Preencher Dados da Empresa →'}
              </Link>
            </div>
          </div>
        )}

        {/* BARRA DE PROGRESSO DO WIZARD (se etapa <= 4) */}
        {passo0Confirmado && etapa <= 4 && (
          <div className="bg-white rounded-2xl p-6 sm:p-7 shadow-lg border border-slate-200 mb-8">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs uppercase tracking-wider font-bold text-[#145A32] flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2ECC71] animate-pulse" />
                Etapa {etapa} de 4
              </span>
              <span className="text-xs font-semibold text-slate-500">
                {etapa === 1 && 'Sobre a Empresa'}
                {etapa === 2 && 'Faturamento Anual (RBT12)'}
                {etapa === 3 && 'Folha de Pagamento (Fator R)'}
                {etapa === 4 && 'Rentabilidade e Margem'}
              </span>
            </div>

            {/* Barra linear */}
            <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
              <div
                className="bg-gradient-to-r from-[#145A32] to-[#2ECC71] h-full transition-all duration-500 rounded-full"
                style={{ width: `${(etapa / 4) * 100}%` }}
              />
            </div>

            {/* Marcadores das 4 etapas */}
            <div className="grid grid-cols-4 gap-2 mt-4 text-center">
              {[
                { n: 1, label: 'Empresa', icon: Building2 },
                { n: 2, label: 'Faturamento', icon: DollarSign },
                { n: 3, label: 'Folha 12m', icon: Users2 },
                { n: 4, label: 'Margem', icon: Percent },
              ].map((step) => {
                const IconComp = step.icon
                const isActive = etapa === step.n
                const isDone = etapa > step.n
                return (
                  <div key={step.n} className="flex flex-col items-center">
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors ${
                        isDone
                          ? 'bg-[#2ECC71] text-[#0A1A13]'
                          : isActive
                            ? 'bg-[#145A32] text-white ring-4 ring-[#2ECC71]/20'
                            : 'bg-slate-100 text-slate-400'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 stroke-[2.5]" />
                      ) : (
                        <IconComp className="w-4 h-4" />
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-medium mt-1.5 hidden sm:block ${
                        isActive
                          ? 'text-slate-900 font-bold'
                          : isDone
                            ? 'text-[#145A32]'
                            : 'text-slate-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ETAPA 1: SOBRE A EMPRESA */}
        {/* ========================================================= */}
        {passo0Confirmado && etapa === 1 && (
          <div className="space-y-6">
            <BannerIdentificacaoEmpresaBloqueada
              origemModulo="diagnostico"
              dadosAtuais={{
                nomeEmpresa: formData.empresa,
                cnpj: formData.cnpj,
                cidade: formData.cidade,
                uf: formData.ufOrigem,
                email: formData.email,
                telefone: formData.telefone,
                contato: formData.nome,
              }}
              onDadosAtualizados={(dadosNovos) => {
                setFormData((prev) => ({
                  ...prev,
                  empresa: dadosNovos.nomeEmpresa || prev.empresa,
                  cnpj: dadosNovos.cnpj || prev.cnpj,
                  nome: dadosNovos.nomeContato || prev.nome,
                  email: dadosNovos.email || prev.email,
                  telefone: dadosNovos.telefone || prev.telefone,
                  ufOrigem: dadosNovos.ufOrigem || prev.ufOrigem,
                  cidade: dadosNovos.cidade || prev.cidade,
                  segmento: (dadosNovos.segmento as SegmentoEmpresa) || prev.segmento,
                  regimeAtual: dadosNovos.regimeAtual || prev.regimeAtual,
                  funcionarios: dadosNovos.funcionarios || prev.funcionarios,
                  emissaoNf: dadosNovos.emissaoNf || prev.emissaoNf,
                }))
              }}
            />

            <div className="bg-white rounded-[24px] p-6 sm:p-10 shadow-xl border border-slate-200">
              <div className="mb-8 space-y-3">
                {temDivergenciaDiagnostico && (
                  <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-wrap items-center justify-between gap-3 text-xs shadow-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                      <span className="font-medium text-slate-700">
                        Dados alterados manualmente apenas neste módulo. Deseja restaurar os dados
                        originais do cadastro do cliente?
                      </span>
                    </div>
                    <BotaoRetornarDadosIniciais
                      onClick={handleRestaurarDadosDiagnostico}
                      rotulo="Retornar aos dados iniciais"
                      className="h-8 text-xs font-semibold bg-white text-slate-800 border-amber-300 hover:bg-amber-50 shadow-xs"
                    />
                  </div>
                )}
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs font-semibold text-[#145A32] uppercase tracking-wider block">
                    Passo 1 • Identificação
                  </span>
                  <BadgeOrigemPropagada origem="configuracoes" />
                </div>
                <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                  Conte-nos sobre a sua empresa
                </h2>
                <p className="text-slate-600 text-sm mt-1">
                  Os dados de contato e localização são sincronizados a partir das Configurações do
                  Diagnóstico e da Calculadora IBS/CBS.
                </p>
              </div>

              <div className="space-y-5">
                {/* Nome do Contato */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Seu Nome Completo *
                    </label>
                    {isEmpresario && (
                      <span className="text-[10px] font-bold text-slate-500 uppercase bg-slate-100 px-1.5 py-0.5 rounded">
                        Somente Leitura
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={formData.nome}
                    onChange={(e) => {
                      setFormData((prev) => ({ ...prev, nome: e.target.value }))
                      if (errors.nome) setErrors((prev) => ({ ...prev, nome: undefined }))
                    }}
                    placeholder="Ex: Carlos Eduardo Silva"
                    disabled={isEmpresario}
                    readOnly={isEmpresario}
                    className={`w-full px-4 py-3 rounded-xl border text-sm ${
                      isEmpresario
                        ? 'bg-slate-100/90 text-slate-700 cursor-not-allowed select-none border-slate-200'
                        : errors.nome
                          ? 'border-red-400 bg-red-50/30 text-slate-900 input-focus-ring'
                          : 'border-slate-200 text-slate-900 bg-slate-50/50 input-focus-ring'
                    }`}
                  />
                  {errors.nome && (
                    <p className="mt-1 text-xs text-red-600 font-medium">{errors.nome}</p>
                  )}
                </div>

                {/* Razão Social / Nome da Empresa e CNPJ da Empresa */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    {isEmpresario ? (
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                            CNPJ da Empresa *
                          </label>
                          <span className="text-[10px] font-bold text-slate-500 uppercase bg-slate-100 px-1.5 py-0.5 rounded">
                            Somente Leitura
                          </span>
                        </div>
                        <input
                          type="text"
                          value={formData.cnpj}
                          readOnly
                          disabled
                          className="w-full px-4 py-3 rounded-xl border text-sm font-mono bg-slate-100/90 text-slate-700 cursor-not-allowed select-none border-slate-200"
                        />
                      </div>
                    ) : (
                      <CampoBuscaCnpj
                        id="cnpjEmpresaDiagnostico"
                        valor={formData.cnpj}
                        onChangeValor={(novoCnpjFormatado) => {
                          setFormData((prev) => ({ ...prev, cnpj: novoCnpjFormatado }))
                          if (errors.cnpj) setErrors((prev) => ({ ...prev, cnpj: undefined }))
                        }}
                        erro={errors.cnpj}
                        valoresAtuaisFormulario={{
                          nomeEmpresa: formData.empresa,
                          segmento: formData.segmento,
                          ufOrigem: formData.ufOrigem,
                          cidade: formData.cidade,
                          email: formData.email,
                          telefone: formData.telefone,
                        }}
                        aoAplicarDadosCnpj={handleAplicarDadosCnpjDiagnostico}
                        label="CNPJ da Empresa"
                        obrigatorio
                      />
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Nome da Empresa / Razão Social *
                      </label>
                      {dadosCnpjConsultaDiag?.fonte && (
                        <BadgeProvenienciaCnpj
                          fonte={dadosCnpjConsultaDiag.fonte}
                          consultadoEm={dadosCnpjConsultaDiag.consultadoEm}
                        />
                      )}
                      {isEmpresario && !dadosCnpjConsultaDiag?.fonte && (
                        <span className="text-[10px] font-bold text-slate-500 uppercase bg-slate-100 px-1.5 py-0.5 rounded">
                          Somente Leitura
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={formData.empresa}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, empresa: e.target.value }))
                        if (errors.empresa) setErrors((prev) => ({ ...prev, empresa: undefined }))
                      }}
                      placeholder="Ex: Inova Tecnologia & Consultoria Ltda"
                      disabled={isEmpresario}
                      readOnly={isEmpresario}
                      className={`w-full px-4 py-3 rounded-xl border text-sm ${
                        isEmpresario
                          ? 'bg-slate-100/90 text-slate-700 cursor-not-allowed select-none border-slate-200'
                          : errors.empresa
                            ? 'border-red-400 bg-red-50/30 text-slate-900 input-focus-ring'
                            : 'border-slate-200 text-slate-900 bg-slate-50/50 input-focus-ring'
                      }`}
                    />
                    {errors.empresa && (
                      <p className="mt-1 text-xs text-red-600 font-medium">{errors.empresa}</p>
                    )}
                    {!errors.empresa && (
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        Razão social ou nome fantasia da empresa analisada.
                      </span>
                    )}
                  </div>
                </div>

                {/* UF de Origem (ICMS) e Cidade / UF (ISS) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Seletor UF de Origem */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        UF de Origem (ICMS Estadual) *
                      </label>
                      <span className="text-[11px] font-bold text-[#145A32] bg-emerald-100/70 px-2 py-0.5 rounded-md border border-emerald-300/60">
                        ICMS: {obterAliquotaIcmsUf(formData.ufOrigem).toFixed(1)}%
                      </span>
                    </div>
                    <select
                      value={formData.ufOrigem}
                      onChange={(e) => {
                        const novaUf = e.target.value
                        setFormData((prev) => {
                          const cidadeAtual = CIDADES_ISS_MAPA.find((cid) => cid.id === prev.cidade)
                          const cidadeValida =
                            cidadeAtual && (cidadeAtual.uf === novaUf || cidadeAtual.id === 'outra')
                          return {
                            ...prev,
                            ufOrigem: novaUf,
                            cidade: cidadeValida ? prev.cidade : 'outra',
                          }
                        })
                      }}
                      disabled={isEmpresario}
                      className={`w-full px-4 py-3 rounded-xl border border-slate-200 text-sm ${
                        isEmpresario
                          ? 'bg-slate-100/90 text-slate-700 cursor-not-allowed select-none'
                          : 'text-slate-900 bg-slate-50/50 input-focus-ring'
                      }`}
                    >
                      {LISTA_UFS_ICMS.map((ufItem) => (
                        <option key={ufItem.uf} value={ufItem.uf}>
                          {ufItem.uf} — {ufItem.nome} ({ufItem.aliquotaInternaPadrao.toFixed(1)}%
                          ICMS)
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Define a alíquota interna padrão de ICMS estadual sobre comércio e indústria.
                    </p>
                  </div>

                  {/* Seletor Cidade/ISS */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Cidade / UF (Alíquota de ISS) *
                      </label>
                      <span className="text-[11px] font-bold text-[#145A32] bg-emerald-100/70 px-2 py-0.5 rounded-md border border-emerald-300/60">
                        ISS: {obterAliquotaISS(formData.cidade).aliquota.toFixed(1)}%
                      </span>
                    </div>
                    <select
                      value={formData.cidade}
                      onChange={(e) => setFormData((prev) => ({ ...prev, cidade: e.target.value }))}
                      disabled={isEmpresario}
                      className={`w-full px-4 py-3 rounded-xl border border-slate-200 text-sm ${
                        isEmpresario
                          ? 'bg-slate-100/90 text-slate-700 cursor-not-allowed select-none'
                          : 'text-slate-900 bg-slate-50/50 input-focus-ring'
                      }`}
                    >
                      {CIDADES_ISS_MAPA.filter(
                        (cid) => cid.uf === formData.ufOrigem || cid.id === 'outra',
                      ).map((cid) => (
                        <option key={cid.id} value={cid.id}>
                          {cid.descricao || `${cid.nome}/${cid.uf} (${cid.aliquota.toFixed(1)}%)`}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Define o ISS municipal aplicado aos cálculos de serviços e transporte.
                    </p>
                  </div>
                </div>

                {/* Box explicativo UF & ICMS */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
                  <Info className="w-4 h-4 text-[#145A32] shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <strong>Impacto no cálculo:</strong> A UF de origem determina o ICMS no sistema
                    atual (Lucro Presumido e Real) e serve de base para calibrar a substituição
                    gradual pelo IBS durante a transição 2029–2032.
                  </p>
                </div>

                {/* Segmento de Atuação (Grade responsiva com 10 opções + Busca CNAE) */}
                <div className="space-y-3.5">
                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <CampoBuscaCnae
                      id="cnaeEmpresaDiagnostico"
                      valorCnaeCodigo={dadosCnaeConsultaDiag?.codigoFormatado || ''}
                      valorCnaeDescricao={dadosCnaeConsultaDiag?.descricao || ''}
                      valoresAtuaisFormulario={{
                        cnaeCodigo: dadosCnaeConsultaDiag?.codigoFormatado || '',
                        cnaeDescricao: dadosCnaeConsultaDiag?.descricao || '',
                        segmento: formData.segmento,
                      }}
                      aoAplicarDadosCnae={handleAplicarDadosCnaeDiagnostico}
                      label="Busca Externa de CNAE (Subclasse / Atividade)"
                      placeholder="Digite o código (ex: 6201-5/01) ou atividade (ex: desenvolvimento de software)"
                    />
                    {dadosCnaeConsultaDiag?.fonte && (
                      <div className="mt-2.5 pt-2 border-t border-slate-200/60 flex items-center justify-between flex-wrap gap-2 text-xs">
                        <span className="text-slate-600 font-medium">
                          CNAE oficial selecionado:{' '}
                          <strong className="font-mono text-slate-800">
                            {dadosCnaeConsultaDiag.codigoFormatado}
                          </strong>{' '}
                          — {dadosCnaeConsultaDiag.descricao}
                        </span>
                        <BadgeProvenienciaCnae
                          fonte={dadosCnaeConsultaDiag.fonte}
                          consultadoEm={dadosCnaeConsultaDiag.consultadoEm}
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Segmento Principal de Atividade *
                      </label>
                      {dadosCnaeConsultaDiag?.fonte && (
                        <BadgeProvenienciaCnae
                          fonte={dadosCnaeConsultaDiag.fonte}
                          consultadoEm={dadosCnaeConsultaDiag.consultadoEm}
                        />
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400">Selecione 1 das 10 opções</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {[
                      {
                        id: 'Comércio' as SegmentoEmpresa,
                        icon: ShoppingCart,
                        desc: 'Varejo e atacado de mercadorias (Anexo I / ICMS)',
                      },
                      {
                        id: 'Serviços' as SegmentoEmpresa,
                        icon: Briefcase,
                        desc: 'Prestação de serviços e consultoria (ISS / Fator R)',
                      },
                      {
                        id: 'Indústria' as SegmentoEmpresa,
                        icon: Factory,
                        desc: 'Fabricação e transformação fabril (Anexo II / ICMS)',
                      },
                      {
                        id: 'Saúde' as SegmentoEmpresa,
                        icon: HeartPulse,
                        desc: 'Clínicas, consultórios e laboratórios (ISS)',
                      },
                      {
                        id: 'Educação' as SegmentoEmpresa,
                        icon: GraduationCap,
                        desc: 'Escolas, faculdades e cursos livres (ISS)',
                      },
                      {
                        id: 'Agro' as SegmentoEmpresa,
                        icon: Sprout,
                        desc: 'Produção rural e agronegócio (Base 8%)',
                      },
                      {
                        id: 'Transporte' as SegmentoEmpresa,
                        icon: Truck,
                        desc: 'Cargas e passageiros (Presunção 16% IRPJ)',
                      },
                      {
                        id: 'Tecnologia' as SegmentoEmpresa,
                        icon: Cpu,
                        desc: 'Software, SaaS e TI (ISS / Fator R)',
                      },
                      {
                        id: 'Construção Civil' as SegmentoEmpresa,
                        icon: Hammer,
                        desc: 'Obras, reformas e engenharia civil (ISS)',
                      },
                      {
                        id: 'Bares e Restaurantes' as SegmentoEmpresa,
                        icon: UtensilsCrossed,
                        desc: 'Alimentação e bebidas (Presunção 8% / ICMS)',
                      },
                    ].map((item) => {
                      const isSelected = formData.segmento === item.id
                      const IconComponent = item.icon
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, segmento: item.id }))}
                          className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'border-[#2ECC71] bg-emerald-50/70 ring-2 ring-[#2ECC71]/30 shadow-sm'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1.5">
                              <div
                                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                                  isSelected
                                    ? 'bg-[#2ECC71] text-[#0A1A13]'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                <IconComponent className="w-4 h-4" />
                              </div>
                              {isSelected && <CheckCircle2 className="w-4 h-4 text-[#2ECC71]" />}
                            </div>
                            <span
                              className={`font-heading font-bold text-xs sm:text-sm block leading-tight ${
                                isSelected ? 'text-[#145A32]' : 'text-slate-800'
                              }`}
                            >
                              {item.id}
                            </span>
                          </div>
                          <p className="text-[10px] text-slate-500 leading-snug mt-1.5">
                            {item.desc}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Contatos em 2 colunas */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        E-mail Corporativo *
                      </label>
                      {isEmpresario && (
                        <span className="text-[10px] font-bold text-slate-500 uppercase bg-slate-100 px-1.5 py-0.5 rounded">
                          Somente Leitura
                        </span>
                      )}
                    </div>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData((prev) => ({ ...prev, email: e.target.value }))
                        if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
                      }}
                      placeholder="carlos@empresa.com.br"
                      disabled={isEmpresario}
                      readOnly={isEmpresario}
                      className={`w-full px-4 py-3 rounded-xl border text-sm ${
                        isEmpresario
                          ? 'bg-slate-100/90 text-slate-700 cursor-not-allowed select-none border-slate-200'
                          : errors.email
                            ? 'border-red-400 bg-red-50/30 text-slate-900 input-focus-ring'
                            : 'border-slate-200 text-slate-900 bg-slate-50/50 input-focus-ring'
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1 text-xs text-red-600 font-medium">{errors.email}</p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                        Telefone / WhatsApp *
                      </label>
                      {isEmpresario && (
                        <span className="text-[10px] font-bold text-slate-500 uppercase bg-slate-100 px-1.5 py-0.5 rounded">
                          Somente Leitura
                        </span>
                      )}
                    </div>
                    <input
                      type="tel"
                      value={formData.telefone}
                      onChange={handlePhoneChange}
                      placeholder="+55 (11) 99999-9999"
                      disabled={isEmpresario}
                      readOnly={isEmpresario}
                      className={`w-full px-4 py-3 rounded-xl border text-sm ${
                        isEmpresario
                          ? 'bg-slate-100/90 text-slate-700 cursor-not-allowed select-none border-slate-200'
                          : errors.telefone
                            ? 'border-red-400 bg-red-50/30 text-slate-900 input-focus-ring'
                            : 'border-slate-200 text-slate-900 bg-slate-50/50 input-focus-ring'
                      }`}
                    />
                    {errors.telefone && (
                      <p className="mt-1 text-xs text-red-600 font-medium">{errors.telefone}</p>
                    )}
                  </div>
                </div>

                {/* Novos Campos Estruturados da Empresa */}
                <div className="pt-4 border-t border-slate-100 space-y-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-[#2ECC71]" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                      Perfil Operacional da Empresa
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Regime Atual */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                          Regime Tributário Atual
                        </label>
                        <span className="text-[11px] text-slate-400">Como tributa hoje</span>
                      </div>
                      <select
                        value={formData.regimeAtual}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, regimeAtual: e.target.value }))
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 bg-slate-50/50 input-focus-ring"
                      >
                        <option value="Simples Nacional">Simples Nacional</option>
                        <option value="Lucro Presumido">Lucro Presumido</option>
                        <option value="Lucro Real">Lucro Real</option>
                        <option value="MEI (Microempreendedor)">MEI (Microempreendedor)</option>
                        <option value="Nova empresa / Ainda não optante">
                          Nova empresa / Ainda não optante
                        </option>
                      </select>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Serve para compararmos o regime atual com a oportunidade identificada.
                      </p>
                    </div>

                    {/* Quantidade de funcionários */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                          Quadro de Colaboradores
                        </label>
                        <span className="text-[11px] text-slate-400">Equipe</span>
                      </div>
                      <select
                        value={formData.funcionarios}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, funcionarios: e.target.value }))
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 bg-slate-50/50 input-focus-ring"
                      >
                        <option value="Apenas sócios (sem funcionários)">
                          Apenas sócios (sem funcionários CLT)
                        </option>
                        <option value="1 a 5 funcionários">1 a 5 funcionários</option>
                        <option value="6 a 15 funcionários">6 a 15 funcionários</option>
                        <option value="16 a 50 funcionários">16 a 50 funcionários</option>
                        <option value="Mais de 50 funcionários">Mais de 50 funcionários</option>
                      </select>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Influencia o peso da CPP (contribuição patronal previdenciária de 20%).
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                    {/* Emissão de Nota Fiscal PF / PJ */}
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                          Perfil dos Clientes / Emissão de NF
                        </label>
                        <span className="text-[11px] text-slate-400">B2B ou B2C</span>
                      </div>
                      <select
                        value={formData.emissaoNf}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, emissaoNf: e.target.value }))
                        }
                        className="w-full px-4 py-3 rounded-xl border border-slate-200 text-sm text-slate-900 bg-slate-50/50 input-focus-ring"
                      >
                        <option value="Predominante para Pessoas Jurídicas (B2B)">
                          Predominante para Pessoas Jurídicas (B2B)
                        </option>
                        <option value="Predominante para Consumidor Final / PF (B2C)">
                          Predominante para Consumidor Final / PF (B2C)
                        </option>
                        <option value="Equilibrado (PF e PJ)">Equilibrado (PF e PJ)</option>
                      </select>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Clientes PJ costumam exigir créditos fiscais ou reter impostos na fonte.
                      </p>
                    </div>

                    {/* Operação mista de comércio e serviço */}
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
                        Atividade Mista (Comércio + Serviço)
                      </label>
                      <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50 hover:bg-slate-50 cursor-pointer transition-colors">
                        <input
                          type="checkbox"
                          checked={formData.atividadeMista}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, atividadeMista: e.target.checked }))
                          }
                          className="mt-1 w-4 h-4 rounded text-[#2ECC71] focus:ring-[#2ECC71] border-slate-300"
                        />
                        <div className="text-xs">
                          <span className="font-semibold text-slate-800 block">
                            Minha empresa fatura tanto venda de mercadorias quanto serviços
                          </span>
                          <span className="text-slate-500 text-[11px] block mt-0.5">
                            Ex: oficina mecânica que vende autopeças, empresa de TI que comercializa
                            equipamentos.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ações */}
              <div className="mt-8 pt-6 border-t border-slate-100 flex justify-end">
                <button
                  type="button"
                  onClick={avancarEtapa}
                  className="px-8 py-3.5 rounded-xl font-heading font-semibold text-sm text-[#0A1A13] bg-[#2ECC71] hover:bg-[#27AE60] shadow-[0_4px_14px_rgba(46,204,113,0.35)] hover:shadow-[0_6px_20px_rgba(46,204,113,0.5)] transition-all duration-200 hover:-translate-y-0.5 btn-press flex items-center gap-2"
                >
                  <span>Próximo: Faturamento</span>
                  <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ETAPA 2: FATURAMENTO (RBT12) */}
        {/* ========================================================= */}
        {passo0Confirmado && etapa === 2 && (
          <div className="bg-white rounded-[24px] p-6 sm:p-10 shadow-xl border border-slate-200">
            <div className="mb-8">
              <span className="text-xs font-semibold text-[#145A32] uppercase tracking-wider block mb-1">
                Passo 2 • Receita
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                Qual foi a Receita Bruta dos últimos 12 meses (RBT12)?
              </h2>
              <p className="text-slate-600 text-sm mt-1">
                A soma de todo o faturamento bruto faturado pela empresa nos últimos 12 meses
                consecutivos.
              </p>
            </div>

            <div className="space-y-6">
              {/* Box explicativo didático: o que é RBT12 */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-[#145A32] shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-[#145A32] block mb-0.5 font-bold">
                    O que é a RBT12?
                  </strong>
                  É a <strong>Receita Bruta Total acumulada nos últimos 12 meses</strong>. Esse é o
                  termômetro oficial usado pela Receita Federal para definir sua faixa de alíquota
                  no Simples Nacional e verificar se você respeita os limites legais de R$ 4,8
                  milhões (Simples) e R$ 78 milhões (Presumido).
                </div>
              </div>

              {/* Campo monetário de destaque */}
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Receita Bruta Acumulada em 12 Meses (R$) *
                  </label>
                  <span className="text-[11px] font-medium text-slate-400">
                    Total faturado no último ano
                  </span>
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-heading font-extrabold text-xl text-slate-400">
                    R$
                  </span>
                  <input
                    type="text"
                    value={rbt12Input}
                    onChange={handleRbt12Change}
                    placeholder="0,00"
                    className="w-full pl-14 pr-4 py-4 rounded-xl border border-slate-200 bg-white font-heading font-bold text-2xl sm:text-3xl text-slate-900 input-focus-ring"
                  />
                </div>
                {errors.rbt12 && (
                  <p className="mt-2 text-xs text-red-600 font-medium">{errors.rbt12}</p>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 pt-3 border-t border-slate-200/70">
                  <div className="flex items-center gap-2">
                    <Info className="w-4 h-4 text-[#145A32] shrink-0" />
                    <span>
                      Média mensal estimada:{' '}
                      <strong className="text-slate-900">
                        R${' '}
                        {(formData.rbt12 / 12).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                        /mês
                      </strong>
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-400">
                    {formData.rbt12 <= LIMITE_SIMPLES
                      ? `Faltam R$ ${(LIMITE_SIMPLES - formData.rbt12).toLocaleString('pt-BR')} para o teto do Simples`
                      : 'Acima do teto do Simples Nacional'}
                  </span>
                </div>
              </div>

              {/* Botões de presets rápidos */}
              <div>
                <span className="text-xs text-slate-500 font-medium block mb-2">
                  Exemplos comuns de faturamento anual:
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { label: 'R$ 180 mil', rbt: 180000, folha: 36000, margem: 30 },
                    { label: 'R$ 600 mil', rbt: 600000, folha: 120000, margem: 25 },
                    { label: 'R$ 1,8 milhão', rbt: 1800000, folha: 450000, margem: 20 },
                    { label: 'R$ 5,5 milhões', rbt: 5500000, folha: 1100000, margem: 15 },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => preencherPreset(p.rbt, p.folha, p.margem)}
                      className="px-3 py-2 rounded-xl border border-slate-200 hover:border-[#2ECC71] bg-white hover:bg-emerald-50 text-xs font-semibold text-slate-700 hover:text-[#145A32] transition-colors text-center"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* SELETOR DE ANO-BASE DA REFORMA TRIBUTÁRIA (NOVA PERGUNTA) */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-emerald-50/90 to-teal-50/90 border-2 border-[#2ECC71]/40">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#145A32] text-white">
                        Novo Código Tributário
                      </span>
                      <span className="text-xs font-bold text-slate-700">
                        EC 132/2023 · LC 214/2025
                      </span>
                    </div>
                    <label className="block text-sm font-heading font-extrabold text-slate-900 mt-1">
                      Ano-base para a Simulação da Transição Fiscais (2026 a 2040) *
                    </label>
                  </div>
                  <span className="text-xs font-bold text-[#145A32] bg-white px-3 py-1 rounded-full border border-emerald-300 shrink-0 self-start sm:self-auto">
                    Ano selecionado: {formData.anoBase}
                  </span>
                </div>

                <p className="text-xs text-slate-600 mb-3 leading-relaxed">
                  Escolha o ano de referência para calcular o impacto da substituição de
                  PIS/COFINS/ICMS/ISS por <strong>CBS (federal)</strong> e{' '}
                  <strong>IBS (estadual/municipal)</strong>.
                </p>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 sm:gap-2">
                  {ANOS_SIMULACAO_DISPONIVEIS.map((ano) => {
                    const isSelected = formData.anoBase === ano
                    return (
                      <button
                        key={ano}
                        type="button"
                        onClick={() => setFormData((prev) => ({ ...prev, anoBase: ano }))}
                        className={`py-2.5 px-2 rounded-xl text-center font-heading font-bold text-xs sm:text-sm transition-all ${
                          isSelected
                            ? 'bg-[#145A32] text-white shadow-md ring-2 ring-[#2ECC71] scale-105'
                            : 'bg-white hover:bg-emerald-50/80 text-slate-700 border border-slate-200'
                        }`}
                      >
                        <div>{ano}</div>
                        <div
                          className={`text-[9px] font-normal mt-0.5 truncate ${isSelected ? 'text-emerald-200' : 'text-slate-400'}`}
                        >
                          {ano === 2026 && 'Teste 0,9%'}
                          {ano === 2027 && 'CBS Plena'}
                          {ano === 2028 && 'CBS Trans.'}
                          {ano === 2029 && 'IBS 10%'}
                          {ano === 2030 && 'IBS 20%'}
                          {ano === 2031 && 'IBS 30%'}
                          {ano === 2032 && 'IBS 40%'}
                          {ano === 2033 && 'IBS Pleno'}
                          {ano >= 2034 && 'Definitivo'}
                        </div>
                      </button>
                    )
                  })}
                </div>

                <div className="mt-3 text-[11px] text-slate-600 flex items-start gap-1.5 bg-white/70 p-2.5 rounded-lg border border-emerald-200/60">
                  <Info className="w-3.5 h-3.5 text-[#145A32] shrink-0 mt-0.5" />
                  <span>
                    {formData.anoBase === 2026 &&
                      'Em 2026 vigora a fase de teste operacional com dispensa de recolhimento para obrigações regulares (art. 348 LC 214). O Simples Nacional não sofre alterações.'}
                    {formData.anoBase >= 2027 &&
                      formData.anoBase <= 2028 &&
                      'A partir de 2027 PIS e COFINS são extintos e a CBS entra em vigor. O Imposto Seletivo (IS) começa a incidir.'}
                    {formData.anoBase >= 2029 &&
                      formData.anoBase <= 2032 &&
                      `No ano de ${formData.anoBase}, a transição federativa avança: o IBS absorve ${(formData.anoBase - 2028) * 10}% e o ICMS/ISS caem para ${100 - (formData.anoBase - 2028) * 10}%.`}
                    {formData.anoBase === 2033 &&
                      'Em 2033 o novo sistema opera em regime 100% pleno: ICMS e ISS totalmente extintos, com CBS e IBS definitivos.'}
                    {formData.anoBase >= 2034 &&
                      `A partir de 2034 a transição está concluída: ${formData.anoBase} opera no regime definitivo — CBS (8,80%) e IBS (17,70%) em 100% das alíquotas e Imposto Seletivo pleno.`}
                  </span>
                </div>
              </div>

              {/* Avisos de limites */}
              {formData.rbt12 > LIMITE_SIMPLES && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-800 leading-relaxed">
                    <strong>Atenção:</strong> O faturamento informado ultrapassa{' '}
                    <strong>R$ 4.800.000,00</strong>. Sua empresa{' '}
                    <strong>não é elegível ao Simples Nacional</strong> e o comparativo focará entre{' '}
                    <strong>Lucro Presumido</strong> e <strong>Lucro Real</strong>.
                  </div>
                </div>
              )}

              {formData.rbt12 > LIMITE_PRESUMIDO && (
                <div className="p-4 rounded-xl bg-purple-50 border border-purple-200 flex items-start gap-3">
                  <Building className="w-5 h-5 text-purple-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-purple-900 leading-relaxed">
                    <strong>Obrigatoriedade Legal:</strong> Faturamentos acima de R$ 78 milhões
                    estão legalmente obrigados ao regime de <strong>Lucro Real</strong>.
                  </div>
                </div>
              )}
            </div>

            {/* Ações */}
            <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={voltarEtapa}
                className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar</span>
              </button>

              <button
                type="button"
                onClick={avancarEtapa}
                className="px-8 py-3.5 rounded-xl font-heading font-semibold text-sm text-[#0A1A13] bg-[#2ECC71] hover:bg-[#27AE60] shadow-[0_4px_14px_rgba(46,204,113,0.35)] hover:shadow-[0_6px_20px_rgba(46,204,113,0.5)] transition-all duration-200 hover:-translate-y-0.5 btn-press flex items-center gap-2"
              >
                <span>Próximo: Folha de Pagamento</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ETAPA 3: FOLHA DE PAGAMENTO (FATOR R) */}
        {/* ========================================================= */}
        {passo0Confirmado && etapa === 3 && (
          <div className="bg-white rounded-[24px] p-6 sm:p-10 shadow-xl border border-slate-200">
            <div className="mb-8">
              <span className="text-xs font-semibold text-[#145A32] uppercase tracking-wider block mb-1">
                Passo 3 • Folha Salarial & Pró-labore
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                Folha de Pagamento dos últimos 12 meses
              </h2>
              <p className="text-slate-600 text-sm mt-1">
                Inclui salários de colaboradores, pró-labore dos sócios e encargos sociais (INSS,
                FGTS).
              </p>
            </div>

            <div className="space-y-6">
              {/* Box explicativo didático: o que é Folha e Fator R */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-[#145A32] shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-[#145A32] block mb-0.5 font-bold">
                    O que é a Folha 12m e o Fator R?
                  </strong>
                  É o total acumulado em 12 meses de salários de colaboradores, pró-labore retirado
                  pelos sócios, FGTS e INSS. O <strong>Fator R</strong> é a divisão desse valor pela
                  receita bruta: se o resultado for <strong>28% ou mais</strong>, atividades de
                  serviço tributam no <strong>Anexo III (a partir de 6%)</strong> em vez do pesado{' '}
                  <strong>Anexo V (a partir de 15,5%)</strong>.
                </div>
              </div>

              {/* Box didático sobre o impacto da folha e Fator R */}
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-900 leading-relaxed">
                  <strong>A folha define o Fator R:</strong> abaixo de 28% sua empresa de serviços
                  cai no Anexo V (a partir de 15,5%), muito mais caro. Igual ou acima de 28%,
                  enquadra-se no Anexo III (a partir de 6%), gerando economia imediata. Além disso,
                  no Lucro Real a folha de salários e pró-labore é despesa dedutível direta do
                  IRPJ/CSLL.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-5">
                {/* Campo 1: Folha Mensal com pró-labore */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                      Folha de Pagamento Mensal (incluindo pró-labore) *
                    </label>
                    <span className="text-[11px] text-slate-500">Média por mês</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-heading font-extrabold text-lg text-slate-400">
                      R$
                    </span>
                    <input
                      type="text"
                      value={folhaMensalInput}
                      onChange={handleFolhaMensalChange}
                      placeholder="0,00"
                      className="w-full pl-14 pr-4 py-3.5 rounded-xl border border-slate-200 bg-white font-heading font-bold text-xl sm:text-2xl text-slate-900 input-focus-ring"
                    />
                  </div>
                  {errors.folhaMensal && (
                    <p className="mt-1 text-xs text-red-600 font-medium">{errors.folhaMensal}</p>
                  )}
                  <p className="text-[11px] text-slate-500 mt-1">
                    Equivale a{' '}
                    <strong>
                      R${' '}
                      {(formData.folhaMensal * 12).toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}
                      /ano
                    </strong>{' '}
                    (inclui salários CLT, pró-labore dos sócios, FGTS e encargos).
                  </p>
                </div>

                {/* Campo 2: Folha 12m sincronizada */}
                <div className="pt-4 border-t border-slate-200">
                  <div className="flex items-center justify-between mb-2">
                    <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider">
                      Folha Anual Acumulada em 12 Meses (R$) *
                    </label>
                    <span className="text-[11px] text-slate-400">Sincronizado (12 × mensal)</span>
                  </div>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-heading font-extrabold text-lg text-slate-400">
                      R$
                    </span>
                    <input
                      type="text"
                      value={folha12Input}
                      onChange={handleFolha12Change}
                      placeholder="0,00"
                      className="w-full pl-14 pr-4 py-3.5 rounded-xl border border-slate-200 bg-white font-heading font-bold text-xl sm:text-2xl text-slate-900 input-focus-ring"
                    />
                  </div>
                  {errors.folha12 && (
                    <p className="mt-1 text-xs text-red-600 font-medium">{errors.folha12}</p>
                  )}
                </div>

                {/* Badge e Medidor em TEMPO REAL do Fator R e Enquadramento */}
                {formData.rbt12 > 0 && (
                  <div className="mt-4 p-4 rounded-xl bg-white border border-slate-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase text-slate-600 tracking-wider">
                        Fator R em Tempo Real (Folha 12m ÷ RBT12)
                      </span>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-extrabold px-3 py-1 rounded-full border shadow-sm ${
                            (formData.folha12 / formData.rbt12) * 100 >= 28
                              ? 'bg-emerald-100 text-[#145A32] border-emerald-300'
                              : 'bg-amber-100 text-amber-900 border-amber-300'
                          }`}
                        >
                          {((formData.folha12 / formData.rbt12) * 100).toFixed(1)}% —{' '}
                          {(formData.folha12 / formData.rbt12) * 100 >= 28
                            ? 'Anexo III (Mais Econômico)'
                            : 'Anexo V (Mais Oneroso)'}
                        </span>
                      </div>
                    </div>

                    <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden mb-2">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          (formData.folha12 / formData.rbt12) * 100 >= 28
                            ? 'bg-gradient-to-r from-[#145A32] to-[#2ECC71]'
                            : 'bg-amber-400'
                        }`}
                        style={{
                          width: `${Math.min(100, Math.max(5, (formData.folha12 / formData.rbt12) * 100))}%`,
                        }}
                      />
                    </div>

                    <p className="text-xs text-slate-600 mt-2">
                      {(formData.folha12 / formData.rbt12) * 100 >= 28 ? (
                        <span className="text-[#145A32] font-medium flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-[#2ECC71] shrink-0" />
                          Enquadramento: <strong>Anexo III</strong> do Simples Nacional (alíquotas
                          iniciais de 6%). Sua folha supera a meta legal dos 28%.
                        </span>
                      ) : (
                        <span className="text-amber-900 font-medium flex items-center gap-1.5">
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          Enquadramento: <strong>Anexo V</strong> (alíquotas iniciais de 15,5%).
                          Faltam R${' '}
                          {Math.max(
                            0,
                            Math.round(formData.rbt12 * 0.28 - formData.folha12),
                          ).toLocaleString('pt-BR')}{' '}
                          em folha/pró-labore anual para migrar ao Anexo III.
                        </span>
                      )}
                    </p>
                  </div>
                )}
              </div>

              {/* Botões para preenchimento rápido da folha */}
              <div>
                <span className="text-xs text-slate-500 font-medium block mb-2">
                  Atalhos de percentual sobre o faturamento:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { label: '15% da receita', perc: 0.15 },
                    { label: '28% (Fator R)', perc: 0.28 },
                    { label: '40% da receita', perc: 0.4 },
                  ].map((at) => (
                    <button
                      key={at.label}
                      type="button"
                      onClick={() => {
                        const folha = Math.round(formData.rbt12 * at.perc)
                        setFormData((prev) => ({ ...prev, folha12: folha }))
                        setFolha12Input(formatMoedaInput(folha))
                      }}
                      className="px-3 py-2 rounded-xl border border-slate-200 hover:border-[#2ECC71] bg-white hover:bg-emerald-50 text-xs font-semibold text-slate-700 hover:text-[#145A32] transition-colors text-center"
                    >
                      {at.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Ações */}
            <div className="mt-8 pt-6 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={voltarEtapa}
                className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar</span>
              </button>

              <button
                type="button"
                onClick={avancarEtapa}
                className="px-8 py-3.5 rounded-xl font-heading font-semibold text-sm text-[#0A1A13] bg-[#2ECC71] hover:bg-[#27AE60] shadow-[0_4px_14px_rgba(46,204,113,0.35)] hover:shadow-[0_6px_20px_rgba(46,204,113,0.5)] transition-all duration-200 hover:-translate-y-0.5 btn-press flex items-center gap-2"
              >
                <span>Próximo: Rentabilidade</span>
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ETAPA 4: RENTABILIDADE / MARGEM DE LUCRO */}
        {/* ========================================================= */}
        {passo0Confirmado && etapa === 4 && (
          <div className="bg-white rounded-[24px] p-6 sm:p-10 shadow-xl border border-slate-200">
            <div className="mb-8">
              <span className="text-xs font-semibold text-[#145A32] uppercase tracking-wider block mb-1">
                Passo 4 • Rentabilidade
              </span>
              <h2 className="font-heading font-extrabold text-2xl sm:text-3xl text-slate-900 tracking-tight">
                Qual é a margem de lucro líquida estimada da sua empresa?
              </h2>
              <p className="text-slate-600 text-sm mt-1">
                A margem de lucro define se o <strong>Lucro Real</strong> (que tributa o lucro
                efetivo) compensa frente ao <strong>Lucro Presumido</strong> (que tributa uma margem
                pré-definida).
              </p>
            </div>

            <div className="space-y-6">
              {/* Box explicativo didático: Margem de Lucro vs Regimes */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex items-start gap-3">
                <HelpCircle className="w-5 h-5 text-[#145A32] shrink-0 mt-0.5" />
                <div className="text-xs text-slate-700 leading-relaxed">
                  <strong className="text-[#145A32] block mb-0.5 font-bold">
                    Por que a Margem de Lucro é decisiva?
                  </strong>
                  No <strong>Lucro Presumido</strong>, a Receita Federal presume um lucro fixo (8%
                  no comércio ou 32% em serviços), não importando seus gastos. Já no{' '}
                  <strong>Lucro Real</strong>, o imposto incide estritamente sobre o que sobrar de
                  verdade no caixa após todas as despesas. Se seu lucro real for pequeno ou tiver
                  altos custos dedutíveis, o Lucro Real costuma bater os outros regimes.
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between mb-4">
                  <label className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
                    Margem de Lucro Líquida (% sobre a receita)
                  </label>
                  <span className="font-heading font-extrabold text-2xl text-[#145A32] bg-emerald-100 px-3 py-1 rounded-xl border border-emerald-200">
                    {formData.margemLucro}%
                  </span>
                </div>

                {/* Slider visual */}
                <input
                  type="range"
                  min="0"
                  max="60"
                  step="1"
                  value={formData.margemLucro}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value)
                    setFormData((prev) => ({ ...prev, margemLucro: val }))
                    setMargemInput(val.toString())
                  }}
                  className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#2ECC71]"
                />

                <div className="flex justify-between text-[11px] text-slate-400 mt-2">
                  <span>0% (Empresa no ponto de equilíbrio)</span>
                  <span>15%–25% (Média brasileira)</span>
                  <span>60%+ (Alta rentabilidade)</span>
                </div>

                {/* Input numérico direto */}
                <div className="mt-5 pt-4 border-t border-slate-200 flex items-center gap-3">
                  <span className="text-xs text-slate-600 font-medium">
                    Ou digite o valor exato:
                  </span>
                  <div className="relative w-28">
                    <input
                      type="text"
                      value={margemInput}
                      onChange={handleMargemChange}
                      className="w-full px-3 py-2 pr-8 rounded-lg border border-slate-200 text-sm font-bold text-slate-900 bg-white input-focus-ring"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      %
                    </span>
                  </div>
                </div>
                {errors.margemLucro && (
                  <p className="mt-2 text-xs text-red-600 font-medium">{errors.margemLucro}</p>
                )}

                {/* Lucro em R$ estimado */}
                <div className="mt-4 p-3 rounded-xl bg-white border border-slate-200 text-xs text-slate-600">
                  Lucro anual estimado em R$:{' '}
                  <strong className="text-slate-900 font-bold">
                    R${' '}
                    {(formData.rbt12 * (formData.margemLucro / 100)).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                    })}
                  </strong>
                </div>
              </div>

              {/* Botões rápidos de margens comuns */}
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: '5% (Margem baixa)', val: 5 },
                  { label: '15% (Comércio)', val: 15 },
                  { label: '30% (Serviços)', val: 30 },
                  { label: '45% (Alta margem)', val: 45 },
                ].map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, margemLucro: item.val }))
                      setMargemInput(item.val.toString())
                    }}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      formData.margemLucro === item.val
                        ? 'border-[#2ECC71] bg-emerald-50 text-[#145A32] font-bold'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium'
                    }`}
                  >
                    <span className="text-xs block font-bold">{item.val}%</span>
                    <span className="text-[10px] text-slate-400 block truncate">{item.label}</span>
                  </button>
                ))}
              </div>

              {/* Box didático sobre Lucro Real */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5">
                <Info className="w-4 h-4 text-[#145A32] shrink-0 mt-0.5" />
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>
                    No Lucro Real o imposto incide sobre o lucro, não sobre o faturamento:
                  </strong>{' '}
                  Se sua margem de lucro real for menor que a presunção legal do governo (8%
                  comércio ou 32% serviços), você economiza de forma expressiva em IRPJ e CSLL.
                </p>
              </div>

              {/* NOVO CAMPO: Despesas mensais com créditos operacionais */}
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    Despesas mensais com créditos (energia, aluguel, insumos — R$)
                  </label>
                  <span className="text-[11px] text-slate-400">Mensal</span>
                </div>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-heading font-extrabold text-xl text-slate-400">
                    R$
                  </span>
                  <input
                    type="text"
                    value={despesasCreditosInput}
                    onChange={handleDespesasCreditosChange}
                    placeholder="0,00"
                    className="w-full pl-14 pr-4 py-3.5 rounded-xl border border-slate-200 bg-white font-heading font-bold text-xl sm:text-2xl text-slate-900 input-focus-ring"
                  />
                </div>
                {errors.despesasCreditos && (
                  <p className="mt-1 text-xs text-red-600 font-medium">{errors.despesasCreditos}</p>
                )}
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-slate-700">
                  <strong className="text-[#145A32] block mb-0.5 font-bold">
                    Despesas geram créditos no sistema novo:
                  </strong>
                  No <strong>Novo Sistema Tributário (IBS/CBS)</strong> e no{' '}
                  <strong>Lucro Real (PIS/COFINS 9,25%)</strong>, despesas com aluguel de galpão,
                  energia elétrica, telecomunicações e insumos geram créditos integrais que abatem
                  imposto a pagar. R$ {formData.despesasCreditos.toLocaleString('pt-BR')}/mês geram
                  cerca de R${' '}
                  {(formData.despesasCreditos * 12 * 0.0925).toLocaleString('pt-BR', {
                    minimumFractionDigits: 2,
                  })}
                  /ano em créditos no Lucro Real e abatem IBS/CBS na transição.
                </div>
              </div>

              {/* NOVO CAMPO: % da receita de exportação */}
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider">
                    % da Receita de Exportação (vendas para o exterior)
                  </label>
                  <span className="font-heading font-bold text-lg text-[#145A32] bg-emerald-100 px-3 py-1 rounded-xl border border-emerald-200">
                    {formData.percentualExportacao}%
                  </span>
                </div>

                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={formData.percentualExportacao}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value) || 0
                    setFormData((prev) => ({ ...prev, percentualExportacao: val }))
                    setExportacaoInput(val.toString())
                  }}
                  className="w-full h-3 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-[#2ECC71]"
                />

                <div className="flex items-center gap-3 pt-2">
                  <span className="text-xs text-slate-600 font-medium">
                    Digite o percentual exato:
                  </span>
                  <div className="relative w-28">
                    <input
                      type="text"
                      value={exportacaoInput}
                      onChange={handleExportacaoChange}
                      className="w-full px-3 py-2 pr-8 rounded-lg border border-slate-200 text-sm font-bold text-slate-900 bg-white input-focus-ring"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      %
                    </span>
                  </div>
                  {formData.percentualExportacao > 0 && (
                    <span className="text-xs text-slate-600">
                      Receita exterior:{' '}
                      <strong>
                        R${' '}
                        {((formData.rbt12 * formData.percentualExportacao) / 100).toLocaleString(
                          'pt-BR',
                          { minimumFractionDigits: 2 },
                        )}
                        /ano
                      </strong>
                    </span>
                  )}
                </div>
                {errors.percentualExportacao && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {errors.percentualExportacao}
                  </p>
                )}

                <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 text-xs text-slate-700">
                  <strong className="text-blue-900 block mb-0.5 font-bold">
                    Exportação é desonerada nos dois sistemas:
                  </strong>
                  Pela Constituição e pela LC 214/2025, receitas de exportação de bens ou serviços
                  são 100% imunes de PIS, COFINS, ICMS, ISS, IBS e CBS. No novo sistema, os créditos
                  de compras são mantidos e ressarcidos em dinheiro em até 60 dias.
                </div>
              </div>
            </div>

            {/* Ações */}
            <div className="mt-8 pt-6 border-t border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <button
                type="button"
                onClick={voltarEtapa}
                className="px-5 py-3 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs sm:text-sm font-semibold flex items-center justify-center gap-2"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Voltar</span>
              </button>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  onClick={avancarEtapa}
                  disabled={isCalculando}
                  className="px-8 py-3.5 rounded-xl font-heading font-semibold text-sm text-[#0A1A13] bg-[#2ECC71] hover:bg-[#27AE60] shadow-[0_4px_14px_rgba(46,204,113,0.35)] hover:shadow-[0_6px_20px_rgba(46,204,113,0.5)] transition-all duration-200 hover:-translate-y-0.5 btn-press flex items-center justify-center gap-2 disabled:opacity-75"
                >
                  {isCalculando ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#0A1A13]" />
                      <span>Calculando Cenários...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Gerar Diagnóstico Tributário</span>
                    </>
                  )}
                </button>

                <div className="flex flex-col items-center sm:items-end">
                  <button
                    type="button"
                    onClick={handleGerarDiagnosticoCompleto}
                    disabled={!todasAnalisesPreenchidas || isGerandoCompletoPDF}
                    className={`px-7 py-3.5 rounded-xl font-heading font-semibold text-sm transition-all duration-200 flex items-center justify-center whitespace-nowrap ${
                      todasAnalisesPreenchidas && !isGerandoCompletoPDF
                        ? 'text-[#07132B] bg-[#D4AF37] hover:bg-[#c49f2e] shadow-[0_4px_14px_rgba(212,175,55,0.35)] hover:shadow-[0_6px_20px_rgba(212,175,55,0.5)] hover:-translate-y-0.5 btn-press cursor-pointer'
                        : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed opacity-75'
                    }`}
                    title={textoFaltantes || 'Gerar dossiê unificado das três análises em PDF'}
                  >
                    {isGerandoCompletoPDF ? 'Gerando...' : 'Gerar Diagnóstico Completo'}
                  </button>
                  {textoFaltantes && (
                    <span className="text-[11px] text-slate-500 mt-1.5 text-center sm:text-right font-medium max-w-xs">
                      {textoFaltantes}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* ETAPA 5: TELA DE RESULTADO DO DIAGNÓSTICO */}
        {/* ========================================================= */}
        {passo0Confirmado && etapa === 5 && resultado && (
          <div className="space-y-8 animate-fade-in">
            {/* PAINEL DE CONCLUSÃO DA TRILHA DE DIAGNÓSTICOS (ETAPA FINAL) */}
            <PainelSucessoFluxoGuiado
              aberto={sucessoTrilhaAberto}
              onClose={() => setSucessoTrilhaAberto(false)}
              titulo="Trilha de Diagnósticos Concluída com Sucesso!"
              mensagem="Você concluiu todas as etapas da esteira diagnóstica Contabilidade 5.0. O Dossiê Consolidado reúne todas as fases por Cliente Ativo com relatórios imprimíveis."
              proximaEtapaNome="Relatório Consolidado"
              proximaEtapaRota="/diagnostico/relatorio"
              segundosAutoRedirect={10}
              etapaConcluidaNumero="ETAPA 05 (FINAL)"
              etapaConcluidaNome="Enquadramento Completo"
              etapaFinal={true}
            />
            {/* TABS NO TOPO: NOVO SISTEMA (IBS/CBS) vs COMPARATIVO vs SISTEMA ATUAL */}
            <div className="bg-white rounded-2xl p-3 sm:p-4 shadow-md border border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2ECC71] animate-ping" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Visão de Análise:
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 w-full sm:w-auto bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setVisaoSistema('novo')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    visaoSistema === 'novo'
                      ? 'bg-[#145A32] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Novo Sistema (IBS/CBS {resultado.anoBase})
                </button>
                <button
                  type="button"
                  onClick={() => setVisaoSistema('comparativo')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    visaoSistema === 'comparativo'
                      ? 'bg-[#145A32] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Comparativo Lado a Lado
                </button>
                <button
                  type="button"
                  onClick={() => setVisaoSistema('atual')}
                  className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${
                    visaoSistema === 'atual'
                      ? 'bg-[#145A32] text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Sistema Atual (Vigente)
                </button>
              </div>

              {/* Seletor dinâmico de ano-base */}
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-xs text-slate-500 font-medium">Ano da Reforma:</span>
                <select
                  value={resultado.anoBase}
                  onChange={(e) => {
                    const novoAno = parseInt(e.target.value) as AnoBaseSimulacao
                    handleTrocarAnoSimulado(novoAno)
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#D4AF37]/50 text-xs font-bold text-slate-900 bg-amber-50/60 hover:border-[#D4AF37] transition-colors"
                >
                  {ANOS_SIMULACAO_DISPONIVEIS.map((a) => (
                    <option key={a} value={a}>
                      {a}{' '}
                      {a === 2026
                        ? '(Teste 0,9%)'
                        : a === 2033
                          ? '(Pleno)'
                          : a >= 2034
                            ? '(Regime definitivo — 100% IBS/CBS)'
                            : '(Transição)'}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* 1. RESUMO DIRETO EM LINGUAGEM SIMPLES (EXPLICANDO OS DOIS SISTEMAS) */}
            <div className="bg-white rounded-[24px] p-6 sm:p-7 shadow-lg border-2 border-[#2ECC71]/30">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#145A32]">
                  <Sparkles className="w-4 h-4 text-[#2ECC71]" />
                  <span>Resumo Executivo do Diagnóstico</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-emerald-100 text-[#145A32] border border-emerald-300">
                  Base Legal: EC 132/2023 · LC 214/2025
                </span>
              </div>
              <p className="text-base sm:text-lg text-slate-800 font-medium leading-relaxed">
                {visaoSistema === 'atual'
                  ? resultado.resumoSimplesTexto
                  : `Sob as regras do Novo Código Tributário Brasileiro (EC 132/2023 e LC 214/2025) para o ano de ${resultado.anoBase}, o regime mais vantajoso para a ${formData.empresa} é o ${resultado.novoSistema.regimeRecomendado}, gerando uma economia estimada de R$ ${resultado.novoSistema.economiaAnual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}/ano em relação ao 2º colocado.${
                      resultado.regimeRecomendado !== resultado.novoSistema.regimeRecomendado
                        ? ` (Nota: No sistema tributário atual a melhor opção seria o ${resultado.regimeRecomendado}).`
                        : ''
                    }`}
              </p>

              {/* Frase traduzindo o efeito prático em linguagem simples */}
              <div className="mt-3 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 flex items-start gap-2">
                <Info className="w-4 h-4 text-[#145A32] shrink-0 mt-0.5" />
                <span>
                  <strong>Efeito prático para seu negócio:</strong>{' '}
                  {resultado.anoBase === 2026 &&
                    'Em 2026, sua operação cumpre apenas obrigações de teste da CBS/IBS com dispensa de recolhimento financeiro, mantendo o Simples 100% inalterado.'}
                  {resultado.anoBase >= 2027 &&
                    resultado.anoBase <= 2028 &&
                    'A partir de 2027 a sua guia mensal passa a ter CBS no lugar do PIS e da COFINS, garantindo crédito integral para compras de insumos e despesas operacionais.'}
                  {resultado.anoBase >= 2029 &&
                    resultado.anoBase <= 2032 &&
                    `Em ${resultado.anoBase}, você vivencia a substituição gradual do ICMS e ISS pelo IBS estadual/municipal com redução progressiva dos tributos antigos.`}
                  {resultado.anoBase === 2033 &&
                    'A partir de 2033 o sistema opera pleno: ICMS, ISS, PIS e COFINS deixam de existir e sua empresa recolhe exclusivamente CBS + IBS com split payment automático.'}
                  {resultado.anoBase >= 2034 &&
                    `Em ${resultado.anoBase} a transição está concluída: sua empresa opera no regime definitivo — CBS (8,80%) e IBS (17,70%) em 100% das alíquotas, com split payment automático.`}
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span>
                    Empresa: <strong className="text-slate-800">{formData.empresa}</strong>
                  </span>
                  {formData.cnpj && (
                    <span>
                      • CNPJ: <strong className="text-slate-800">{formData.cnpj}</strong>
                    </span>
                  )}
                  <span>
                    • UF/ICMS: <strong className="text-slate-800">{formData.ufOrigem}</strong> (
                    {obterAliquotaIcmsUf(formData.ufOrigem).toFixed(1)}%)
                  </span>
                  <span>
                    • Cidade: <strong className="text-slate-800">{resultado.cidade}</strong> (ISS:{' '}
                    <strong className="text-[#145A32]">{resultado.aliquotaISS.toFixed(1)}%</strong>)
                  </span>
                  <span>
                    • Fator R:{' '}
                    <strong className="text-[#145A32]">{resultado.fatorR.toFixed(1)}%</strong> (
                    {resultado.fatorRElegivelAnexoIII ? 'Anexo III' : 'Anexo V'})
                  </span>
                  <span>
                    • Ano-base Simulado:{' '}
                    <strong className="text-[#145A32]">{resultado.anoBase}</strong>
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleBaixarPDF}
                  disabled={isGerandoPDF}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shrink-0 ${
                    !podeBaixarPdfDiagnostico
                      ? 'bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100'
                      : 'text-[#145A32] bg-emerald-50 hover:bg-emerald-100 border border-emerald-200'
                  }`}
                  title={
                    !podeBaixarPdfDiagnostico
                      ? 'Recurso exclusivo do Plano Premium'
                      : 'Baixar dossiê em PDF'
                  }
                >
                  {isGerandoPDF ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Gerando PDF...</span>
                    </>
                  ) : !podeBaixarPdfDiagnostico ? (
                    <>
                      <Lock className="w-3.5 h-3.5 text-amber-700" />
                      <span>Baixar PDF (Premium)</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-3.5 h-3.5" />
                      <span>Gerar parecer do diagnóstico</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* 2. CARD DE DESTAQUE: RECOMENDAÇÃO PRINCIPAL (NOVO CÓDIGO TRIBUTÁRIO OU COMPARATIVO) */}
            {visaoSistema === 'comparativo' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Lado Esquerdo: Sistema Atual */}
                <div className="rounded-[24px] p-6 bg-slate-900 text-white shadow-xl border border-slate-700 relative overflow-hidden">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 border border-slate-600 text-slate-300 text-xs font-bold uppercase tracking-wider mb-4">
                    Sistema Atual (Vigente até a Transição)
                  </div>
                  <span className="text-xs text-slate-400 block uppercase">Regime Recomendado</span>
                  <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-white my-2">
                    {resultado.regimeRecomendado}
                  </h3>
                  <div className="my-3 p-4 rounded-xl bg-slate-800/80 border border-slate-700">
                    <span className="text-xs text-slate-400 block">Carga Estimada Anual:</span>
                    <span className="font-heading font-extrabold text-2xl text-emerald-400">
                      R${' '}
                      {(resultado.regimeRecomendado === 'Simples Nacional'
                        ? resultado.simples.cargaAnual
                        : resultado.regimeRecomendado === 'Lucro Presumido'
                          ? resultado.presumido.cargaAnual
                          : resultado.real.cargaAnual
                      ).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs text-slate-400 block mt-1">
                      Economia vs 2º: R${' '}
                      {resultado.economiaAnual.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}
                      /ano
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Tributos federais (PIS, COFINS, IRPJ, CSLL) e locais (ICMS e ISS) apurados pelos
                    métodos cumulativo/presunção tradicionais.
                  </p>
                </div>

                {/* Lado Direito: Novo Sistema (IBS/CBS) */}
                <div className="rounded-[24px] p-6 bg-gradient-to-br from-[#0A1A13] via-[#0E2E1E] to-[#145A32] text-white shadow-2xl border-2 border-[#2ECC71] relative overflow-hidden">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2ECC71]/20 border border-[#2ECC71]/40 text-[#2ECC71] text-xs font-bold uppercase tracking-wider mb-4">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Novo Código Tributário (Ano {resultado.anoBase})
                  </div>
                  <span className="text-xs text-emerald-300 block uppercase">
                    Regime Recomendado na Reforma
                  </span>
                  <h3 className="font-heading font-extrabold text-2xl sm:text-3xl text-white my-2">
                    {resultado.novoSistema.regimeRecomendado}
                  </h3>
                  <div className="my-3 p-4 rounded-xl bg-white/10 border border-white/20">
                    <span className="text-xs text-emerald-200 block">
                      Carga Projetada no Novo Sistema:
                    </span>
                    <span className="font-heading font-extrabold text-2xl text-[#2ECC71]">
                      R${' '}
                      {(resultado.novoSistema.regimeRecomendado === 'Simples Nacional'
                        ? resultado.novoSistema.simples.cargaAnual
                        : resultado.novoSistema.regimeRecomendado === 'Lucro Presumido'
                          ? resultado.novoSistema.presumido.cargaAnual
                          : resultado.novoSistema.real.cargaAnual
                      ).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </span>
                    <span className="text-xs text-emerald-200 block mt-1">
                      Economia projetada: R${' '}
                      {resultado.novoSistema.economiaAnual.toLocaleString('pt-BR', {
                        minimumFractionDigits: 2,
                      })}
                      /ano
                    </span>
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">
                    {resultado.novoSistema.explicacaoTransicao}
                  </p>
                </div>
              </div>
            ) : (
              /* Card Hero Único para a visão ativa */
              <div className="rounded-[28px] p-6 sm:p-10 bg-gradient-to-br from-[#0A1A13] via-[#0E2E1E] to-[#145A32] text-white shadow-2xl border border-white/20 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-[#2ECC71]/20 rounded-full blur-3xl pointer-events-none" />

                <div className="relative z-10">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#2ECC71]/20 border border-[#2ECC71]/40 text-[#2ECC71] text-xs font-bold uppercase tracking-wider">
                      <CheckCircle2 className="w-4 h-4" />
                      {visaoSistema === 'novo'
                        ? `Regime Recomendado pelo Novo Código Tributário (${resultado.anoBase})`
                        : 'Regime Recomendado no Sistema Atual'}
                    </div>
                    {((visaoSistema === 'novo' && resultado.novoSistema.empateTecnico) ||
                      (visaoSistema === 'atual' && resultado.empateTecnico)) && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/40 text-amber-200 text-xs font-bold">
                        <Scale className="w-3.5 h-3.5" />
                        Empate Técnico Detectado (&lt; 3% de diferença)
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-8">
                      <span className="text-xs text-emerald-300 font-semibold uppercase tracking-wider block mb-1">
                        Menor Carga Tributária Anual Global
                      </span>
                      <h2 className="font-heading font-extrabold text-3xl sm:text-4xl lg:text-5xl text-white tracking-tight mb-4">
                        {visaoSistema === 'novo'
                          ? resultado.novoSistema.regimeRecomendado
                          : resultado.regimeRecomendado}
                      </h2>

                      <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-2xl mb-6">
                        {visaoSistema === 'novo'
                          ? resultado.novoSistema.explicacaoTransicao
                          : resultado.explicacaoRecomendacao}
                      </p>

                      <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-emerald-200">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="w-4 h-4 text-[#2ECC71]" />
                          <span>
                            {visaoSistema === 'novo'
                              ? `Simulação baseada na EC 132/2023 e LC 214/2025`
                              : `Legislação federal vigente`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <FileCheck2 className="w-4 h-4 text-[#2ECC71]" />
                          <span>
                            {visaoSistema === 'novo'
                              ? `CBS (${(TAXA_CBS_REFERENCIA * 100).toFixed(1)}%) e IBS (${(TAXA_IBS_REFERENCIA * 100).toFixed(1)}%) de referência`
                              : `DAS, SPED e IRPJ/CSLL`}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Card com a economia estimada em R$ */}
                    <div className="lg:col-span-4 bg-white/10 backdrop-blur-md rounded-2xl p-6 border border-white/20 text-center">
                      <span className="text-xs text-slate-300 uppercase tracking-wider block mb-1">
                        Economia Estimada vs. 2º Colocado
                      </span>
                      <div className="font-heading font-extrabold text-3xl sm:text-4xl text-[#2ECC71] my-2">
                        R${' '}
                        {(visaoSistema === 'novo'
                          ? resultado.novoSistema.economiaAnual
                          : resultado.economiaAnual
                        ).toLocaleString('pt-BR', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </div>
                      <span className="text-xs text-emerald-300 block">por ano em caixa livre</span>

                      <p className="text-[11px] text-slate-300 mt-3 pt-3 border-t border-white/10">
                        Comparado a optar por{' '}
                        <strong>
                          {visaoSistema === 'novo'
                            ? resultado.novoSistema.segundoMaisVantajoso || 'outro regime'
                            : resultado.segundoMaisVantajoso || 'outro regime'}
                        </strong>
                        .
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* MINI SÉRIE TEMPORAL: PROJEÇÃO DA CARGA DE 2026 A 2040 */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-[#145A32]" />
                    <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight">
                      Curva de Transição Tributária (2026 até 2040)
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Projeção anual de evolução da carga nos 3 regimes durante toda a janela de
                    transição da Reforma.
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-100 text-[#145A32]">
                  Cronograma ADCT arts. 125–129
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left border-collapse min-w-[620px]">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500 uppercase">
                      <th className="py-2.5 px-3 font-semibold">Ano</th>
                      <th className="py-2.5 px-3 font-semibold">Fase da Transição</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Simples Nacional</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Lucro Presumido</th>
                      <th className="py-2.5 px-3 font-semibold text-right">Lucro Real</th>
                      <th className="py-2.5 px-3 font-semibold text-center">Mais Vantajoso</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {resultado.novoSistema.projecaoAnos.map((p) => {
                      const isAnoAtual = p.ano === resultado.anoBase
                      return (
                        <tr
                          key={p.ano}
                          onClick={() => handleTrocarAnoSimulado(p.ano as AnoBaseSimulacao)}
                          className={`hover:bg-slate-50/70 transition-colors cursor-pointer ${
                            isAnoAtual ? 'bg-amber-50/80 font-bold' : ''
                          }`}
                          title={`Clique para simular o ano ${p.ano}`}
                        >
                          <td className="py-3 px-3 font-heading font-bold text-slate-900">
                            {p.ano}
                            {isAnoAtual && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] bg-[#07132B] text-[#D4AF37] border border-[#D4AF37]/50 font-black">
                                Ativo
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3 text-slate-600">
                            {p.ano === 2026 && 'Ano de Teste (0,9% CBS / 0,1% IBS)'}
                            {p.ano === 2027 && 'CBS Plena 8,7% · Extinção PIS/COFINS'}
                            {p.ano === 2028 && 'Consolidação CBS'}
                            {p.ano === 2029 && 'IBS 10% · ICMS/ISS 90%'}
                            {p.ano === 2030 && 'IBS 20% · ICMS/ISS 80%'}
                            {p.ano === 2031 && 'IBS 30% · ICMS/ISS 70%'}
                            {p.ano === 2032 && 'IBS 40% · ICMS/ISS 60%'}
                            {p.ano === 2033 && 'Sistema Pleno do IVA Dual'}
                            {p.ano >= 2034 && 'Regime definitivo — 100% IBS/CBS'}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-800">
                            {p.cargaSimples > 0
                              ? `R$ ${p.cargaSimples.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : 'Inelegível'}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-800">
                            {p.cargaPresumido > 0
                              ? `R$ ${p.cargaPresumido.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : 'Inelegível'}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-800">
                            R$ {p.cargaReal.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-[#2ECC71]/20 text-[#145A32] border border-[#2ECC71]/40">
                              {p.melhorRegime}
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* BLOCO DIDÁTICO: COMO SEUS DADOS MUDARAM O CÁLCULO */}
            <div className="bg-gradient-to-br from-emerald-50/80 via-white to-slate-50 rounded-[24px] p-6 sm:p-8 shadow-lg border-2 border-emerald-200">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-5 h-5 text-[#145A32]" />
                <h3 className="font-heading font-bold text-lg sm:text-xl text-slate-900 tracking-tight">
                  Como seus dados mudaram o cálculo
                </h3>
              </div>
              <p className="text-xs text-slate-500 mb-4">
                Veja a conexão direta em linguagem simples entre as variáveis que você informou e o
                impacto real na apuração tributária da {formData.empresa}:
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs text-slate-700">
                <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#2ECC71] mt-1.5 shrink-0" />
                  <div>
                    <strong className="text-slate-900 block mb-0.5 font-bold">
                      Folha de R$ {formData.folhaMensal.toLocaleString('pt-BR')}/mês e Fator R de{' '}
                      {resultado.fatorR.toFixed(1)}%:
                    </strong>
                    {resultado.fatorRElegivelAnexoIII
                      ? `Como o Fator R superou 28%, sua empresa garantiu enquadramento no Anexo III do Simples Nacional com alíquotas a partir de 6%, evitando o Anexo V (a partir de 15,5%).`
                      : `Com o Fator R abaixo de 28%, o Simples Nacional precisou ser calculado no Anexo V (alíquota maior), o que aumentou a atratividade comparativa do Lucro Presumido ou Real.`}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#2ECC71] mt-1.5 shrink-0" />
                  <div>
                    <strong className="text-slate-900 block mb-0.5 font-bold">
                      Margem de Lucro de {formData.margemLucro}% no Lucro Real:
                    </strong>
                    No Lucro Real o imposto incide sobre o lucro efetivo ({formData.margemLucro}%),
                    não sobre a presunção governamental. Isso reduziu ou modulou o IRPJ e a CSLL
                    frente ao faturamento bruto total.
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#2ECC71] mt-1.5 shrink-0" />
                  <div>
                    <strong className="text-slate-900 block mb-0.5 font-bold">
                      Despesas c/ Créditos de R$ {formData.despesasCreditos.toLocaleString('pt-BR')}
                      /mês:
                    </strong>
                    Suas despesas operacionais (energia, aluguel, insumos) geraram R${' '}
                    {(formData.despesasCreditos * 12 * 0.0925).toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                    })}
                    /ano em abatimentos diretos no PIS/COFINS (9,25%) do Lucro Real e créditos
                    compensatórios de CBS/IBS no Novo Sistema.
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex items-start gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-[#2ECC71] mt-1.5 shrink-0" />
                  <div>
                    <strong className="text-slate-900 block mb-0.5 font-bold">
                      UF {formData.ufOrigem} (ICMS{' '}
                      {obterAliquotaIcmsUf(formData.ufOrigem).toFixed(1)}%) e{' '}
                      {formData.percentualExportacao}% de Exportação:
                    </strong>
                    {formData.percentualExportacao > 0
                      ? `A parcela exportada (${formData.percentualExportacao}%) foi totalmente desonerada de tributos indiretos (ICMS, ISS, PIS, COFINS, IBS e CBS), diminuindo a carga em todos os regimes.`
                      : `A alíquota interna estadual de ICMS da UF ${formData.ufOrigem} (${obterAliquotaIcmsUf(formData.ufOrigem).toFixed(1)}%) calibrou a tributação de mercadorias no sistema atual e a substituição gradual de IBS até 2033.`}
                  </div>
                </div>
              </div>
            </div>

            {/* CURVA IBS/CBS DO ANO-BASE DA TRANSIÇÃO (SEMPRE VISÍVEL NO COMPARATIVO/RESULTADO) */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-[#145A32]" />
                    <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight">
                      Curva de Transição IBS / CBS — Ano-base {resultado.anoBase}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Como a substituição gradual do sistema antigo (PIS/COFINS/ICMS/ISS) pelo novo
                    (IBS/CBS) atua no ano de {resultado.anoBase}.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-100 text-[#145A32] border border-emerald-300">
                    EC 132/2023 · LC 214/2025
                  </span>
                </div>
              </div>

              {/* Seletor de Ano da Transição (2027 a 2033) */}
              <div className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-[#07132B] via-[#0E2442] to-[#07132B] text-white border border-[#D4AF37]/40 shadow-lg">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-[#D4AF37] animate-pulse" />
                      <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37] block">
                        Simular Ano da Transição IBS / CBS ({anosOpcoesSimulacao[0]} a 2040)
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-300 block mt-0.5">
                      Recalcula na hora: alíquotas CBS/IBS, impostos residuais, comparativo de
                      regimes e recomendação oficial.
                    </span>
                  </div>
                  {/* Botões segmentados responsivos com identidade Diamond Group */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none max-w-full">
                    {anosOpcoesSimulacao.map((ano) => {
                      const ativo = (anoSimulacao || resultado.anoBase) === ano
                      return (
                        <button
                          key={`curva-ano-${ano}`}
                          type="button"
                          onClick={() => handleTrocarAnoSimulado(ano)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 flex items-center gap-1 ${
                            ativo
                              ? 'bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37] text-[#07132B] shadow-md ring-2 ring-[#D4AF37]/60 scale-105 font-black'
                              : 'bg-white/10 text-slate-200 border border-white/10 hover:bg-white/20 hover:text-white hover:border-[#D4AF37]/40'
                          }`}
                          title={`Simular transição no ano de ${ano}`}
                        >
                          <span>{ano}</span>
                          {ano === 2026 && (
                            <span
                              className={`text-[9px] font-semibold opacity-90 ${ativo ? 'text-[#07132B]' : 'text-[#D4AF37]'}`}
                            >
                              (Teste)
                            </span>
                          )}
                          {ano === 2033 && (
                            <span
                              className={`text-[9px] font-semibold opacity-90 ${ativo ? 'text-[#07132B]' : 'text-[#D4AF37]'}`}
                            >
                              (Pleno)
                            </span>
                          )}
                          {ano >= 2034 && (
                            <span
                              className={`text-[9px] font-semibold opacity-90 ${ativo ? 'text-[#07132B]' : 'text-[#2ECC71]'}`}
                            >
                              (Definitivo)
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Indicadores de alíquotas do ano selecionado */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    CBS Federal ({resultado.anoBase})
                  </span>
                  <span className="font-heading font-extrabold text-2xl text-[#145A32] block my-1">
                    {(resultado.novoSistema.presumido.detalhesReforma?.aliquotaCBS ?? 8.8).toFixed(
                      1,
                    )}
                    %
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {resultado.anoBase === 2026
                      ? 'Alíquota teste (dispensa recolhimento)'
                      : resultado.anoBase <= 2028
                        ? 'Extinção de PIS/COFINS'
                        : 'CBS consolidada'}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    IBS Subnacional ({resultado.anoBase})
                  </span>
                  <span className="font-heading font-extrabold text-2xl text-[#145A32] block my-1">
                    {(resultado.novoSistema.presumido.detalhesReforma?.aliquotaIBS ?? 0).toFixed(1)}
                    %
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {resultado.anoBase === 2026
                      ? 'Alíquota teste estadual'
                      : resultado.anoBase <= 2028
                        ? 'Fase preliminar IBS'
                        : `Fator transição (${Math.round((resultado.anoBase - 2028) * 10)}%)`}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[11px] font-semibold text-slate-500 uppercase block">
                    ICMS / ISS Remanescente
                  </span>
                  <span className="font-heading font-extrabold text-2xl text-slate-800 block my-1">
                    {resultado.anoBase <= 2028
                      ? '100%'
                      : `${Math.max(0, 100 - (resultado.anoBase - 2028) * 10)}%`}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {resultado.anoBase <= 2028
                      ? 'Tributos locais integrais'
                      : resultado.anoBase === 2033
                        ? '100% extintos'
                        : 'Redução proporcional'}
                  </span>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200">
                  <span className="text-[11px] font-semibold text-[#145A32] uppercase block">
                    Regime Vencedor ({resultado.anoBase})
                  </span>
                  <span className="font-heading font-extrabold text-lg sm:text-xl text-[#145A32] block my-1 truncate">
                    {resultado.novoSistema.regimeRecomendado}
                  </span>
                  <span className="text-[10px] text-emerald-800 font-semibold">
                    Economia: R${' '}
                    {resultado.novoSistema.economiaAnual.toLocaleString('pt-BR', {
                      minimumFractionDigits: 2,
                    })}
                    /ano
                  </span>
                </div>
              </div>
            </div>

            {/* 3. RANKING COMPLETO DOS REGIMES (DO 1º AO 3º COLOCADO NO SISTEMA ESCOLHIDO) */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-6 pb-4 border-b border-slate-100">
                <div className="w-full lg:w-auto">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <Scale className="w-5 h-5 text-[#07132B] shrink-0" />
                    <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight flex flex-wrap items-center gap-1.5">
                      <span>Ranking dos Regimes Tributários</span>
                      <span className="text-[#07132B] font-extrabold">
                        {visaoSistema === 'novo'
                          ? `(Novo Sistema — ${resultado.anoBase})`
                          : visaoSistema === 'comparativo'
                            ? `(Novo Sistema — ${resultado.anoBase})`
                            : '(Sistema Atual)'}
                      </span>
                    </h3>

                    {/* Seletor de Ano sincronizado (2027 a 2040) junto ao título do ranking */}
                    {(visaoSistema === 'novo' || visaoSistema === 'comparativo') && (
                      <div className="flex items-center gap-1 p-1 bg-[#07132B] rounded-xl border border-[#D4AF37]/40 shadow-sm overflow-x-auto max-w-full scrollbar-none">
                        {anosOpcoesSimulacao.map((ano) => {
                          const ativo = (anoSimulacao || resultado.anoBase) === ano
                          return (
                            <button
                              key={`ranking-ano-${ano}`}
                              type="button"
                              onClick={() => handleTrocarAnoSimulado(ano)}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all shrink-0 flex items-center gap-0.5 ${
                                ativo
                                  ? 'bg-gradient-to-r from-[#D4AF37] via-[#F3E5AB] to-[#D4AF37] text-[#07132B] shadow-sm font-black ring-1 ring-[#D4AF37]'
                                  : 'text-slate-300 hover:text-white hover:bg-white/10'
                              }`}
                              title={`Simular ranking para o ano de ${ano}`}
                            >
                              <span>{ano}</span>
                              {ano === 2026 && (
                                <span
                                  className={`text-[9px] font-semibold ${ativo ? 'text-[#07132B]' : 'text-[#D4AF37]'}`}
                                >
                                  (Teste)
                                </span>
                              )}
                              {ano === 2033 && (
                                <span className="text-[9px] opacity-80">(Pleno)</span>
                              )}
                              {ano >= 2034 && (
                                <span className="text-[9px] opacity-80">(Definitivo)</span>
                              )}
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    {visaoSistema === 'atual'
                      ? 'Comparação ordenada da menor para a maior carga tributária calculada nas regras vigentes.'
                      : `Comparação ordenada da menor para a maior carga tributária recalculada para o ano de ${resultado.anoBase} da Reforma Tributária (LC 214/2025).`}
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600 self-start lg:self-center shrink-0">
                  3 regimes avaliados
                </span>
              </div>

              <div className="space-y-4">
                {(visaoSistema === 'novo' ? resultado.novoSistema.ranking : resultado.ranking).map(
                  (item) => {
                    const ehPrimeiro = item.posicao === 1
                    const ehEmpate = item.empateTecnicoComPrimeiro

                    return (
                      <div
                        key={item.regime}
                        className={`p-5 rounded-2xl border transition-all ${
                          ehPrimeiro
                            ? 'border-[#2ECC71] bg-emerald-50/50 ring-2 ring-[#2ECC71]/30 shadow-sm'
                            : ehEmpate
                              ? 'border-amber-300 bg-amber-50/40 ring-1 ring-amber-300'
                              : item.elegivel
                                ? 'border-slate-200 bg-white hover:bg-slate-50/50'
                                : 'border-slate-200 bg-slate-50/70 opacity-75'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                                ehPrimeiro
                                  ? 'bg-[#2ECC71] text-[#0A1A13]'
                                  : ehEmpate
                                    ? 'bg-amber-400 text-amber-950'
                                    : item.elegivel
                                      ? 'bg-slate-100 text-slate-700'
                                      : 'bg-slate-200 text-slate-500'
                              }`}
                            >
                              #{item.posicao}
                            </div>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-heading font-bold text-base text-slate-900">
                                  {item.regime}
                                </h4>
                                {ehPrimeiro && (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#2ECC71] text-[#0A1A13]">
                                    Recomendado
                                  </span>
                                )}
                                {ehEmpate && (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-200 text-amber-900">
                                    Empate Técnico Viável
                                  </span>
                                )}
                                {!item.elegivel && (
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-red-100 text-red-800">
                                    Inelegível por Lei
                                  </span>
                                )}
                              </div>
                              <span className="text-xs text-slate-500 block mt-0.5">
                                {item.statusDescritivo}
                              </span>
                            </div>
                          </div>

                          <div className="sm:text-right">
                            {item.elegivel ? (
                              <div>
                                <div className="font-heading font-extrabold text-xl text-slate-900">
                                  R${' '}
                                  {item.cargaAnual.toLocaleString('pt-BR', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                  <span className="text-xs font-semibold text-slate-500 ml-1.5">
                                    /ano
                                  </span>
                                </div>
                                <div className="text-xs text-slate-600 mt-0.5">
                                  Alíquota efetiva: <strong>{item.aliquotaEfetiva}%</strong>
                                  {!ehPrimeiro && item.diferencaValor > 0 && (
                                    <span className="text-[#C0392B] font-semibold ml-2">
                                      (+R${' '}
                                      {item.diferencaValor.toLocaleString('pt-BR', {
                                        minimumFractionDigits: 2,
                                      })}
                                      )
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <div className="text-xs text-red-700 font-medium">
                                {item.motivoInelegibilidade ||
                                  'Ultrapassa os limites legais permitidos'}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )
                  },
                )}
              </div>

              {((visaoSistema === 'novo' && resultado.novoSistema.empateTecnico) ||
                (visaoSistema === 'atual' && resultado.empateTecnico)) && (
                <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                  <Scale className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 leading-relaxed">
                    <strong>Atenção ao Empate Técnico:</strong> A diferença financeira entre o 1º e
                    o 2º lugar é inferior a 3%. Nesses casos, fatores como créditos de IBS/CBS
                    transferidos a clientes B2B, split payment e conformidade fiscal pesam mais do
                    que a alíquota isolada.
                  </div>
                </div>
              )}
            </div>

            {/* BLOCOS ESPECÍFICOS DE REGRAS DO NOVO SISTEMA (IBS / CBS) */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
              <div className="mb-6 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#145A32]" />
                  <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight">
                    Diretrizes do Novo Código Tributário (IBS / CBS / IS)
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Pontos críticos da LC 214/2025 e EC 132/2023 que impactam o dia a dia da sua
                  empresa.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 1. Sublimite R$ 3,6M */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 mb-2 text-slate-900 font-heading font-bold text-sm">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Sublimite Estadual de R$ 3,6M (IBS por fora do DAS)
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Pela LC 214/2025 art. 519 e art. 13-A da LC 123, faturamento entre{' '}
                    <strong>R$ 3,6 milhões e R$ 4,8 milhões</strong> recolhe a CBS federal no
                    Simples, mas o IBS estadual/municipal passa a ser recolhido{' '}
                    <strong>por fora do DAS</strong>, com débitos e créditos no regime regular.
                  </p>
                  <div className="mt-2 text-[11px] font-semibold text-slate-700">
                    Sua RBT12: R${' '}
                    {formData.rbt12.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}{' '}
                    {formData.rbt12 > 3_600_000 && formData.rbt12 <= LIMITE_SIMPLES ? (
                      <span className="text-amber-700">(Gatilho Ativado!)</span>
                    ) : (
                      <span className="text-slate-500">(Abaixo do sublimite)</span>
                    )}
                  </div>
                </div>

                {/* 2. Opção Regime Regular no Simples (Simples Híbrido) */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 mb-2 text-slate-900 font-heading font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-[#2ECC71]" />
                    Opção Semestral pelo Regime Regular de IBS/CBS (Simples Híbrido)
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    Conforme o <strong>art. 41, §3º da LC 214/2025</strong>, o optante do Simples
                    pode escolher apurar IBS e CBS pelo regime regular. Janelas de opção{' '}
                    <strong>semestrais (março e setembro)</strong>, com efeitos no semestre seguinte
                    — e renúncia possível na janela posterior. Decisivo para quem vende para PJ e
                    precisa transferir créditos integrais.
                  </p>
                  <div className="mt-2 text-[11px] font-semibold text-slate-700">
                    Crédito transferido no Simples: ~
                    {resultado.novoSistema.simples.detalhesReforma
                      ?.percentualCreditoTransferidoSimples || 0}
                    % da guia
                  </div>
                </div>

                {/* 3. Split Payment */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 mb-2 text-slate-900 font-heading font-bold text-sm">
                    <DollarSign className="w-4 h-4 text-[#145A32]" />
                    Split Payment (Liquidação Financeira Automática)
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    A liquidação de pagamentos em cartões, PIX e boletos fará a retenção instantânea
                    da CBS e do IBS no momento da liquidação bancária. Impede a utilização do
                    tributo como capital de giro até a data de vencimento.
                  </p>
                  <div className="mt-2 text-[11px] font-semibold text-slate-700">
                    Impacto: Exige fluxo de caixa mais rigoroso e controle de margem líquida.
                  </div>
                </div>

                {/* 4. Imposto Seletivo */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center gap-2 mb-2 text-slate-900 font-heading font-bold text-sm">
                    <AlertCircle className="w-4 h-4 text-purple-600" />
                    Imposto Seletivo (IS — 'Imposto do Pecado')
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    A partir de 2027 incidirá sobre produtos prejudiciais à saúde ou meio ambiente
                    (bebidas alcoólicas, cigarros, veículos, etc.).
                    {formData.segmento === 'Bares e Restaurantes' && (
                      <strong className="text-purple-800 block mt-1">
                        Atenção Bares e Restaurantes: pode onerar a revenda de bebidas alcoólicas e
                        açucaradas.
                      </strong>
                    )}
                  </p>
                  <div className="mt-2 text-[11px] font-semibold text-slate-700">
                    Alíquotas específicas a serem fixadas por lei ordinária futura.
                  </div>
                </div>
              </div>
            </div>

            {/* 3. RANKING COMPLETO DOS REGIMES (DO 1º AO 3º COLOCADO) */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <Scale className="w-5 h-5 text-[#145A32]" />
                    <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight">
                      Ranking dos Regimes Tributários
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Comparação ordenada da menor para a maior carga tributária calculada.
                  </p>
                </div>
                <span className="text-xs font-semibold px-3 py-1 rounded-full bg-slate-100 text-slate-600">
                  3 regimes avaliados
                </span>
              </div>

              <div className="space-y-4">
                {resultado.ranking.map((item) => {
                  const ehPrimeiro = item.posicao === 1
                  const ehEmpate = item.empateTecnicoComPrimeiro

                  return (
                    <div
                      key={item.regime}
                      className={`p-5 rounded-2xl border transition-all ${
                        ehPrimeiro
                          ? 'border-[#2ECC71] bg-emerald-50/50 ring-2 ring-[#2ECC71]/30 shadow-sm'
                          : ehEmpate
                            ? 'border-amber-300 bg-amber-50/40 ring-1 ring-amber-300'
                            : item.elegivel
                              ? 'border-slate-200 bg-white hover:bg-slate-50/50'
                              : 'border-slate-200 bg-slate-50/70 opacity-75'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                              ehPrimeiro
                                ? 'bg-[#2ECC71] text-[#0A1A13]'
                                : ehEmpate
                                  ? 'bg-amber-400 text-amber-950'
                                  : item.elegivel
                                    ? 'bg-slate-100 text-slate-700'
                                    : 'bg-slate-200 text-slate-500'
                            }`}
                          >
                            #{item.posicao}
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-heading font-bold text-base text-slate-900">
                                {item.regime}
                              </h4>
                              {ehPrimeiro && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#2ECC71] text-[#0A1A13]">
                                  Recomendado
                                </span>
                              )}
                              {ehEmpate && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-amber-200 text-amber-900">
                                  Empate Técnico Viável
                                </span>
                              )}
                              {!item.elegivel && (
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-red-100 text-red-800">
                                  Inelegível por Lei
                                </span>
                              )}
                            </div>
                            <span className="text-xs text-slate-500 block mt-0.5">
                              {item.statusDescritivo}
                            </span>
                          </div>
                        </div>

                        <div className="sm:text-right">
                          {item.elegivel ? (
                            <div>
                              <div className="font-heading font-extrabold text-xl text-slate-900">
                                R${' '}
                                {item.cargaAnual.toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                                <span className="text-xs font-semibold text-slate-500 ml-1.5">
                                  /ano
                                </span>
                              </div>
                              <div className="text-xs text-slate-600 mt-0.5">
                                Alíquota efetiva: <strong>{item.aliquotaEfetiva}%</strong>
                                {!ehPrimeiro && item.diferencaValor > 0 && (
                                  <span className="text-[#C0392B] font-semibold ml-2">
                                    (+R${' '}
                                    {item.diferencaValor.toLocaleString('pt-BR', {
                                      minimumFractionDigits: 2,
                                    })}
                                    )
                                  </span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="text-xs text-red-700 font-medium">
                              {item.motivoInelegibilidade ||
                                'Ultrapassa os limites legais permitidos'}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {resultado.empateTecnico && (
                <div className="mt-4 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3">
                  <Scale className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div className="text-xs text-amber-900 leading-relaxed">
                    <strong>Atenção ao Empate Técnico:</strong> A diferença financeira entre o{' '}
                    <strong>{resultado.regimeRecomendado}</strong> e o{' '}
                    <strong>{resultado.regimeEmpatado}</strong> é inferior a 3%. Nesses casos,
                    fatores operacionais como retenção de ISS na fonte, direito a créditos
                    tributários por clientes PJ e custo de emissão de declarações costumam
                    desempatar a decisão com mais relevância que a alíquota isolada.
                  </div>
                </div>
              )}
            </div>

            {/* 4. REGRAS DE ANÁLISE APLICADAS À EMPRESA */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
              <div className="mb-6 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-[#145A32]" />
                  <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight">
                    Regras Fiscais Aplicadas à sua Empresa
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Itens da legislação tributária brasileira que influenciaram diretamente este
                  cálculo.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {resultado.regrasAplicadas.map((regra, i) => {
                  const borderCor =
                    regra.tipo === 'sucesso'
                      ? 'border-emerald-200 bg-emerald-50/40'
                      : regra.tipo === 'alerta'
                        ? 'border-amber-200 bg-amber-50/40'
                        : regra.tipo === 'inelegivel'
                          ? 'border-red-200 bg-red-50/40'
                          : 'border-slate-200 bg-slate-50/60'

                  const iconeCor =
                    regra.tipo === 'sucesso'
                      ? 'text-[#2ECC71]'
                      : regra.tipo === 'alerta'
                        ? 'text-amber-500'
                        : regra.tipo === 'inelegivel'
                          ? 'text-red-500'
                          : 'text-[#145A32]'

                  return (
                    <div
                      key={i}
                      className={`p-4 rounded-xl border ${borderCor} flex flex-col justify-between`}
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1.5">
                          {regra.tipo === 'sucesso' ? (
                            <CheckCircle2 className={`w-4 h-4 shrink-0 ${iconeCor}`} />
                          ) : regra.tipo === 'alerta' ? (
                            <AlertTriangle className={`w-4 h-4 shrink-0 ${iconeCor}`} />
                          ) : regra.tipo === 'inelegivel' ? (
                            <AlertCircle className={`w-4 h-4 shrink-0 ${iconeCor}`} />
                          ) : (
                            <Info className={`w-4 h-4 shrink-0 ${iconeCor}`} />
                          )}
                          <h4 className="font-heading font-bold text-sm text-slate-900">
                            {regra.titulo}
                          </h4>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed mb-2">
                          {regra.descricao}
                        </p>
                      </div>
                      <div className="pt-2 border-t border-slate-200/60 text-[11px] font-medium text-slate-700">
                        <strong className="text-slate-900">Impacto:</strong> {regra.impacto}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* 5. SEÇÃO: POR QUE ESTE REGIME? (3 A 5 BULLETS DIDÁTICOS) */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
              <div className="mb-6 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-[#2ECC71]" />
                  <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight">
                    Por que o {resultado.regimeRecomendado} foi o escolhido?
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  Conexão direta entre as informações fornecidas por você e os impactos tributários
                  legais.
                </p>
              </div>

              <div className="space-y-3">
                {resultado.motivosRecomendacao.map((motivo, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-100"
                  >
                    <span className="w-6 h-6 rounded-full bg-emerald-100 text-[#145A32] flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">{motivo}</p>
                  </div>
                ))}
              </div>

              {/* Quando as alternativas fariam sentido */}
              <div className="mt-8 pt-6 border-t border-slate-100">
                <h4 className="font-heading font-bold text-base text-slate-900 mb-1">
                  Quando os outros regimes passariam a valer a pena?
                </h4>
                <p className="text-xs text-slate-500 mb-4">
                  Condições de mercado e operação que justificariam mudar para as opções
                  alternativas.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {resultado.alternativas.map((alt) => {
                    const isRecomendado = alt.regime === resultado.regimeRecomendado
                    return (
                      <div
                        key={alt.regime}
                        className={`p-4 rounded-xl border ${
                          isRecomendado
                            ? 'border-[#2ECC71] bg-emerald-50/40'
                            : 'border-slate-200 bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <strong className="font-heading font-bold text-sm text-slate-900">
                            {alt.regime}
                          </strong>
                          {isRecomendado && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#2ECC71] text-[#0A1A13]">
                              Atual escolha
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed mb-3">
                          <strong className="text-slate-700">Quando vale a pena:</strong>{' '}
                          {alt.quandoValeAPena}
                        </p>
                        <div className="text-[11px] text-slate-500 pt-2 border-t border-slate-200">
                          <strong className="text-slate-700">Neste cenário:</strong>{' '}
                          {alt.statusNesteCenario}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>

            {/* 6. GATILHOS QUE PODEM MUDAR A RECOMENDAÇÃO */}
            {resultado.gatilhosMudanca.length > 0 && (
              <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
                <div className="mb-6 pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Zap className="w-5 h-5 text-amber-500" />
                    <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight">
                      Gatilhos de Atenção que Podem Mudar a Recomendação
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    Fatores dinâmicos na operação da sua empresa que devem ser monitorados
                    trimestralmente.
                  </p>
                </div>

                <div className="space-y-3">
                  {resultado.gatilhosMudanca.map((gatilho, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/30 flex items-start gap-3"
                    >
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h4 className="font-heading font-bold text-sm text-slate-900">
                            {gatilho.titulo}
                          </h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                            Condição: {gatilho.condicao}
                          </span>
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          {gatilho.descricao}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* GRÁFICO COMPARATIVO DE BARRAS DOS 3 REGIMES */}
            <div className="bg-white rounded-[24px] p-6 sm:p-8 shadow-xl border border-slate-200">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-heading font-bold text-xl text-slate-900 tracking-tight">
                    Comparativo Visual de Carga Tributária Anual
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Projeção anual de impostos e alíquotas efetivas sobre R${' '}
                    {formData.rbt12.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#2ECC71]" />
                  <span className="text-xs font-semibold text-slate-600">Recomendado</span>
                </div>
              </div>

              {/* Grid das barras */}
              <div className="space-y-6">
                {[resultado.simples, resultado.presumido, resultado.real].map((regime) => {
                  const isRecomendado = regime.nome === resultado.regimeRecomendado
                  const percentLargura = regime.elegivel
                    ? Math.max(12, Math.round((regime.cargaAnual / maxCarga) * 100))
                    : 100

                  return (
                    <div
                      key={regime.nome}
                      className={`p-5 rounded-2xl border transition-all ${
                        isRecomendado
                          ? 'border-[#2ECC71] bg-emerald-50/40 ring-2 ring-[#2ECC71]/30 shadow-sm'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2.5">
                          <h4 className="font-heading font-bold text-base text-slate-900">
                            {regime.nome}
                          </h4>
                          {isRecomendado && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#2ECC71] text-[#0A1A13]">
                              Mais Econômico
                            </span>
                          )}
                          {!regime.elegivel && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600 border border-slate-300">
                              Não Elegível
                            </span>
                          )}
                        </div>

                        <div className="text-right">
                          {regime.elegivel ? (
                            <div>
                              <span className="font-heading font-extrabold text-lg sm:text-xl text-slate-900">
                                R${' '}
                                {regime.cargaAnual.toLocaleString('pt-BR', {
                                  minimumFractionDigits: 2,
                                  maximumFractionDigits: 2,
                                })}
                              </span>
                              <span className="text-xs font-semibold text-slate-500 ml-2">
                                ({regime.aliquotaEfetiva}% efetivo)
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs font-medium text-slate-500 italic">
                              {regime.motivoInelegibilidade || 'Acima do limite legal'}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Barra visual proporcional */}
                      {regime.elegivel ? (
                        <div className="w-full bg-slate-100 h-6 rounded-xl overflow-hidden p-0.5">
                          <div
                            className={`h-full rounded-lg transition-all duration-700 flex items-center justify-end pr-2 text-[11px] font-bold ${
                              isRecomendado
                                ? 'bg-gradient-to-r from-[#145A32] to-[#2ECC71] text-white shadow-sm'
                                : 'bg-slate-300 text-slate-700'
                            }`}
                            style={{ width: `${percentLargura}%` }}
                          >
                            <span>{regime.aliquotaEfetiva}%</span>
                          </div>
                        </div>
                      ) : (
                        <div className="w-full bg-slate-100 h-6 rounded-xl overflow-hidden flex items-center px-3 text-[11px] text-slate-400">
                          Inelegível pela receita bruta anual informada
                        </div>
                      )}

                      {/* Descrição curta didática */}
                      <p className="text-xs text-slate-600 mt-3 leading-relaxed">
                        {regime.descricaoCurta}
                      </p>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* SEÇÃO RETRÁTIL: VER DETALHAMENTO TÉCNICO COMPLETO */}
            <div className="bg-white rounded-[24px] p-6 shadow-md border border-slate-200">
              <button
                type="button"
                onClick={() => setMostrarDetalhesTecnicos((prev) => !prev)}
                className="w-full flex items-center justify-between text-left group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-emerald-50 flex items-center justify-center text-[#145A32] transition-colors">
                    <FileSpreadsheet className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-heading font-bold text-base text-slate-900 group-hover:text-[#145A32] transition-colors">
                      {mostrarDetalhesTecnicos
                        ? 'Ocultar Detalhamento Técnico'
                        : 'Ver Detalhamento Técnico Completo dos Tributos'}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Abra para conferir memória de cálculo de IRPJ, CSLL, PIS, COFINS, ISS/ICMS e
                      anexos do Simples.
                    </p>
                  </div>
                </div>

                <div className="w-8 h-8 rounded-full bg-slate-100 group-hover:bg-[#2ECC71]/20 flex items-center justify-center text-slate-600 transition-colors">
                  {mostrarDetalhesTecnicos ? (
                    <ChevronUp className="w-4 h-4" />
                  ) : (
                    <ChevronDown className="w-4 h-4" />
                  )}
                </div>
              </button>

              {mostrarDetalhesTecnicos && (
                <div className="mt-6 pt-6 border-t border-slate-100 space-y-6 animate-fade-in">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Card Simples */}
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
                      <div className="flex items-center justify-between mb-3">
                        <h5 className="font-heading font-bold text-sm text-slate-900">
                          Simples Nacional (DAS)
                        </h5>
                        <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          Unificado
                        </span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Tabela aplicada:</span>
                          <strong className="text-slate-800 text-right">
                            {resultado.simples.detalhes.anexoUtilizado || 'Anexo padrão'}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Fator R apurado:</span>
                          <strong className="text-slate-800">
                            {resultado.fatorR}% (
                            {resultado.fatorRElegivelAnexoIII ? 'Anexo III' : 'Anexo V'})
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Folha mensal:</span>
                          <strong className="text-slate-800">
                            R$ {formData.folhaMensal.toLocaleString('pt-BR')}/mês
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Carga estimada anual:</span>
                          <strong className="text-slate-900">
                            {resultado.simples.elegivel
                              ? `R$ ${resultado.simples.cargaAnual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : 'Inelegível'}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Teto federal:</span>
                          <span className="text-slate-800">R$ 4,8 milhões/ano</span>
                        </div>
                      </div>
                    </div>

                    {/* Card Presumido */}
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
                      <div className="flex items-center justify-between mb-3">
                        <h5 className="font-heading font-bold text-sm text-slate-900">
                          Lucro Presumido
                        </h5>
                        <span className="text-[11px] font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded-full">
                          Cumulativo
                        </span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">PIS + COFINS:</span>
                          <strong className="text-slate-800">3,65% fixo</strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">IRPJ estimado:</span>
                          <strong className="text-slate-800">
                            {resultado.presumido.detalhes.irpj
                              ? `R$ ${resultado.presumido.detalhes.irpj.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : '—'}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">CSLL estimada:</span>
                          <strong className="text-slate-800">
                            {resultado.presumido.detalhes.csll
                              ? `R$ ${resultado.presumido.detalhes.csll.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : '—'}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">
                            ICMS / ISS (UF {formData.ufOrigem}):
                          </span>
                          <strong className="text-slate-800">
                            {resultado.presumido.detalhes.icmsOuIss
                              ? `R$ ${resultado.presumido.detalhes.icmsOuIss.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : '—'}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Alíquota ICMS UF:</span>
                          <strong className="text-slate-800">
                            {obterAliquotaIcmsUf(formData.ufOrigem).toFixed(1)}%
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Teto federal:</span>
                          <span className="text-slate-800">R$ 78 milhões/ano</span>
                        </div>
                      </div>
                    </div>

                    {/* Card Real */}
                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200">
                      <div className="flex items-center justify-between mb-3">
                        <h5 className="font-heading font-bold text-sm text-slate-900">
                          Lucro Real
                        </h5>
                        <span className="text-[11px] font-bold text-slate-700 bg-slate-200 px-2 py-0.5 rounded-full">
                          Não Cumulativo
                        </span>
                      </div>
                      <div className="space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-500">Margem aplicada:</span>
                          <strong className="text-slate-800">
                            {formData.margemLucro}% estimada
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">IRPJ estimado:</span>
                          <strong className="text-slate-800">
                            {resultado.real.detalhes.irpj
                              ? `R$ ${resultado.real.detalhes.irpj.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : '—'}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">CSLL estimada:</span>
                          <strong className="text-slate-800">
                            {resultado.real.detalhes.csll
                              ? `R$ ${resultado.real.detalhes.csll.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : '—'}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">PIS/COFINS (9,25% c/ créditos):</span>
                          <strong className="text-slate-800">
                            {resultado.real.detalhes.pisCofins
                              ? `R$ ${resultado.real.detalhes.pisCofins.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                              : '—'}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Despesas c/ créditos:</span>
                          <strong className="text-emerald-700">
                            R$ {formData.despesasCreditos.toLocaleString('pt-BR')}/mês
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-500">Obrigatório acima de:</span>
                          <span className="text-slate-800">R$ 78 milhões</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* SEÇÃO CTA / BOTÃO FALAR COM ESPECIALISTA */}
            <div className="bg-gradient-to-r from-[#145A32] to-[#0A1A13] text-white rounded-[24px] p-8 sm:p-10 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="max-w-xl">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider text-[#2ECC71] bg-white/10 mb-2">
                  Próximo Passo Recomendado
                </span>
                <h3 className="font-heading font-bold text-2xl sm:text-3xl text-white tracking-tight">
                  Valide este enquadramento com nossos analistas especialistas
                </h3>
                <p className="text-slate-300 text-sm mt-2 leading-relaxed">
                  Nosso time realiza uma auditoria aprofundada das notas fiscais, despesas e folhas
                  da sua empresa para garantir a menor carga tributária com risco zero.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto">
                <button
                  type="button"
                  onClick={handleBaixarPDF}
                  disabled={isGerandoPDF}
                  className={`px-6 py-4 rounded-xl font-heading font-semibold text-sm sm:text-base transition-all duration-200 flex items-center justify-center gap-2 whitespace-nowrap shadow-sm disabled:opacity-70 ${
                    !podeBaixarPdfDiagnostico
                      ? 'bg-[#D4AF37]/20 border border-[#D4AF37] text-[#D4AF37] hover:bg-[#D4AF37]/30'
                      : 'text-white bg-white/15 hover:bg-white/25 border border-white/25 hover:border-white/50'
                  }`}
                  title={
                    !podeBaixarPdfDiagnostico
                      ? 'Recurso exclusivo do Plano Premium'
                      : 'Baixar dossiê em PDF'
                  }
                >
                  {isGerandoPDF ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin text-[#2ECC71]" />
                      <span>Gerando PDF...</span>
                    </>
                  ) : !podeBaixarPdfDiagnostico ? (
                    <>
                      <Lock className="w-5 h-5 text-[#D4AF37]" />
                      <span>Baixar Relatório em PDF (Premium)</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-5 h-5 text-[#2ECC71]" />
                      <span>Gerar parecer do diagnóstico</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleFalarEspecialista}
                  disabled={isLeadSubmitting || leadEnviado}
                  className="px-7 py-4 rounded-xl font-heading font-semibold text-sm sm:text-base text-[#0A1A13] bg-[#2ECC71] hover:bg-[#27AE60] shadow-[0_6px_20px_rgba(46,204,113,0.4)] hover:shadow-[0_10px_30px_rgba(46,204,113,0.55)] transition-all duration-200 hover:-translate-y-0.5 btn-press flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-80"
                >
                  {isLeadSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Enviando dados...</span>
                    </>
                  ) : leadEnviado ? (
                    <>
                      <CheckCircle2 className="w-5 h-5" />
                      <span>Solicitação Enviada!</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      <span>Falar com um Especialista</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={reiniciarDiagnostico}
                  className="px-4 py-4 rounded-xl border border-white/20 hover:border-white text-slate-200 hover:text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
                  title="Reiniciar Simulação"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Novo Cálculo</span>
                </button>
              </div>
            </div>

            {/* LIMITAÇÕES E CUIDADOS NA ORIENTAÇÃO (OBRIGATÓRIO) */}
            <div className="p-6 rounded-[24px] bg-amber-50/80 border border-amber-300 shadow-sm">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-2 text-xs text-amber-950 leading-relaxed">
                  <h4 className="font-heading font-bold text-sm text-amber-900">
                    Limitações e Cuidados na Orientação Tributária (Aviso Legal Obrigatório)
                  </h4>
                  <p>
                    <strong>Natureza Estimativa e Regulamentação Pendente:</strong> Este diagnóstico
                    é uma ferramenta de simulação preliminar e comparativa baseada nos dados
                    fornecidos pelo usuário e no marco legal da Reforma Tributária (EC 132/2023, LC
                    214/2025 e ADCT).{' '}
                    <strong>
                      As alíquotas de referência da CBS (~8,8%) e do IBS (~17,7%) foram projetadas a
                      partir dos tetos constitucionais e ainda dependem de resolução final pelo
                      Senado Federal e pelo Comitê Gestor do IBS (CGIBS). Esta simulação não
                      substitui a orientação contábil individualizada nem dispensa o parecer formal
                      de um analista ou contabilista habilitado no CRC.
                    </strong>
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-amber-900/90">
                    <li>
                      <strong>Janelas de Opção Semestral do Simples Híbrido:</strong> Conforme o
                      art. 41, §3º da LC 214/2025, a opção por recolher IBS e CBS pelo regime
                      regular é manifestada em janelas semestrais (março e setembro), com efeitos no
                      semestre seguinte — e admite renúncia na janela posterior.
                    </li>
                    <li>
                      <strong>Sublimite Estadual de R$ 3,6M:</strong> Empresas com faturamento entre
                      R$ 3,6M e R$ 4,8M recolhem o IBS/ICMS obrigatoriamente por fora do DAS no
                      regime regular com débitos e créditos.
                    </li>
                    <li>
                      <strong>CNAEs impeditivos e vedações legais:</strong> Atividades específicas,
                      composições societárias ou débitos com a União, Estados e Municípios continuam
                      vedando o Simples Nacional.
                    </li>
                    <li>
                      <strong>Créditos e não-cumulatividade ampla:</strong> No novo sistema de
                      IBS/CBS, o crédito é pleno sobre todas as aquisições da pessoa jurídica,
                      condicionado ao recolhimento pelo fornecedor (split payment).
                    </li>
                  </ul>
                  <p className="pt-2 border-t border-amber-200/80 text-[11px] text-amber-800">
                    Para validar com total segurança jurídica e risco zero antes da virada do
                    exercício fiscal, consulte gratuitamente nosso time de especialistas através do
                    botão acima.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* DIÁLOGO DE CONFIRMAÇÃO DO CONTATO COM ESPECIALISTA */}
      <Dialog open={isEspecialistaModalOpen} onOpenChange={setIsEspecialistaModalOpen}>
        <DialogContent className="sm:max-w-md bg-white border-none rounded-2xl p-6 sm:p-8 text-center shadow-2xl">
          <div className="mx-auto w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mb-4 text-[#2ECC71]">
            <CheckCircle2 className="w-10 h-10 stroke-[2.5]" />
          </div>
          <DialogHeader>
            <DialogTitle className="font-heading font-bold text-2xl text-slate-900 text-center">
              Diagnóstico registrado com sucesso!
            </DialogTitle>
            <DialogDescription className="text-slate-600 text-sm mt-2 text-center">
              Nossa equipe tributária já recebeu os parâmetros da{' '}
              <strong>{formData.empresa}</strong> (regime sugerido:{' '}
              <strong className="text-[#145A32]">{resultado?.regimeRecomendado}</strong>).
              Entraremos em contato via WhatsApp ou e-mail com a validação completa.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <Button
              variant="outline"
              onClick={() => setIsEspecialistaModalOpen(false)}
              className="rounded-xl"
            >
              Ver Resultado Novamente
            </Button>
            <Link
              to={`/agendamento?origem=diagnostico_tributario&assunto=${encodeURIComponent(
                `Apresentação do Diagnóstico da Empresa ${formData.empresa}`,
              )}`}
              onClick={() => setIsEspecialistaModalOpen(false)}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-bold text-[#07132B] bg-[#D4AF37] hover:bg-[#c49f2e] transition-colors shadow-md"
            >
              Agendar Reunião na Agenda
            </Link>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL DE PAYWALL FREEMIUM */}
      <PaywallModal
        open={paywallModalOpen}
        onOpenChange={setPaywallModalOpen}
        motivo={paywallMotivo}
      />
    </div>
  )
}
