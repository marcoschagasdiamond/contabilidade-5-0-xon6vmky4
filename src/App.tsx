/* Main App Component - Handles routing (using react-router-dom), query client and other providers */
import React from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { Toaster } from '@/components/ui/toaster'
import { Toaster as Sonner } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider, useAuth } from '@/context/AuthContext'
import { DadosEmpresaProvider } from '@/context/DadosEmpresaContext'
import { ClienteAtivoProvider } from '@/context/ClienteAtivoContext'
import { MarcaProvider } from '@/context/MarcaEscritorioContext'
import PersonalizacaoMarca from './pages/PersonalizacaoMarca'
import Layout from './components/Layout'
import ScrollToTop from './components/ScrollToTop'

// Pages
import Index from './pages/Index'
import Servicos from './pages/Servicos'
import ContabilidadeDigital from './pages/ContabilidadeDigital'
import GestaoFiscalTributaria from './pages/GestaoFiscalTributaria'
import DepartamentoPessoal from './pages/DepartamentoPessoal'
import ConsultoriaFinanceira from './pages/ConsultoriaFinanceira'
import PlanejamentoSucessorio from './pages/PlanejamentoSucessorio'
import AssessoriaTributaria from './pages/AssessoriaTributaria'
import TreinamentoCapacitacao from './pages/TreinamentoCapacitacao'
import BpoContabil from './pages/BpoContabil'
import BackOffice50 from './pages/BackOffice50'
import GestaoRecebiveis from './pages/GestaoRecebiveis'
import Diagnostico360Servico from './pages/Diagnostico360Servico'
import NegociacaoCreditosPrecatorios from './pages/NegociacaoCreditosPrecatorios'
import RecuperacaoEmpresasDividas from './pages/RecuperacaoEmpresasDividas'
import CancelamentoNfIbsCbs from './pages/CancelamentoNfIbsCbs'
import MercadoCreditos from './pages/MercadoCreditos'
import Blog from './pages/Blog'
import BlogPost from './pages/BlogPost'
import Contato from './pages/Contato'
import PoliticaPrivacidade from './pages/PoliticaPrivacidade'
import TermosDeUso from './pages/TermosDeUso'
import Login from './pages/Login'
import Cadastro from './pages/Cadastro'
import RecuperarSenha from './pages/RecuperarSenha'
import RedefinirSenha from './pages/RedefinirSenha'
import MinhaConta from './pages/MinhaConta'
import DadosEscritorio from './pages/DadosEscritorio'
import Admin from './pages/Admin'
import ValidacaoRtc from './pages/ValidacaoRtc'
import Carteira, { RedirecionarParaCarteira } from './pages/Carteira'
import DetalheCliente from './pages/DetalheCliente'
import Crm from './pages/Crm'
import FichaClienteCrm from './pages/FichaClienteCrm'
import Metas from './pages/Metas'
import DiagnosticosHub from './pages/DiagnosticosHub'
import DiagnosticoConfiguracoes from './pages/DiagnosticoConfiguracoes'
import Diagnostico360 from './pages/Diagnostico360'
import DiagnosticoAutoavaliacao from './pages/DiagnosticoAutoavaliacao'
import DiagnosticoTransicao from './pages/DiagnosticoTransicao'
import DiagnosticoRegimes from './pages/DiagnosticoRegimes'
import Diagnostico from './pages/Diagnostico'
import DiagnosticoFornecedores from './pages/DiagnosticoFornecedores'
import DiagnosticoRelatorioConsolidado from './pages/DiagnosticoRelatorioConsolidado'
import CalculadoraIbsCbs from './pages/CalculadoraIbsCbs'
import RecuperadorCreditos from './pages/RecuperadorCreditos'
import DashboardSimulacoes from './pages/DashboardSimulacoes'
import MeusRelatorios from './pages/MeusRelatorios'
import DadosEmpresa from './pages/DadosEmpresa'
import Onboarding from './pages/Onboarding'
import ChecklistAdequacao from './pages/ChecklistAdequacao'
import Planos from './pages/Planos'
import Agendamento from './pages/Agendamento'
import Manual from './pages/Manual'
import NotFound from './pages/NotFound'
import { analistaPossuiEscritorioPreenchido, gateEscritorioDispensado } from './services/escritorio'

// Reforma Tributária (Diamond Group)
import Legislacao from './pages/Legislacao'
import ReformaTributariaHub from './pages/reforma/ReformaTributariaHub'
import ConsultaNcmNbs from './pages/ConsultaNcmNbs'
import SubpageVisaoGeral from './pages/reforma/SubpageVisaoGeral'
import SubpageCalendario from './pages/reforma/SubpageCalendario'
import SubpageDicionario from './pages/reforma/SubpageDicionario'
import SubpageImpactoSetor from './pages/reforma/SubpageImpactoSetor'
import SubpageExcecoes from './pages/reforma/SubpageExcecoes'
import SubpagePainelCarteira from './pages/reforma/SubpagePainelCarteira'
import SubpageSplitPayment from './pages/reforma/SubpageSplitPayment'
import SubpageReformaNaPratica from './pages/reforma/SubpageReformaNaPratica'
import SubpageGlossarioFontes from './pages/reforma/SubpageGlossarioFontes'
import CasosPraticosReforma from './pages/reforma/CasosPraticosReforma'
import ImportadorCasosReforma from './pages/reforma/ImportadorCasosReforma'
import MatrizArtigos from './pages/MatrizArtigos'
import SimplesReforma from './pages/SimplesReforma'
import ServicosReformaConsulta from './pages/ServicosReformaConsulta'

// Guarda de rota autenticada (exige usuário logado e não renderiza nada do conteúdo antes da validação)
function RotaAutenticada({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  // Evita falso deslogado durante hidratação/inicialização do AuthStore
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-[#2ECC71] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  // Sem sessão autenticada, redireciona para /login sem renderizar os dados filhos em cache
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <>{children}</>
}

// Rota protegida genérica (exige usuário logado)
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return <RotaAutenticada>{children}</RotaAutenticada>
}

// Rota protegida exclusiva para Analista / Admin (bloqueia perfil Empresário)
function AnalistaRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isEmpresario } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-[#2ECC71] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // Se for empresário, redireciona para a sua área restrita Minha Conta
  if (isEmpresario) {
    return <Navigate to="/minha-conta" replace />
  }

  // Gate leve do primeiro acesso do Analista (não bloqueia na página /dados-escritorio)
  if (location.pathname !== '/dados-escritorio') {
    if (!analistaPossuiEscritorioPreenchido() && !gateEscritorioDispensado()) {
      return (
        <Navigate
          to={`/dados-escritorio?redirect=${encodeURIComponent(location.pathname + location.search)}`}
          replace
        />
      )
    }
  }

  return <>{children}</>
}

// Rota protegida exclusiva para Admin
function AdminRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, isAdmin } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-8 h-8 border-4 border-[#2ECC71] border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (!isAdmin) {
    return <Navigate to="/minha-conta" replace />
  }

  return <>{children}</>
}

const App = () => (
  <BrowserRouter>
    <ScrollToTop />
    <AuthProvider>
      <TooltipProvider>
        <ClienteAtivoProvider>
          <MarcaProvider>
            <DadosEmpresaProvider>
              <Toaster />
              <Sonner />
              <Routes>
                <Route element={<Layout />}>
                  {/* Landing page principal */}
                  <Route path="/" element={<Index />} />
                  {/* Redirecionamento da URL antiga /sobre para a seção na Home /#sobre */}
                  <Route path="/sobre" element={<Navigate to="/#sobre" replace />} />
                  {/* Páginas institucionais */}
                  <Route path="/servicos" element={<Servicos />} />
                  <Route path="/servicos/diagnostico-360" element={<Diagnostico360Servico />} />
                  <Route
                    path="/servicos/contabilidade-digital"
                    element={<ContabilidadeDigital />}
                  />
                  <Route
                    path="/contabilidade-digital"
                    element={<Navigate to="/servicos/contabilidade-digital" replace />}
                  />
                  <Route
                    path="/servicos/gestao-fiscal-tributaria"
                    element={<GestaoFiscalTributaria />}
                  />
                  <Route
                    path="/gestao-fiscal-tributaria"
                    element={<Navigate to="/servicos/gestao-fiscal-tributaria" replace />}
                  />
                  <Route path="/servicos/departamento-pessoal" element={<DepartamentoPessoal />} />
                  <Route
                    path="/departamento-pessoal"
                    element={<Navigate to="/servicos/departamento-pessoal" replace />}
                  />
                  <Route
                    path="/servicos/consultoria-financeira"
                    element={<ConsultoriaFinanceira />}
                  />
                  <Route
                    path="/consultoria-financeira"
                    element={<Navigate to="/servicos/consultoria-financeira" replace />}
                  />
                  <Route
                    path="/servicos/planejamento-sucessorio"
                    element={<PlanejamentoSucessorio />}
                  />
                  <Route
                    path="/planejamento-sucessorio"
                    element={<Navigate to="/servicos/planejamento-sucessorio" replace />}
                  />
                  <Route
                    path="/servicos/assessoria-tributaria"
                    element={<AssessoriaTributaria />}
                  />
                  <Route
                    path="/assessoria-tributaria"
                    element={<Navigate to="/servicos/assessoria-tributaria" replace />}
                  />
                  <Route path="/servicos/treinamento" element={<TreinamentoCapacitacao />} />
                  <Route
                    path="/treinamento"
                    element={<Navigate to="/servicos/treinamento" replace />}
                  />
                  <Route path="/servicos/bpo-contabil" element={<BpoContabil />} />
                  <Route
                    path="/bpo-contabil"
                    element={<Navigate to="/servicos/bpo-contabil" replace />}
                  />
                  <Route path="/servicos/back-office-50" element={<BackOffice50 />} />
                  <Route
                    path="/back-office-50"
                    element={<Navigate to="/servicos/back-office-50" replace />}
                  />
                  <Route path="/servicos/gestao-recebiveis" element={<GestaoRecebiveis />} />
                  <Route
                    path="/gestao-recebiveis"
                    element={<Navigate to="/servicos/gestao-recebiveis" replace />}
                  />
                  <Route
                    path="/servicos/negociacao-creditos-precatorios"
                    element={<NegociacaoCreditosPrecatorios />}
                  />
                  <Route
                    path="/negociacao-creditos-precatorios"
                    element={<Navigate to="/servicos/negociacao-creditos-precatorios" replace />}
                  />
                  <Route
                    path="/servicos/recuperacao-empresas-dividas"
                    element={<RecuperacaoEmpresasDividas />}
                  />
                  <Route
                    path="/recuperacao-empresas-dividas"
                    element={<Navigate to="/servicos/recuperacao-empresas-dividas" replace />}
                  />
                  <Route
                    path="/recuperacao-empresas"
                    element={<Navigate to="/servicos/recuperacao-empresas-dividas" replace />}
                  />
                  <Route
                    path="/servicos/cancelamento-nf-ibs-cbs"
                    element={<CancelamentoNfIbsCbs />}
                  />
                  <Route path="/mercado-creditos" element={<MercadoCreditos />} />
                  <Route path="/reforma-tributaria" element={<ReformaTributariaHub />} />
                  <Route path="/legislacao" element={<Legislacao />} />
                  {/* Redirecionamentos da rota antiga Radar de Alertas para /legislacao */}
                  <Route path="/radar-alertas" element={<Navigate to="/legislacao" replace />} />
                  <Route path="/radar" element={<Navigate to="/legislacao" replace />} />
                  <Route path="/radar-de-alertas" element={<Navigate to="/legislacao" replace />} />
                  <Route path="/alertas" element={<Navigate to="/legislacao" replace />} />
                  <Route path="/calculadora-ibs-cbs" element={<CalculadoraIbsCbs />} />
                  <Route path="/recuperador-creditos" element={<RecuperadorCreditos />} />
                  <Route
                    path="/dashboard-simulacoes"
                    element={
                      <RotaAutenticada>
                        <DashboardSimulacoes />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/meus-relatorios"
                    element={
                      <RotaAutenticada>
                        <MeusRelatorios />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/dados-empresa"
                    element={
                      <RotaAutenticada>
                        <DadosEmpresa />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/onboarding"
                    element={
                      <RotaAutenticada>
                        <Onboarding />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/agendamento"
                    element={
                      <RotaAutenticada>
                        <Agendamento />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/manual"
                    element={
                      <RotaAutenticada>
                        <Manual />
                      </RotaAutenticada>
                    }
                  />
                  <Route path="/planos" element={<Planos />} />
                  {/* Checklist de Adequação à Reforma Tributária (card no hub /reforma-tributaria) */}
                  <Route
                    path="/checklist-adequacao"
                    element={
                      <RotaAutenticada>
                        <ChecklistAdequacao />
                      </RotaAutenticada>
                    }
                  />
                  {/* Base de Casos Práticos da Reforma Tributária (coleção casos_reforma,
                    importada pelo usuário; consulta com filtros combináveis + selos de
                    atualização). Mesmo padrão de acesso das demais telas da reforma. */}
                  <Route
                    path="/reforma-tributaria/casos"
                    element={
                      <RotaAutenticada>
                        <CasosPraticosReforma />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/reforma-tributaria/casos/importar"
                    element={
                      <RotaAutenticada>
                        <ImportadorCasosReforma />
                      </RotaAutenticada>
                    }
                  />
                  {/* Consulta NCM/NBS/cClassTrib — ficha ANTES × DEPOIS (catálogos curados; card no hub) */}
                  <Route
                    path="/consulta-ncm-nbs"
                    element={
                      <RotaAutenticada>
                        <ConsultaNcmNbs />
                      </RotaAutenticada>
                    }
                  />
                  {/* Simples na Reforma 2027 — calculadora DAS com partilha CBS/IBS
                      (coleções simples_reforma_anexos/faixas, migração 0116; card no hub) */}
                  <Route
                    path="/simples-reforma"
                    element={
                      <RotaAutenticada>
                        <SimplesReforma />
                      </RotaAutenticada>
                    }
                  />
                  {/* Serviços na Reforma — Consulta por item LC 116 / NBS (Fatia 1; sem card no hub por ora) */}
                  <Route
                    path="/servicos-reforma-consulta"
                    element={
                      <RotaAutenticada>
                        <ServicosReformaConsulta />
                      </RotaAutenticada>
                    }
                  />
                  {/* Consulta Artigo a Artigo da Reforma (coleção matriz_artigos; card no hub) */}
                  <Route
                    path="/reforma-tributaria/artigos"
                    element={
                      <RotaAutenticada>
                        <MatrizArtigos />
                      </RotaAutenticada>
                    }
                  />
                  <Route path="/reforma-tributaria/visao-geral" element={<SubpageVisaoGeral />} />
                  <Route path="/reforma-tributaria/calendario" element={<SubpageCalendario />} />
                  <Route path="/reforma-tributaria/dicionario" element={<SubpageDicionario />} />
                  <Route
                    path="/reforma-tributaria/impacto-por-setor"
                    element={<SubpageImpactoSetor />}
                  />
                  <Route path="/reforma-tributaria/excecoes" element={<SubpageExcecoes />} />
                  {/* Redirecionamentos: módulos 6 e 7 da reforma migrados para a trilha oficial de diagnósticos */}
                  <Route
                    path="/reforma-tributaria/comparador"
                    element={<Navigate to="/diagnostico-regimes" replace />}
                  />
                  <Route
                    path="/reforma-tributaria/diagnostico-reforma"
                    element={<Navigate to="/diagnostico-transicao" replace />}
                  />
                  <Route
                    path="/reforma-tributaria/painel-carteira"
                    element={<SubpagePainelCarteira />}
                  />
                  <Route
                    path="/reforma-tributaria/split-payment"
                    element={<SubpageSplitPayment />}
                  />
                  <Route
                    path="/reforma-tributaria/reforma-na-pratica"
                    element={<SubpageReformaNaPratica />}
                  />
                  <Route
                    path="/reforma-tributaria/kit-precificacao"
                    element={<Navigate to="/reforma-tributaria" replace />}
                  />
                  <Route
                    path="/reforma-tributaria/glossario"
                    element={<SubpageGlossarioFontes />}
                  />
                  {/* CRM e Carteira de Clientes do Analista (Restrita a Analistas, Master e Admin) */}
                  <Route
                    path="/crm"
                    element={
                      <AnalistaRoute>
                        <Crm />
                      </AnalistaRoute>
                    }
                  />
                  <Route
                    path="/metas"
                    element={
                      <AnalistaRoute>
                        <Metas />
                      </AnalistaRoute>
                    }
                  />
                  <Route
                    path="/crm/cliente/:id"
                    element={
                      <AnalistaRoute>
                        <FichaClienteCrm />
                      </AnalistaRoute>
                    }
                  />
                  <Route
                    path="/carteira"
                    element={
                      <AnalistaRoute>
                        <Carteira />
                      </AnalistaRoute>
                    }
                  />
                  {/* Rota antiga "Meus Clientes" — redireciona para a Carteira unificada */}
                  <Route
                    path="/clientes"
                    element={
                      <AnalistaRoute>
                        <RedirecionarParaCarteira />
                      </AnalistaRoute>
                    }
                  />
                  <Route
                    path="/clientes/:id"
                    element={
                      <AnalistaRoute>
                        <DetalheCliente />
                      </AnalistaRoute>
                    }
                  />{' '}
                  {/* Hub e Trilha dos Diagnósticos Tributários */}
                  <Route path="/diagnosticos" element={<DiagnosticosHub />} />
                  <Route
                    path="/diagnosticos/configuracoes"
                    element={
                      <RotaAutenticada>
                        <DiagnosticoConfiguracoes />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico-configuracoes"
                    element={
                      <RotaAutenticada>
                        <DiagnosticoConfiguracoes />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico-360"
                    element={
                      <RotaAutenticada>
                        <Diagnostico360 />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico-autoavaliacao"
                    element={
                      <RotaAutenticada>
                        <DiagnosticoAutoavaliacao />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico-transicao"
                    element={
                      <RotaAutenticada>
                        <DiagnosticoTransicao />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico-regimes"
                    element={
                      <RotaAutenticada>
                        <DiagnosticoRegimes />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico"
                    element={
                      <RotaAutenticada>
                        <Diagnostico />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico-fornecedores"
                    element={
                      <RotaAutenticada>
                        <DiagnosticoFornecedores />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico/relatorio"
                    element={
                      <RotaAutenticada>
                        <DiagnosticoRelatorioConsolidado />
                      </RotaAutenticada>
                    }
                  />
                  <Route
                    path="/diagnostico-relatorio"
                    element={
                      <RotaAutenticada>
                        <DiagnosticoRelatorioConsolidado />
                      </RotaAutenticada>
                    }
                  />
                  <Route path="/blog" element={<Blog />} />{' '}
                  <Route path="/blog/:slug" element={<BlogPost />} />
                  <Route path="/contato" element={<Contato />} />
                  <Route path="/politica-de-privacidade" element={<PoliticaPrivacidade />} />
                  <Route path="/termos-de-uso" element={<TermosDeUso />} />
                  {/* Autenticação & Conta do Cliente */}
                  <Route path="/login" element={<Login />} />
                  <Route path="/cadastro" element={<Cadastro />} />
                  <Route path="/recuperar-senha" element={<RecuperarSenha />} />
                  <Route path="/redefinir-senha" element={<RedefinirSenha />} />
                  <Route
                    path="/dados-escritorio"
                    element={
                      <AnalistaRoute>
                        <DadosEscritorio />
                      </AnalistaRoute>
                    }
                  />
                  <Route
                    path="/minha-conta"
                    element={
                      <ProtectedRoute>
                        <MinhaConta />
                      </ProtectedRoute>
                    }
                  />
                  {/* White-label — painel de personalização da marca do escritório (analista/master) */}
                  <Route
                    path="/personalizacao-marca"
                    element={
                      <AnalistaRoute>
                        <PersonalizacaoMarca />
                      </AnalistaRoute>
                    }
                  />
                  {/* Conferência Oficial RTC (exclusiva master) */}
                  <Route path="/validacao-rtc" element={<ValidacaoRtc />} />
                  {/* Rota Protegida Admin */}
                  <Route
                    path="/admin"
                    element={
                      <AdminRoute>
                        <Admin />
                      </AdminRoute>
                    }
                  />
                </Route>

                {/* 404 */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </DadosEmpresaProvider>
          </MarcaProvider>
        </ClienteAtivoProvider>
      </TooltipProvider>
    </AuthProvider>
  </BrowserRouter>
)

export default App
