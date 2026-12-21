import React, { useState, useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  pesquisarLegislacao,
  ItemLegislacao,
  dispararVarreduraRadar,
  RespostaVarreduraRadar,
  listarParametrosTributarios,
  ParametroTributario,
  listarNotificacoesTributarias,
  marcarNotificacaoComoLida,
  NotificacaoTributaria,
} from '@/services/radarTributario'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { useToast } from '@/hooks/use-toast'
import { useAuth } from '@/context/AuthContext'
import PainelFontesRadar from '@/components/legislacao/PainelFontesRadar'
import { CardExplicacaoLegislacao } from '@/components/legislacao/CardExplicacaoLegislacao'
import SecaoDuplaAcaoFinal from '@/components/common/SecaoDuplaAcaoFinal'
import { derivarChaveNorma } from '@/services/explicadorLegislacao'
import { CONFIG_CARDS_RADAR_FIXOS, calcularEstadoPrazoCard } from '@/config/radarPrazos'
import { TarjaPrazoCard } from '@/components/legislacao/TarjaPrazoCard'
import FichaNormaDetalhada, { NormaParaFicha } from '@/components/legislacao/FichaNormaDetalhada'
import FiltroAvancadoLegislacao, {
  EstadoFiltroAvancado,
  ESTADO_FILTRO_LIMPO,
  aplicarFiltroAvancado,
} from '@/components/legislacao/FiltroAvancadoLegislacao'

interface NormaChaveReforma {
  id: string
  destaque?: boolean
  pilar: string
  titulo: string
  tipo: string
  numero: string
  ano: number
  orgao: string
  tributo: string
  dataPublicacao: string
  ementa: string
  linkOficial: string
}

/**
 * Normas fundamentais da Reforma Tributária do Consumo (EC 132, LC 214, PLN 24...),
 * base estática da seção "Legislação-Chave da Reforma Tributária" da /legislacao.
 * Os itens entram no acervoBase da página com id sintético `norma-chave-<id>`,
 * para participarem do filtro avançado e das demais seções.
 */
const NORMAS_CHAVE_REFORMA: NormaChaveReforma[] = [
  {
    id: 'ec-132-2023',
    pilar: 'Fundamento constitucional',
    titulo: 'Emenda Constitucional nº 132/2023',
    tipo: 'Emenda Constitucional',
    numero: '132/2023',
    ano: 2023,
    orgao: 'Congresso Nacional',
    tributo: 'IBS/CBS',
    dataPublicacao: '20/12/2023',
    ementa:
      'Altera o Sistema Tributário Nacional e institui a Reforma Tributária do Consumo: IBS de competência compartilhada, CBS federal e Imposto Seletivo, com cronograma de transição 2026–2033 fixado no ADCT (arts. 125 a 130).',
    linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2023/emenda/emc132.htm',
  },
  {
    id: 'lc-214-2025',
    pilar: 'Lei geral do IBS e da CBS',
    titulo: 'Lei Complementar nº 214/2025',
    tipo: 'Lei Complementar',
    numero: '214/2025',
    ano: 2025,
    orgao: 'Congresso Nacional',
    tributo: 'IBS/CBS',
    dataPublicacao: '16/01/2025',
    ementa:
      'Regulamenta o IBS e a CBS: fatos geradores, base de cálculo, não cumulatividade plena, regimes diferenciados (reduções de 60% e 30%), cesta básica nacional, tratamento do Simples Nacional (arts. 41 e 519) e alíquotas de referência de transição (CBS 8,8% e IBS 17,7%).',
    linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2025/lei/lc214.htm',
  },
  {
    id: 'pln-24-2026',
    pilar: 'Projeto de lei do Executivo',
    titulo: 'Projeto de Lei nº 24/2026',
    tipo: 'Projeto de Lei Ordinária',
    numero: '24/2026',
    ano: 2026,
    orgao: 'Poder Executivo Federal',
    tributo: 'IBS/CBS',
    dataPublicacao: '2026',
    ementa:
      'Projeto de lei do Executivo que regulamenta o Comitê Gestor do IBS e a operacionalização do imposto de competência compartilhada: governança, distribuição de receitas, fiscalização, administração tributária compartilhada e infraestrutura de arrecadação.',
    linkOficial: 'https://www.gov.br/fazenda/pt-br/composicao/orgaos/orgaos-colegiados/cgibs',
  },
  {
    id: 'decreto-12955-2026',
    pilar: 'Regulamento da CBS',
    titulo: 'Decreto nº 12.955/2026 — Regulamento da CBS',
    tipo: 'Decreto Federal',
    numero: '12.955/2026',
    ano: 2026,
    orgao: 'Poder Executivo Federal (DOU)',
    tributo: 'CBS',
    dataPublicacao: '30/04/2026',
    ementa:
      'Consolida o Regulamento da CBS: fato gerador, base de cálculo, créditos, não cumulatividade, regimes especiais e obrigações acessórias; confirma a alíquota de referência de 8,8% e o tratamento do período-teste de 2026 (CBS 0,9% compensável).',
    linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/D12955.htm',
  },
  {
    id: 'decreto-13194-2026',
    pilar: 'Regulamento da CBS',
    titulo: 'Decreto nº 13.194/2026 — Altera o Regulamento da CBS',
    tipo: 'Decreto Federal',
    numero: '13.194/2026',
    ano: 2026,
    orgao: 'Poder Executivo Federal (DOU)',
    tributo: 'CBS',
    dataPublicacao: '02/12/2026',
    ementa:
      'Altera o Decreto nº 12.955/2026 (Regulamento da CBS): refina regras de crédito presumido de estoque (9,25% sobre o inventário de 31/12/2026), ordem de extinção de débitos na recepção pelo sistema de apuração, substituição de documento fiscal por erro (art. 61-A), pagamento antecipado com documento fiscal em até 5 dias e compensação dos créditos PIS/Cofins com a CBS (art. 602).',
    linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2023-2026/2026/decreto/D13194.htm',
  },
  {
    id: 'resolucao-cgibs-23-2026',
    pilar: 'Regulamento do IBS',
    titulo: 'Resolução CGIBS nº 23/2026 — Altera o Regulamento do IBS (CGIBS 6/2026)',
    tipo: 'Resolução CGIBS',
    numero: '23/2026',
    ano: 2026,
    orgao: 'Comitê Gestor do IBS (DOU)',
    tributo: 'IBS',
    dataPublicacao: '02/12/2026',
    ementa:
      'Altera o Regulamento do IBS editado pelo Comitê Gestor (Resolução CGIBS 6/2026): ajusta regras de apuração e compensação do IBS de competência compartilhada — crédito presumido de estoque na parcela do IBS, ordem de extinção de débitos na recepção pelo sistema de apuração e requisitos de documento fiscal no pagamento antecipado — em alinhamento com o Decreto 13.194/2026.',
    linkOficial:
      'https://cgibs.gov.br/upload/arquivos/202612/02165956-resolucao-cgibs-n-23-2026.pdf',
  },
  {
    id: 'ec-143-2026',
    pilar: 'Ajuste fiscal e benefícios',
    titulo: 'Emenda Constitucional nº 143/2026 — Ajuste Fiscal',
    tipo: 'Emenda Constitucional',
    numero: '143/2026',
    ano: 2026,
    orgao: 'Congresso Nacional',
    tributo: 'Benefícios fiscais / Precatórios',
    dataPublicacao: '13/12/2026',
    ementa:
      'Institui ajuste fiscal com gatilho automático: quando a relação dívida/PIB sobe, dispara-se contenção de despesa primária (crescimento real das despesas limitado). Autoriza a redução de ATÉ 20% em benefícios tributários de LEI ORDINÁRIA, com ressalva dos benefícios de patamar constitucional (Zona Franca de Manaus e as reduções da própria LC 214/2025). Cria a Cide sobre serviços digitais de grandes empresas e novo regime de precatórios (câmara de conciliação no CNJ, descontos negociáveis e compensação de dívidas de estados e municípios). Mantém o IPI até que o Imposto Seletivo entre em operação.',
    linkOficial:
      'https://www.planalto.gov.br/ccivil_03/constituicao/emendas/emc/erc2026/emc143.htm',
  },
  {
    id: 'resolucao-senado-61-2026',
    pilar: 'Alíquotas de referência',
    titulo: 'Resolução do Senado nº 61/2026 — CBS de referência de 2027',
    tipo: 'Resolução do Senado',
    numero: '61/2026',
    ano: 2026,
    orgao: 'Senado Federal',
    tributo: 'CBS',
    dataPublicacao: '2026',
    ementa:
      'Fixa a alíquota de REFERÊNCIA da CBS em 10,5% para 2027 (primeiro ano de vigência plena, com IBS ainda em transição). A LC 214/2025, art. 347, determina a redução proporcional de 0,1 ponto percentual na CBS em 2027 — resultando em CBS efetiva de 10,4% e IBS de 0,1% no ano. É essa base (CBS 10,4% + IBS 0,1%) que alimenta a calculadora de serviços e as simulações de 2027 do sistema.',
    linkOficial: 'https://www25.senado.leg.br/web/atividade/materias/-/materia/163871',
  },
  {
    id: 'resolucao-cgsn-196-2026',
    pilar: 'Regulamentação do Simples Nacional (CGSN)',
    titulo: 'Resolução CGSN nº 196/2026 — Opção pelo regime regular na CBS/IBS',
    tipo: 'Resolução CGSN',
    numero: '196/2026',
    ano: 2026,
    orgao: 'Comitê Gestor do Simples Nacional (CGSN)',
    tributo: 'Simples Nacional / IBS/CBS',
    dataPublicacao: '2026',
    ementa:
      'Disciplina o exercício da OPÇÃO PELO REGIME REGULAR de tributação na CBS e no IBS (art. 22-A da Resolução CGSN 140/2018) pelos contribuintes optantes pelo Simples Nacional: janelas anuais de opção e de cancelamento (exercício seguinte), opção com efeito no meio do ano nos casos permitidos e tratamento da desistência da opção já manifestada para 2026 — ponto em que a Secex/Secom divergiu do entendimento inicial do CGSN, exigindo conferência do texto vigente antes da decisão.',
    linkOficial: 'https://www.gov.br/receitafederal/pt-br/assuntos/meu-imposto/simples-nacional',
  },
]

export default function Legislacao() {
  const { toast } = useToast()
  const { isMaster } = useAuth()
  const [busca, setBusca] = useState('')
  const [filtroTributo, setFiltroTributo] = useState('TODOS')
  const [filtroAno, setFiltroAno] = useState('TODOS')
  const [filtroTipo, setFiltroTipo] = useState('todos')

  const [painelFontesAberto, setPainelFontesAberto] = useState(false)
  const [ultimaVarredura, setUltimaVarredura] = useState<RespostaVarreduraRadar | null>(null)
  const [itens, setItens] = useState<ItemLegislacao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [sincronizando, setSincronizando] = useState(false)
  const [parametrosRadar, setParametrosRadar] = useState<ParametroTributario[]>([])
  const [carregandoParametros, setCarregandoParametros] = useState(true)
  const [notificacoesRadar, setNotificacoesRadar] = useState<NotificacaoTributaria[]>([])
  const [carregandoNotificacoes, setCarregandoNotificacoes] = useState(true)

  // Ficha detalhada da norma (Dialog) — disponível para TODAS as normas das 4 seções
  const [normaFicha, setNormaFicha] = useState<NormaParaFicha | null>(null)
  const [fichaAberta, setFichaAberta] = useState(false)

  // Filtro avançado (fonte, tipo, jurisdição, período, tema, ementa) — client-side, combinável
  const [filtroAvancado, setFiltroAvancado] = useState<EstadoFiltroAvancado>(ESTADO_FILTRO_LIMPO)
  const limparFiltroAvancado = () => setFiltroAvancado({ ...ESTADO_FILTRO_LIMPO })
  const filtroAvancadoAtivo =
    filtroAvancado.busca.trim() !== '' ||
    filtroAvancado.fonte !== 'TODAS' ||
    filtroAvancado.tipo !== 'TODOS' ||
    filtroAvancado.jurisdicao !== 'TODAS' ||
    filtroAvancado.tema !== 'TODOS' ||
    filtroAvancado.dataDe !== '' ||
    filtroAvancado.dataAte !== ''

  const abrirFichaNorma = (norma: NormaParaFicha) => {
    setNormaFicha(norma)
    setFichaAberta(true)
  }

  // Estados dinâmicos de prazo/prorrogação para os 5 cards fixos do Radar
  const estadoCancelamentoNf = calcularEstadoPrazoCard(CONFIG_CARDS_RADAR_FIXOS.cancelamentoNf)
  const estadoJanelaSimples = calcularEstadoPrazoCard(CONFIG_CARDS_RADAR_FIXOS.janelaSimples)
  const estadoFaseTeste2026 = calcularEstadoPrazoCard(CONFIG_CARDS_RADAR_FIXOS.faseTeste2026)
  const estadoImpostoSeletivo = calcularEstadoPrazoCard(CONFIG_CARDS_RADAR_FIXOS.impostoSeletivo)
  const estadoCreditoParcialSimples = calcularEstadoPrazoCard(
    CONFIG_CARDS_RADAR_FIXOS.creditoParcialSimples,
  )

  const carregarParametros = async () => {
    try {
      setCarregandoParametros(true)
      const params = await listarParametrosTributarios()
      setParametrosRadar(params || [])
    } catch (err) {
      console.warn('Erro ao carregar parâmetros tributários no Radar da Legislação:', err)
    } finally {
      setCarregandoParametros(false)
    }
  }

  const carregarNotificacoesEMarcarLidas = async () => {
    try {
      setCarregandoNotificacoes(true)
      const notifs = await listarNotificacoesTributarias()
      setNotificacoesRadar(notifs || [])

      // Marca como lidas todas as não lidas ao abrir a página
      const naoLidas = (notifs || []).filter((n) => !n.lida)
      if (naoLidas.length > 0) {
        // Marca imediatamente no estado local
        setNotificacoesRadar((prev) => prev.map((n) => ({ ...n, lida: true })))
        // Atualiza persistência no backend de forma assíncrona
        naoLidas.forEach((n) => {
          marcarNotificacaoComoLida(n.id).catch((err) => {
            console.warn('[Legislacao] Erro ao marcar notificação como lida:', err)
          })
        })
      }
    } catch (err) {
      console.warn('Erro ao carregar notificações do Radar na Legislação:', err)
    } finally {
      setCarregandoNotificacoes(false)
    }
  }

  useEffect(() => {
    carregarParametros()
    carregarNotificacoesEMarcarLidas()
  }, [])

  const carregarDados = async () => {
    try {
      setCarregando(true)
      const res = await pesquisarLegislacao({
        q: busca,
        tributo: filtroTributo,
        ano: filtroAno,
        tipo: filtroTipo,
      })
      setItens(res.itens || [])
    } catch (err) {
      console.warn('Erro ao carregar legislação:', err)
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      carregarDados()
    }, 250)
    return () => clearTimeout(timer)
  }, [busca, filtroTributo, filtroAno, filtroTipo])

  const handleForcarVarredura = async () => {
    try {
      setSincronizando(true)
      const res = await dispararVarreduraRadar()
      if (res.sucesso) {
        const falhadas = res.fontes_falhadas || []
        const semRegistros = res.fontes_sem_registros || []
        const desativadas = res.fontes_desativadas || []
        const alvosNaoLocalizados = res.alvos_nao_localizados || []
        const avisoAlvos = alvosNaoLocalizados.length
          ? ` Não localizado(s) no acervo do Senado (sem catalogação): ${alvosNaoLocalizados.join(', ')}.`
          : ''
        const avisoSemRegistros = semRegistros.length
          ? ` ${semRegistros.join(' e ')}: consultada(s), sem registros pertinentes.`
          : ''
        const avisoDesativadas = desativadas.length
          ? ` ${desativadas.join(' e ')} desativada(s) no Painel de Fontes (não consultada(s)).`
          : ''
        if (falhadas.length > 0) {
          // Fontes respondidas mas sem registros pertinentes NÃO contam como indisponíveis.
          // Fontes desativadas também não contam como indisponíveis — foram puladas por configuração.
          const totalFontes =
            (res.fontes_consultadas?.length || 0) +
            semRegistros.length +
            falhadas.length +
            desativadas.length
          const consultadas = totalFontes - falhadas.length
          toast({
            variant: 'destructive',
            title: 'Sincronização concluída com ressalvas',
            description: `Consultadas ${consultadas} de ${totalFontes} fontes — ${falhadas.join(
              ' e ',
            )} indisponível(is).${avisoDesativadas}${avisoSemRegistros} ${res.novosEncontrados || 0} novo(s) parâmetro(s) processados.${avisoAlvos}`,
          })
        } else {
          toast({
            title: 'Varredura Concluída',
            description: `Fontes oficiais consultadas.${avisoDesativadas}${avisoSemRegistros} ${res.novosEncontrados || 0} novo(s) parâmetro(s) processados.${avisoAlvos}`,
          })
        }
        setUltimaVarredura(res)
        carregarDados()
        carregarParametros()
        carregarNotificacoesEMarcarLidas()
        setPainelFontesAberto(true)
      } else {
        toast({
          title: 'Aviso de Sincronização',
          description: 'A varredura foi executada e a base de normas permanece atualizada.',
        })
      }
    } catch (err: any) {
      toast({
        title: 'Erro na varredura',
        description: err?.message || 'Falha ao consultar fontes oficiais remotas.',
        variant: 'destructive',
      })
    } finally {
      setSincronizando(false)
    }
  }

  // Lista fixa de Jurisprudência-Chave para Recuperação de Créditos (STF / STJ)
  const JURISPRUDENCIAS_CHAVE_RECUPERACAO = [
    {
      id: 'tese-re-592616-tema-118',
      tributo: 'PIS/Cofins',
      tribunal: 'STF',
      teseNumero: 'RE 592.616 / STF (Tema 118 RG)',
      dataJulgamento: '21/10/2026',
      resumo:
        'O ISS não integra a base de cálculo do PIS e da Cofins. O Plenário do STF pacificou a exclusão do imposto municipal sob repercussão geral, permitindo o levantamento e a repetição/compensação de indébitos fiscais.',
      impactoEconomico:
        'Empresas de Serviços e prestadores sujeitos ao ISS e Lucro Presumido/Real.',
      linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=118',
      teseRecuperadorId: 'tese_pis_iss_servicos',
      moduloAbaRecuperador: 'pis_cofins',
      etiquetas: {
        tributos: ['PIS/Cofins', 'ISS'],
        segmentos: ['Serviços', 'Saúde', 'Educação', 'Tecnologia', 'Construção Civil'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Recurso Extraordinário 592.616 (Tema 118 da Repercussão Geral): o ISSQN destacado na nota de prestação de serviços não compõe o faturamento nem a receita bruta da empresa prestadora, não podendo compor a base de cálculo da contribuição ao PIS/Pasep e da Cofins.',
      ano: 2026,
    },
    {
      id: 'tese-re-574706-re-594339-tema-69',
      tributo: 'PIS/Cofins',
      tribunal: 'STF',
      teseNumero: 'RE 574.706 e RE 594.339 / STF (Tema 69 RG)',
      dataJulgamento: '13/05/2021',
      resumo:
        'ICMS na base do PIS/Cofins: o ICMS destacado nas notas fiscais não integra a base de cálculo do PIS e da Cofins (Tese do Século). Modulação definida a partir de 15/03/2017, com reafirmação plena no RE 594.339.',
      impactoEconomico:
        'Comércio, Indústria, Transporte e contribuintes do ICMS no Lucro Real ou Presumido.',
      linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=69',
      teseRecuperadorId: 'tese_pis_icms_base',
      moduloAbaRecuperador: 'pis_cofins',
      etiquetas: {
        tributos: ['PIS/Cofins', 'ICMS'],
        segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Recurso Extraordinário 574.706 e RE 594.339 (Tema 69 RG): o valor arrecadado a título de ICMS não se incorpora ao patrimônio do contribuinte e não consubstancia faturamento, motivo pelo qual é inconstitucional a sua inclusão na base de incidência do PIS e da Cofins.',
      ano: 2021,
    },
    {
      id: 'tese-stj-tema-1182-resp-1945110',
      tributo: 'ICMS',
      tribunal: 'STJ',
      teseNumero: 'Tema 1182 / STJ (REsp 1.945.110/RN)',
      dataJulgamento: '26/04/2023',
      resumo:
        'ICMS do crédito presumido e benefícios fiscais: exclusão de benefícios fiscais estaduais (crédito presumido, isenção e redução) da base de cálculo do PIS/Cofins e IRPJ/CSLL, observados os ditames da LC 160/2017.',
      impactoEconomico:
        'Indústrias e distribuidoras beneficiárias de incentivos de ICMS estaduais.',
      linkOficial:
        'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1182&cod_tema_final=1182',
      teseRecuperadorId: 'tese_pis_subvencao_icms',
      moduloAbaRecuperador: 'pis_cofins',
      etiquetas: {
        tributos: ['ICMS', 'PIS/Cofins', 'IRPJ', 'CSLL'],
        segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
        regimes: ['Lucro Real'],
      },
      ementa:
        'Tema Repetitivo 1.182 do Superior Tribunal de Justiça: impossibilidade de exigência de demonstração prévia de concessão de estímulo à implantação/expansão de empreendimento para fruição da exclusão de benefícios de ICMS das bases de tributos federais.',
      ano: 2023,
    },
    {
      id: 'tese-stj-tema-77-resp-1075508',
      tributo: 'IPI',
      tribunal: 'STJ',
      teseNumero: 'Tema 77 / STJ (REsp 1.075.508/SC)',
      dataJulgamento: '24/06/2009',
      resumo:
        'Insumos IPI: direito ao creditamento do IPI relativo à aquisição de matérias-primas e insumos empregados na fabricação de produtos isentos ou sujeitos à alíquota zero, em respeito à não cumulatividade e art. 11 da Lei 9.779/1999.',
      impactoEconomico: 'Indústrias de transformação e montagem com etapas ou saídas desoneradas.',
      linkOficial:
        'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=77&cod_tema_final=77',
      teseRecuperadorId: 'tese_pis_insumos_presumido',
      moduloAbaRecuperador: 'pis_cofins',
      etiquetas: {
        tributos: ['IPI'],
        segmentos: ['Indústria'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Recurso Especial 1.075.508/SC julgado sob a sistemática do art. 543-C do CPC (Tema 77/STJ): é legítimo o creditamento de IPI na entrada de insumos aplicados em produtos desonerados ou à alíquota zero.',
      ano: 2009,
    },
    {
      id: 'tese-stf-tema-959-re-1187264',
      tributo: 'INSS',
      tribunal: 'STF',
      teseNumero: 'Tema 959 / STF (RE 1.187.264 RG)',
      dataJulgamento: '24/02/2021',
      resumo:
        'Exclusão do ICMS da base do INSS/CPRB (Tese dos Desembolsos): o ICMS destacado não compõe a receita bruta para cálculo da contribuição previdenciária patronal substitutiva (CPRB). Aplicável exclusivamente a Lucro Real e Lucro Presumido.',
      impactoEconomico:
        'Empresas enquadradas na CPRB e Lucro Real/Presumido (Comércio, Indústria, Transporte e Serviços).',
      linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=959',
      teseRecuperadorId: 'tese_folha_icms_base_inss_tema_959',
      moduloAbaRecuperador: 'folha',
      etiquetas: {
        tributos: ['INSS', 'ICMS'],
        segmentos: [
          'Comércio',
          'Indústria',
          'Agro',
          'Transporte',
          'Bares e Restaurantes',
          'Construção Civil',
          'Tecnologia',
        ],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Recurso Extraordinário 1.187.264/SP (Tema 959 RG): é inconstitucional a inclusão do Imposto sobre Circulação de Mercadorias e Serviços (ICMS) na base de cálculo da Contribuição Previdenciária sobre a Receita Bruta (CPRB).',
      ano: 2021,
    },
    {
      id: 'tese-stf-tema-1079-fapi-salario-educacao',
      tributo: 'INSS',
      tribunal: 'STJ / STF',
      teseNumero: 'Tema 1079 / Salário-Educação e FAPI',
      dataJulgamento: '13/03/2024',
      resumo:
        'Tese do Salário-Educação e FAPI: restituição de contribuições de terceiros recolhidas sem a observância do teto legal de 20 salários mínimos (art. 4º da Lei 6.950/1981) ou incidentes sobre verbas de caráter não remuneratório/previdência complementar.',
      impactoEconomico:
        'Pessoas jurídicas no Lucro Real e Presumido com folha de pagamento e empregados contratados.',
      linkOficial:
        'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1079&cod_tema_final=1079',
      teseRecuperadorId: 'tese_folha_salario_educacao_fapi',
      moduloAbaRecuperador: 'folha',
      etiquetas: {
        tributos: ['INSS'],
        segmentos: ['Todos'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Tema Repetitivo 1.079 do STJ e REsp 1.570.980: discussão sobre o limite de 20 salários mínimos aplicável à base de cálculo das contribuições parafiscais arrecadadas por conta de terceiros (Salário-Educação, FAPI e Sistema S).',
      ano: 2024,
    },
    {
      id: 'tese-stf-tema-1023-jcp-pis-cofins',
      tributo: 'PIS/Cofins',
      tribunal: 'STF',
      teseNumero: 'Tema 1023 / STF (RE 1.072.485 RG)',
      dataJulgamento: '18/08/2023',
      resumo:
        'Tese dos Juros sobre Capital Próprio (JCP) na base do PIS/Cofins: não incidência de PIS e Cofins sobre receitas auferidas a título de JCP, por configurarem remuneração do capital investido e distribuição aos sócios, e não receita de vendas de bens ou serviços.',
      impactoEconomico:
        'Pessoas jurídicas no Lucro Real e Presumido que apuram ou recebem Juros sobre Capital Próprio.',
      linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=1023',
      teseRecuperadorId: 'tese_pis_juros_capital_proprio',
      moduloAbaRecuperador: 'pis_cofins',
      etiquetas: {
        tributos: ['PIS/Cofins'],
        segmentos: ['Todos'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Recurso Extraordinário 1.072.485 (Tema 1023 RG): análise constitucional da exigência de PIS e Cofins sobre receitas financeiras e patrimoniais decorrentes de Juros sobre Capital Próprio nos termos da Lei 9.249/1995.',
      ano: 2023,
    },
    // --- 4 NOVAS TESES DE IRPJ & CSLL ---
    {
      id: 'tese-stj-tema-1008-icms-irpj',
      tributo: 'IRPJ/CSLL',
      tribunal: 'STJ',
      teseNumero: 'Tema 1.008 / STJ (REsp 1.767.631/SC)',
      dataJulgamento: '18/05/2023',
      resumo:
        'Exclusão do ICMS da base do IRPJ e da CSLL no Lucro Presumido: o ICMS destacado nas notas fiscais não integra a receita bruta operacional utilizada no cálculo da presunção (8%, 16% ou 32%), estendendo a lógica pacificada na Tese do Século (Tema 69/STF).',
      impactoEconomico:
        'Empresas comerciais, industriais e de transporte tributadas pelo Lucro Presumido.',
      linkOficial:
        'https://processo.stj.jus.br/repetitivos/temas_repetitivos/pesquisa.jsp?novaConsulta=true&tipo_pesquisa=T&cod_tema_inicial=1008&cod_tema_final=1008',
      teseRecuperadorId: 'tese_irpj_csll_exclusao_icms_presumido',
      moduloAbaRecuperador: 'irpj_csll',
      etiquetas: {
        tributos: ['IRPJ', 'CSLL', 'ICMS'],
        segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
        regimes: ['Lucro Presumido'],
      },
      ementa:
        'Recurso Especial 1.767.631/SC e 1.772.472/RS julgados sob a sistemática de recursos repetitivos (Tema 1.008 do STJ): o ICMS destacado nas notas fiscais não compõe a receita bruta operacional para cálculo da presunção do IRPJ e da CSLL.',
      ano: 2023,
    },
    {
      id: 'tese-stj-resp-1839814-iss-irpj',
      tributo: 'IRPJ/CSLL',
      tribunal: 'STJ',
      teseNumero: 'REsp 1.839.814/PR / STJ (Exclusão do ISS da Presunção)',
      dataJulgamento: '22/08/2023',
      resumo:
        'Exclusão do ISS da base de cálculo do IRPJ e da CSLL no Lucro Presumido: por simetria com o Tema 118/STF, o imposto municipal não constitui receita própria do prestador e deve ser excluído da presunção de 32%.',
      impactoEconomico:
        'Sociedades prestadoras de serviços, tecnologia, clínicas e engenharia no Lucro Presumido.',
      linkOficial:
        'https://processo.stj.jus.br/jurisprudencia/externo/informativo/?aplicacao=informativo&acao=pesquisar&livre=1839814',
      teseRecuperadorId: 'tese_irpj_csll_exclusao_iss_presumido',
      moduloAbaRecuperador: 'irpj_csll',
      etiquetas: {
        tributos: ['IRPJ', 'CSLL', 'ISS'],
        segmentos: ['Serviços', 'Saúde', 'Educação', 'Tecnologia', 'Construção Civil'],
        regimes: ['Lucro Presumido'],
      },
      ementa:
        'REsp 1.839.814/PR: o ISS não integra a receita bruta de serviços utilizada para a aplicação dos percentuais de presunção do IRPJ e da CSLL no Lucro Presumido, consoante diretrizes do STF no RE 592.616.',
      ano: 2023,
    },
    {
      id: 'tese-stj-eresp-1517492-credito-presumido',
      tributo: 'IRPJ/CSLL',
      tribunal: 'STJ',
      teseNumero: 'EREsp 1.517.492/PR (1ª Seção STJ) • Crédito Presumido de ICMS',
      dataJulgamento: '01/02/2020',
      resumo:
        'Não incidência de IRPJ e CSLL sobre créditos presumidos de ICMS: incentivos fiscais outorgados pelos Estados constituem renúncia de receita estadual para fomento, sendo vedada sua tributação pela União (imunidade federativa e art. 30 da Lei 12.973/2014).',
      impactoEconomico:
        'Indústrias, atacadistas e agroindústrias tributadas pelo Lucro Real com incentivos estaduais.',
      linkOficial:
        'https://processo.stj.jus.br/jurisprudencia/externo/informativo/?aplicacao=informativo&acao=pesquisar&livre=1517492',
      teseRecuperadorId: 'tese_irpj_csll_credito_presumido_icms',
      moduloAbaRecuperador: 'irpj_csll',
      etiquetas: {
        tributos: ['IRPJ', 'CSLL', 'ICMS'],
        segmentos: ['Comércio', 'Indústria', 'Agro', 'Transporte', 'Bares e Restaurantes'],
        regimes: ['Lucro Real'],
      },
      ementa:
        'EREsp 1.517.492/PR pacificado na 1ª Seção do STJ: a tributação de créditos presumidos de ICMS por IRPJ e CSLL viola o pacto federativo, inexistindo receita nova tributável.',
      ano: 2020,
    },
    {
      id: 'tese-stf-tema-962-re-1063187',
      tributo: 'IRPJ/CSLL',
      tribunal: 'STF',
      teseNumero: 'Tema 962 / STF (RE 1.063.187 RG) • SELIC na Repetição',
      dataJulgamento: '24/09/2021',
      resumo:
        'Não incidência de IRPJ e CSLL sobre taxa SELIC recebida na repetição de indébito tributário: os juros de mora têm natureza indenizatória contra danos emergentes e não representam acréscimo patrimonial.',
      impactoEconomico:
        'Todas as pessoas jurídicas no Lucro Real ou Lucro Presumido que recuperaram ou compensaram tributos via PER/DCOMP ou ação judicial.',
      linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=962',
      teseRecuperadorId: 'tese_irpj_csll_selic_repeticao',
      moduloAbaRecuperador: 'irpj_csll',
      etiquetas: {
        tributos: ['IRPJ', 'CSLL'],
        segmentos: ['Todos'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Recurso Extraordinário 1.063.187/SC (Tema 962 RG): é inconstitucional a incidência do IRPJ e da CSLL sobre os valores atinentes à taxa SELIC recebidos em razão de repetição de indébito tributário.',
      ano: 2021,
    },
    // --- 4 NOVAS TESES DE ICMS, ISS & ITCMD ---
    {
      id: 'tese-stj-tema-1109-icms-energia',
      tributo: 'ICMS',
      tribunal: 'STJ',
      teseNumero: 'LC 87/96 art. 33 & Tema 1.109 / STJ • ICMS Energia Elétrica Fabril',
      dataJulgamento: '15/12/2022',
      resumo:
        'Direito ao creditamento de ICMS sobre a energia elétrica e telecomunicações consumidas em processos industriais e produtivos fabris, comprovado mediante laudo técnico de rateio de consumo.',
      impactoEconomico:
        'Indústrias de transformação, plantas fabris, data centers e telecomunicação no Lucro Real/Presumido.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm',
      teseRecuperadorId: 'tese_icms_energia_eletrica_comunicacao',
      moduloAbaRecuperador: 'outros_tributos',
      etiquetas: {
        tributos: ['ICMS'],
        segmentos: ['Indústria', 'Tecnologia'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Lei Complementar nº 87/1996 art. 33, II e jurisprudência vinculante do STJ (Tema 1.109): assegura o aproveitamento de créditos de ICMS na entrada de energia consumida no processo de industrialização.',
      ano: 2022,
    },
    {
      id: 'tese-stf-tema-201-re-593849',
      tributo: 'ICMS',
      tribunal: 'STF',
      teseNumero: 'Tema 201 / STF (RE 593.849 RG) • ICMS-ST Pago a Maior',
      dataJulgamento: '19/10/2016',
      resumo:
        'Restituição da diferença de ICMS recolhido antecipadamente por substituição tributária (ICMS-ST) quando a base de cálculo real praticada na venda ao consumidor final for menor que a margem presumida pelo Fisco.',
      impactoEconomico:
        'Comércio varejista, atacadista, distribuidores, farmácias, autopeças, alimentos e postos de combustível.',
      linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=201',
      teseRecuperadorId: 'tese_icms_st_restituicao_base_efetiva',
      moduloAbaRecuperador: 'outros_tributos',
      etiquetas: {
        tributos: ['ICMS'],
        segmentos: ['Comércio', 'Indústria', 'Bares e Restaurantes'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Recurso Extraordinário 593.849/MG (Tema 201 RG): é devida a restituição da diferença do ICMS pago a mais no regime de substituição tributária para frente se a base de cálculo efetiva da operação for inferior à presumida.',
      ano: 2016,
    },
    {
      id: 'tese-stf-tema-918-iss-uniprofissional',
      tributo: 'ISS',
      tribunal: 'STF',
      teseNumero: 'Tema 918 / STF (RE 940.769 RG) • ISS Sociedades Uniprofissionais',
      dataJulgamento: '24/04/2019',
      resumo:
        'Enquadramento e manutenção do ISS fixo anual por profissional habilitado (médicos, advogados, engenheiros, contadores) com base no art. 9º do Decreto-Lei 406/1968, afastando a cobrança percentual de 2% a 5% sobre a receita bruta.',
      impactoEconomico:
        'Sociedades simples e uniprofissionais de prestação de serviços regulamentados (médicos, clínicas, advogados, contadores).',
      linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=918',
      teseRecuperadorId: 'tese_iss_sociedades_uniprofissionais',
      moduloAbaRecuperador: 'outros_tributos',
      etiquetas: {
        tributos: ['ISS'],
        segmentos: ['Serviços', 'Saúde'],
        regimes: ['Lucro Real', 'Lucro Presumido'],
      },
      ementa:
        'Recurso Extraordinário 940.769 (Tema 918 RG): é inconstitucional lei municipal que desconsidera o regime especial de recolhimento de ISS em valor fixo anual para sociedades uniprofissionais previsto no Decreto-Lei 406/1968.',
      ano: 2019,
    },
    {
      id: 'tese-stf-tema-851-re-851108',
      tributo: 'ITCMD',
      tribunal: 'STF',
      teseNumero: 'Tema 851 / STF (RE 851.108 RG) • ITCMD Doações e Bens no Exterior',
      dataJulgamento: '01/03/2021',
      resumo:
        'Inconstitucionalidade da cobrança de ITCMD pelos Estados sobre heranças ou doações do exterior antes da vigência de Lei Complementar Federal (CF/88 art. 155, § 1º, III). Restituição dos pagamentos indevidos dos últimos 5 anos com taxa SELIC.',
      impactoEconomico:
        'Famílias e sócios empresários com estruturas de holding, trusts, heranças ou doações patrimoniais transfronteiriças (aplicável a todos os regimes).',
      linkOficial: 'https://portal.stf.jus.br/jurisprudenciaRepercussao/tema.asp?num=851',
      teseRecuperadorId: 'tese_itcmd_planejamento_doacoes_exterior',
      moduloAbaRecuperador: 'outros_tributos',
      etiquetas: {
        tributos: ['ITCMD'],
        segmentos: ['Todos'],
        regimes: ['Todos'],
      },
      ementa:
        'Recurso Extraordinário 851.108/SP (Tema 851 RG): os Estados da Federação e o Distrito Federal não possuem competência legislativa plena para exigir ITCMD sobre bens situados no exterior ou quando o doador/de cujus tiver domicílio ou residência no exterior na ausência de lei complementar federal.',
      ano: 2021,
      alertaPrazo: 'Eficácia erga omnes pacificada',
    },
  ]

  // Lista fixa de Legislação-Chave por Tributo do Sistema Tributário Nacional
  const LEGISLACOES_CHAVE_POR_TRIBUTO: Array<{
    tributo: string
    titulo: string
    tipo: string
    numero: string
    ano: number
    orgao: string
    ementa: string
    linkOficial: string
    destaqueItem: string
    alertaVencimento?: string
  }> = [
    {
      tributo: 'ICMS',
      titulo: 'Lei Complementar nº 87/1996 (Lei Kandir)',
      tipo: 'Lei Complementar',
      numero: '87/1996',
      ano: 1996,
      orgao: 'Congresso Nacional',
      ementa:
        'Norma geral do ICMS no território nacional. Disciplina hipóteses de incidência, base de cálculo, não incidência em exportações, diferencial de alíquotas e compensação de créditos.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp87.htm',
      destaqueItem: 'Regra matriz nacional do ICMS e desoneração de exportações',
      alertaVencimento: 'Vigência até 2033',
    },
    {
      tributo: 'ICMS',
      titulo: 'Lei Complementar nº 190/2022 (DIFAL ICMS)',
      tipo: 'Lei Complementar',
      numero: '190/2022',
      ano: 2022,
      orgao: 'Congresso Nacional',
      ementa:
        'Regulamenta o Diferencial de Alíquota do ICMS nas operações e prestações interestaduais destinadas a consumidor final não contribuinte (e-commerce e vendas B2C interestaduais).',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp190.htm',
      destaqueItem: 'EC 87/2015 e partilha federativa da venda a consumidor final',
      alertaVencimento: 'Fase muda em 2029',
    },
    {
      tributo: 'IPI',
      titulo: 'Decreto nº 7.212/2010 (RIPI - Regulamento do IPI)',
      tipo: 'Decreto Federal',
      numero: '7.212/2010',
      ano: 2010,
      orgao: 'Presidência da República',
      ementa:
        'Consolidação do Regulamento do Imposto sobre Produtos Industrializados. Estabelece fatos geradores, equiparações industriais, regimes de suspensão e créditos da Tabela TIPI.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2007-2010/2010/decreto/d7212.htm',
      destaqueItem: 'Regulamento oficial completo e classificação fiscal TIPI',
      alertaVencimento: 'Fase muda em 2027',
    },
    {
      tributo: 'PIS/Cofins',
      titulo: 'Lei nº 10.637/2002 (PIS) e Lei nº 10.833/2003 (Cofins)',
      tipo: 'Legislação Federal Ordinária',
      numero: '10.637/02 e 10.833/03',
      ano: 2003,
      orgao: 'Presidência da República',
      ementa:
        'Instituem o regime de não-cumulatividade do PIS/Pasep (1,65%) e da Cofins (7,6%), definindo rol de insumos, créditos de depreciação, regimes monofásicos e alíquota zero.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/2003/l10833.htm',
      destaqueItem: 'Regime não cumulativo do Lucro Real e tomada de créditos',
      alertaVencimento: 'Fase muda em 2027',
    },
    {
      tributo: 'PIS/Cofins',
      titulo: 'Instrução Normativa RFB nº 2.121/2022',
      tipo: 'Instrução Normativa',
      numero: '2.121/2022',
      ano: 2022,
      orgao: 'Receita Federal do Brasil (RFB)',
      ementa:
        'Consolidação das normas gerais de apuração, recolhimento, retenções e tomada de créditos de PIS/Pasep e Cofins em todo o território nacional.',
      linkOficial: 'https://normas.receita.fazenda.gov.br/sijut2consulta/link.action?idAto=127926',
      destaqueItem: 'Manual e regulamento consolidado de créditos fiscais da Receita',
      alertaVencimento: 'Fase muda em 2027',
    },
    {
      tributo: 'ISS',
      titulo: 'Lei Complementar nº 116/2003 (Lei Geral do ISSQN)',
      tipo: 'Lei Complementar',
      numero: '116/2003',
      ano: 2003,
      orgao: 'Congresso Nacional',
      ementa:
        'Estatuto nacional do ISSQN com Lista de Serviços Anexa, fixação de alíquota mínima (2%) e máxima (5%), local da prestação e vedações a benefícios fiscais predatórios.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/lcp116.htm',
      destaqueItem: 'Lista de 40 subitens e competência tributária municipal',
      alertaVencimento: 'Vigência até 2033',
    },
    {
      tributo: 'IRPJ',
      titulo: 'Lei nº 12.973/2014 (Adequação aos Padrões IFRS)',
      tipo: 'Lei Ordinária',
      numero: '12.973/2014',
      ano: 2014,
      orgao: 'Presidência da República',
      ementa:
        'Marco fiscal da contabilidade brasileira: alinha o IRPJ e a CSLL aos padrões internacionais IFRS, extingue o RTT, regulamenta subvenções de investimento (art. 30) e lucros no exterior.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2014/lei/l12973.htm',
      destaqueItem: 'Harmonização societária e fiscal IFRS para Lucro Real e Presumido',
      alertaVencimento: 'Vigência contínua',
    },
    {
      tributo: 'IRPJ',
      titulo: 'Decreto nº 9.580/2018 (RIR/2018 - Regulamento do IR)',
      tipo: 'Decreto Federal',
      numero: '9.580/2018',
      ano: 2018,
      orgao: 'Presidência da República',
      ementa:
        'Regulamenta a tributação, a fiscalização, a arrecadação e a administração do Imposto sobre a Renda de Pessoas Jurídicas (Lucro Real, Presumido, Arbitrado e Retenções).',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2018/decreto/d9580.htm',
      destaqueItem: 'Regulamento do Imposto de Renda em vigor na Receita Federal',
      alertaVencimento: 'Vigência contínua',
    },
    {
      tributo: 'CSLL',
      titulo: 'Lei nº 7.689/1988 (Instituição da CSLL)',
      tipo: 'Lei Ordinária',
      numero: '7.689/1988',
      ano: 1988,
      orgao: 'Presidência da República',
      ementa:
        'Institui a Contribuição Social sobre o Lucro Líquido das pessoas jurídicas e define as adições, exclusões e compensações de bases negativas na seguridade social.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/lcp/l7689.htm',
      destaqueItem: 'Norma instituidora e regras de apuração da base da CSLL',
      alertaVencimento: 'Vigência contínua',
    },
    {
      tributo: 'INSS',
      titulo: 'Lei nº 8.212/1991 (Lei Orgânica da Seguridade Social)',
      tipo: 'Lei Ordinária',
      numero: '8.212/1991',
      ano: 1991,
      orgao: 'Presidência da República',
      ementa:
        'Plano de Custeio da Previdência Social. Define as contribuições patronais (20%), RAT/FAP, contribuição de terceiros/sistema S e retenção de 11% sobre cessão de mão de obra.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/leis/l8212cons.htm',
      destaqueItem: 'Pilar da contribuição previdenciária patronal e retenções',
      alertaVencimento: 'Vigência contínua',
    },
    {
      tributo: 'INSS',
      titulo: 'Lei nº 12.546/2011 (CPRB - Desoneração da Folha)',
      tipo: 'Lei Ordinária',
      numero: '12.546/2011',
      ano: 2011,
      orgao: 'Presidência da República',
      ementa:
        'Regime de Contribuição Previdenciária sobre a Receita Bruta (CPRB) em substituição aos 20% patronais, com regras de transição vigentes e impactos na folha.',
      linkOficial: 'https://www.planalto.gov.br/ccivil_03/_ato2011-2014/2011/lei/l12546.htm',
      destaqueItem: 'Desoneração da folha por setor econômico e alíquotas substitutivas',
      alertaVencimento: 'Fase muda em 2027',
    },
  ]
  // Filtro avançado aplicado ao acervo completo (client-side, E lógico):
  // normas-chave da Reforma + jurisprudências-chave (estáticas) + legislações-chave
  // por tributo + acervo do endpoint.
  const acervoBase: ItemLegislacao[] = useMemo(() => {
    const normasReforma = NORMAS_CHAVE_REFORMA.map((n) => ({
      id: `norma-chave-${n.id}`,
      titulo: n.titulo,
      tipo: n.tipo,
      numero: n.numero,
      ano: n.ano,
      orgao: n.orgao,
      tributo: n.tributo,
      dataPublicacao: n.dataPublicacao,
      ementa: n.ementa,
      linkOficial: n.linkOficial,
      destaque: true,
      categoria: 'legislacao' as const,
      etiquetas: { tributos: [n.tributo] },
      pilar: n.pilar,
    }))
    const legislacoesChave: ItemLegislacao[] = LEGISLACOES_CHAVE_POR_TRIBUTO.map((lc) => ({
      id: `leg-chave-${lc.ano}-${lc.numero}`,
      titulo: lc.titulo,
      tipo: lc.tipo,
      numero: lc.numero,
      ano: lc.ano,
      orgao: lc.orgao,
      tributo: lc.tributo,
      dataPublicacao: `${lc.ano}`,
      ementa: lc.ementa,
      linkOficial: lc.linkOficial,
      destaque: true,
      categoria: 'legislacao',
      etiquetas: { tributos: [lc.tributo] },
    }))
    const jurisprudencias: ItemLegislacao[] = JURISPRUDENCIAS_CHAVE_RECUPERACAO.map((t) => ({
      id: t.id,
      titulo: t.teseNumero,
      tipo: 'Jurisprudência',
      numero: String(t.teseNumero || ''),
      ano: t.ano,
      orgao: t.tribunal,
      tributo: t.tributo,
      dataPublicacao: t.dataJulgamento,
      dataJulgamento: t.dataJulgamento,
      ementa: t.ementa,
      linkOficial: t.linkOficial,
      destaque: true,
      categoria: 'jurisprudencia',
      etiquetas: { tributos: t.etiquetas?.tributos?.length ? t.etiquetas.tributos : [t.tributo] },
    }))
    return [...normasReforma, ...jurisprudencias, ...legislacoesChave, ...itens]
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itens])

  const acervoFiltrado = useMemo(
    () => aplicarFiltroAvancado(acervoBase, filtroAvancado),
    [acervoBase, filtroAvancado],
  )
  const idsJurisprudencias = useMemo(
    () => new Set(JURISPRUDENCIAS_CHAVE_RECUPERACAO.map((t) => t.id)),
    [],
  )
  const idsLegislacoesChave = useMemo(
    () => new Set(LEGISLACOES_CHAVE_POR_TRIBUTO.map((lc) => `leg-chave-${lc.ano}-${lc.numero}`)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const idsNormasChave = useMemo(
    () => new Set(NORMAS_CHAVE_REFORMA.map((n) => `norma-chave-${n.id}`)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  // Divisão das seções: filtra as coleções ORIGINAIS pelos ids que sobreviveram
  // ao filtro avançado — assim cada seção continua rendendo seu próprio formato de card.
  const idsSobreviventes = useMemo(() => new Set(acervoFiltrado.map((i) => i.id)), [acervoFiltrado])
  const jurisprudenciasFiltradas = JURISPRUDENCIAS_CHAVE_RECUPERACAO.filter((t) =>
    idsSobreviventes.has(t.id),
  )
  const legislacoesChaveFiltradas = LEGISLACOES_CHAVE_POR_TRIBUTO.filter((lc) =>
    idsSobreviventes.has(`leg-chave-${lc.ano}-${lc.numero}`),
  )
  const normasChaveFiltradas = NORMAS_CHAVE_REFORMA.filter((n) =>
    idsSobreviventes.has(`norma-chave-${n.id}`),
  )
  const outrasNormas = acervoFiltrado.filter(
    (i) =>
      !idsJurisprudencias.has(i.id) && !idsLegislacoesChave.has(i.id) && !idsNormasChave.has(i.id),
  )

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 pb-20">
      {/* Banner Hero Superior - Padrão Visual Diamond Group (Navy #07132B, Dourado #D4AF37, SEM ícones) */}
      <section className="bg-[#07132B] text-white pt-24 pb-16 px-4 sm:px-6 relative overflow-hidden border-b-2 border-[#D4AF37]/50 shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-[#D4AF37]/15 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-[1200px] mx-auto relative space-y-4">
          <div className="inline-block px-3 py-1 rounded-full text-xs font-bold text-[#D4AF37] bg-[#D4AF37]/15 border border-[#D4AF37]/40 tracking-wider uppercase">
            Radar Tributário • Portal de Legislação Oficial
          </div>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-heading font-extrabold tracking-tight text-white max-w-3xl">
            Repositório & Pesquisa de <span className="text-[#D4AF37]">Legislação Tributária</span>
          </h1>
          <p className="text-slate-300 text-sm sm:text-base max-w-3xl leading-relaxed">
            Acompanhamento centralizado das normas, acórdãos e resoluções da Reforma Tributária (EC
            132/2023, LC 214/2025, PLN 24/2026 e deliberações TCU/Senado). Busca automatizada
            integrada às APIs abertas do Senado Federal e LexML.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <Button
              type="button"
              onClick={handleForcarVarredura}
              disabled={sincronizando}
              className="bg-[#D4AF37] hover:bg-[#c49f2e] text-[#07132B] font-bold text-xs h-10 px-4 rounded-xl shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <span>
                {sincronizando ? 'Consultando APIs Oficiais...' : 'Atualizar Radar Agora'}
              </span>
            </Button>
            <Link
              to="/calculadora-ibs-cbs"
              className="inline-flex items-center justify-center text-xs font-bold h-10 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 border border-white/20 transition-all"
            >
              Ir para Calculadora IBS/CBS
            </Link>
          </div>
        </div>
      </section>

      {/* ALERTA DESTACADO — AÇÃO DEZEMBRO/2026 (Resolução CGSN 196/2026) */}
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-6">
        <div
          role="alert"
          className="rounded-xl border-2 border-amber-400 bg-amber-50 text-amber-950 p-5 sm:p-6 shadow-md"
        >
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex-1 space-y-2">
              <p className="font-heading font-extrabold text-sm sm:text-base uppercase tracking-wide">
                Ação em dezembro/2026 — fim do regime de caixa no Simples Nacional (Resolução CGSN
                196/2026)
              </p>
              <p className="text-xs sm:text-sm leading-relaxed">
                Na apuração de transição, some tudo que estava a receber em 31/12/2026. A partir de
                2027, apenas regime de competência.
              </p>
            </div>
            <Link
              to="/reforma-tributaria/dicionario"
              className="shrink-0 inline-flex items-center justify-center text-xs font-bold h-10 px-4 rounded-xl bg-amber-400 hover:bg-amber-500 text-amber-950 transition-all"
            >
              Ver no Dicionário/FAQ
            </Link>
          </div>
        </div>
      </div>

      <main className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-8 space-y-10">
        {/* Painel de Fontes do Radar — visível e editável SOMENTE ao usuário master */}
        {isMaster && (
          <PainelFontesRadar
            aberto={painelFontesAberto}
            onToggleAberto={() => setPainelFontesAberto((v) => !v)}
            ultimaVarredura={ultimaVarredura}
          />
        )}
        {/* QUADRO DE GRANDE DESTAQUE: RADAR DE ALERTAS & ALÍQUOTAS CBS/IBS (Padrão Diamond Group, sem ícones) */}
        <section aria-labelledby="titulo-radar-alertas">
          <div className="rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-br from-[#07132B] via-[#0A1A38] to-[#07132B] text-white p-6 sm:p-8 shadow-[0_12px_40px_rgba(7,19,43,0.55)] relative overflow-hidden">
            {/* Efeitos de luz sutil no fundo */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-[#D4AF37]/15 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-80 h-80 bg-[#2ECC71]/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative space-y-6">
              {/* Topo do Quadro: Tag e Título */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#D4AF37]/30">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="inline-block px-3 py-1 rounded-full text-[11px] font-mono font-bold uppercase tracking-wider bg-[#D4AF37] text-[#07132B]">
                      Radar de Alertas • Reforma Tributária
                    </span>
                    <span className="inline-block px-2.5 py-1 rounded-full text-[11px] font-mono font-semibold bg-white/10 text-[#D4AF37] border border-[#D4AF37]/40">
                      Monitoramento Oficial CBS & IBS
                    </span>
                  </div>
                  <h2
                    id="titulo-radar-alertas"
                    className="text-xl sm:text-2xl lg:text-3xl font-heading font-extrabold tracking-tight text-white"
                  >
                    Alíquotas de Referência Vigentes e Propostas
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-300 max-w-3xl leading-relaxed">
                    Parâmetros oficiais apurados pelos órgãos competentes (TCU, Senado Federal e
                    Comitê Gestor) para o período de transição da EC 132/2023 e LC 214/2025.
                  </p>
                </div>

                <div className="shrink-0 flex items-center gap-2">
                  <Link
                    to="/calculadora-ibs-cbs"
                    className="inline-flex items-center justify-center text-xs font-bold px-4 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#c49f2e] text-[#07132B] shadow-md transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    Simular na Calculadora IBS/CBS
                  </Link>
                </div>
              </div>

              {/* Cards das Alíquotas CBS e IBS */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                {/* CARD 1: CBS (Contribuição sobre Bens e Serviços - Federal) */}
                {(() => {
                  const paramCbs = parametrosRadar.find(
                    (p) => p.tributo === 'CBS' && p.ano === 2027,
                  ) ||
                    parametrosRadar.find((p) => p.tributo === 'CBS') || {
                      ano: 2027,
                      tributo: 'CBS',
                      aliquota: 11.3468,
                      situacao: 'proposta' as const,
                      fonte: 'TCU - Sessão Plenária de 28/10/2026 (Processo TC 018.945/2026-8)',
                      data: '2026-10-28',
                      detalhes:
                        'O Tribunal de Contas da União (TCU) aprovou o cálculo da alíquota de referência da CBS em 11,3468% para 2027. O Senado Federal tem até 15/12/2026 para fixar por Resolução.',
                    }

                  const isFixada = paramCbs.situacao === 'fixada'
                  const formatData = paramCbs.data
                    ? new Date(paramCbs.data).toLocaleDateString('pt-BR')
                    : '28/10/2026'

                  return (
                    <div className="rounded-xl bg-white/5 border border-[#D4AF37]/50 p-5 sm:p-6 space-y-4 hover:bg-white/[0.08] transition-all">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-extrabold text-base sm:text-lg text-white">
                            {paramCbs.tributo} • Ano {paramCbs.ano}
                          </span>
                          <span className="text-[11px] font-mono text-slate-300">
                            (Esfera Federal)
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                            isFixada
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                              : 'bg-amber-500/20 text-[#D4AF37] border border-[#D4AF37]/40'
                          }`}
                        >
                          Situação: {isFixada ? 'Fixada' : 'Proposta'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl sm:text-4xl lg:text-5xl font-mono font-extrabold text-[#D4AF37] tracking-tight">
                            {paramCbs.aliquota.toFixed(4)}%
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            alíquota de referência
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed font-medium pt-1">
                          {paramCbs.detalhes ||
                            `Alíquota de referência calculada para ${paramCbs.tributo} com vigência prevista a partir de ${paramCbs.ano}.`}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-white/10 space-y-1.5 text-xs text-slate-300">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <span className="text-slate-400 font-medium">Fonte Oficial:</span>
                          <span className="font-mono text-[#D4AF37] text-right font-semibold">
                            {paramCbs.fonte}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-slate-400 font-medium">Data do Parâmetro:</span>
                          <span className="font-mono text-slate-200 font-semibold">
                            {formatData}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })()}

                {/* CARD 2: IBS (Imposto sobre Bens e Serviços - Estados e Municípios) */}
                {(() => {
                  const paramIbs = parametrosRadar.find(
                    (p) => p.tributo === 'IBS' && p.ano === 2027,
                  ) ||
                    parametrosRadar.find((p) => p.tributo === 'IBS') || {
                      ano: 2027,
                      tributo: 'IBS',
                      aliquota: 0.1,
                      situacao: 'fixada' as const,
                      fonte: 'LC 214/2025 art. 348 e ADCT art. 128 (Senado / Comitê Gestor)',
                      data: '2025-01-15',
                      detalhes:
                        'Alíquota de teste compensável estadual e municipal de 0,10% (0,05% Estados e 0,05% Municípios) para o ano de 2027, com compensação na CBS ou recolhimento oficial.',
                    }

                  const isFixada = paramIbs.situacao === 'fixada'
                  const formatData = paramIbs.data
                    ? new Date(paramIbs.data).toLocaleDateString('pt-BR')
                    : '15/01/2025'

                  return (
                    <div className="rounded-xl bg-white/5 border border-[#D4AF37]/50 p-5 sm:p-6 space-y-4 hover:bg-white/[0.08] transition-all">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-extrabold text-base sm:text-lg text-white">
                            {paramIbs.tributo} • Ano {paramIbs.ano}
                          </span>
                          <span className="text-[11px] font-mono text-slate-300">
                            (Estados & Municípios)
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${
                            isFixada
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                              : 'bg-amber-500/20 text-[#D4AF37] border border-[#D4AF37]/40'
                          }`}
                        >
                          Situação: {isFixada ? 'Fixada' : 'Proposta'}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-baseline gap-2">
                          <span className="text-3xl sm:text-4xl lg:text-5xl font-mono font-extrabold text-[#D4AF37] tracking-tight">
                            {paramIbs.aliquota.toFixed(2)}%
                          </span>
                          <span className="text-xs text-slate-400 font-mono">
                            alíquota de teste compensável
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 leading-relaxed font-medium pt-1">
                          {paramIbs.detalhes ||
                            `Alíquota oficial de teste de ${paramIbs.tributo} para ${paramIbs.ano}, nos termos da Lei Complementar nº 214/2025.`}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-white/10 space-y-1.5 text-xs text-slate-300">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <span className="text-slate-400 font-medium">Fonte Oficial:</span>
                          <span className="font-mono text-[#D4AF37] text-right font-semibold">
                            {paramIbs.fonte}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-slate-400 font-medium">Data do Parâmetro:</span>
                          <span className="font-mono text-slate-200 font-semibold">
                            {formatData}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })()}
              </div>

              {/* SEÇÃO INTERNA EM GRANDE DESTAQUE: ALERTAS E NOTIFICAÇÕES DO RADAR TRIBUTÁRIO */}
              <div className="pt-2 border-t border-[#D4AF37]/30 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-[#D4AF37] animate-pulse" />
                    <h3 className="font-heading font-bold text-base sm:text-lg text-white">
                      Alertas Recentes do Radar Tributário
                    </h3>
                  </div>
                  <span className="text-xs font-mono text-[#D4AF37]">
                    {carregandoNotificacoes
                      ? 'Consultando avisos...'
                      : `${notificacoesRadar.length} alerta(s) registrado(s)`}
                  </span>
                </div>

                {/* CARD FIXO PERMANENTE NO TOPO DO RADAR: CANCELAMENTO DE NF NO IBS/CBS */}
                <div
                  data-testid="card-radar-cancelamento-nf"
                  className="rounded-xl bg-gradient-to-br from-[#0A1A13]/90 via-[#0E2E1E]/90 to-[#07132B] border-2 border-[#D4AF37] shadow-xl relative overflow-hidden group hover:border-[#F1C40F] transition-all flex flex-col"
                >
                  <TarjaPrazoCard estado={estadoCancelamentoNf} />
                  <div
                    className="absolute -right-12 -bottom-12 w-48 h-48 bg-[#D4AF37]/10 rounded-full blur-2xl pointer-events-none"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-extrabold uppercase tracking-wider bg-[#D4AF37] text-[#07132B] shadow-sm">
                            Alerta Permanente
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-emerald-300 border border-emerald-400/30">
                            IBS/CBS • 2027
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#2ECC71]/15 text-[#2ECC71] border border-[#2ECC71]/30">
                            Incluso na Gestão Fiscal & Tributária
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-[#D4AF37] font-semibold">
                          Atenção Imediata
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="font-heading font-extrabold text-base sm:text-lg text-white leading-snug flex items-center gap-2">
                          <span className="inline-block w-2 h-2 rounded-full bg-amber-400 animate-ping" />
                          Cancelamento de NF no IBS/CBS: cuidado com o estorno
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
                          A partir de janeiro (2027), ao cancelar uma nota fiscal no novo sistema o
                          débito do IBS/CBS permanece devido — o cancelamento não apaga o imposto; o
                          estorno correto é por NF-e de devolução, com crédito estornado na origem.
                        </p>
                      </div>

                      {/* Pontos explicativos do alerta */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2">
                        <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs">
                          <span className="font-bold text-[#D4AF37] block mb-0.5">
                            O que muda em janeiro (2027)
                          </span>
                          <span className="text-slate-300 text-[11px] leading-snug">
                            Fato gerador na entrega/fornecimento (art. 10 LC 214/2025). Cancelar a
                            NF não desfaz o débito no CG-IBS.
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs">
                          <span className="font-bold text-emerald-300 block mb-0.5">
                            Estorno correto por NF-e de devolução
                          </span>
                          <span className="text-slate-300 text-[11px] leading-snug">
                            Ajuste exige nota de devolução amarrada, com anulação recíproca de
                            crédito e débito na escrita assistida.
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/[0.04] border border-rose-300/20 text-xs">
                          <span className="font-bold text-rose-300 block mb-0.5">
                            Risco de imposto e dupla tributação
                          </span>
                          <span className="text-slate-300 text-[11px] leading-snug">
                            Cobrança indevida mantida, trava de caixa no split payment e sanção de
                            66% por crédito não estornado (art. 301).
                          </span>
                        </div>
                        <div className="p-2.5 rounded-lg bg-white/[0.04] border border-white/10 text-xs">
                          <span className="font-bold text-amber-300 block mb-0.5">
                            O que o serviço faz
                          </span>
                          <span className="text-slate-300 text-[11px] leading-snug">
                            Audita NFs canceladas indevidamente, orienta emissão de estorno e
                            recupera recolhimentos em duplicidade.
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-300 text-[11px] font-mono">
                        <span className="text-[#D4AF37]">Fundamento:</span>
                        <span>LC 214/2025 art. 10 e art. 45 §13 • LC 227/2026 • art. 301</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <Link
                          to={estadoCancelamentoNf.ctaHref}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-heading font-bold text-xs text-[#07132B] bg-[#D4AF37] hover:bg-[#c49f2e] transition-all shadow-sm"
                        >
                          {estadoCancelamentoNf.ctaTexto}
                        </Link>
                        <Link
                          to="/recuperador-creditos?modulo=outros_tributos&tese=tese_cancelamento_nf_devolucoes_estornos"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg font-mono text-xs font-semibold text-emerald-300 hover:text-white bg-white/5 hover:bg-white/10 border border-emerald-400/30 transition-all"
                        >
                          Ver tese EST-04 no Recuperador →
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4 CARDS FIXOS ADICIONAIS DO RADAR */}
                {/* (1) Janela de opção do Simples Nacional — badge "Prazo • 30/10" */}
                <div
                  data-testid="card-radar-janela-simples"
                  className="rounded-xl bg-gradient-to-br from-[#1c1204]/90 via-[#2a1b07]/80 to-[#07132B] border border-amber-500/50 hover:border-amber-400 shadow-lg relative overflow-hidden transition-all flex flex-col"
                >
                  <TarjaPrazoCard estado={estadoJanelaSimples} />
                  <div className="relative z-10 p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-extrabold uppercase tracking-wider bg-rose-500 text-white shadow-sm flex items-center gap-1">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                            Prazo • 30/10
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-400/15 text-amber-300 border border-amber-400/30">
                            Simples Nacional • Híbrido
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-rose-400 font-semibold">
                          Urgência Máxima
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="font-heading font-bold text-base sm:text-lg text-white leading-snug">
                          Janela de opção da regra híbrida do Simples Nacional
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
                          A janela de opção pela regra híbrida de transição do Simples Nacional
                          encerra em 30/10; quem não decidir agora pode perder a janela para efeito
                          no 1º semestre de 2027; a decisão (optar ou não pelo híbrido) afeta
                          créditos e preços por anos.
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-300 text-[11px] font-mono">
                        <span className="text-amber-400">Impacto:</span>
                        <span>Efeito 1º sem/2027 • Prazo fatal 30/10/2026</span>
                      </div>
                      <Link
                        to={estadoJanelaSimples.ctaHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-heading font-bold text-xs text-[#07132B] bg-amber-400 hover:bg-amber-300 transition-all shadow-sm"
                      >
                        {estadoJanelaSimples.ctaTexto}
                      </Link>
                    </div>
                  </div>
                </div>

                {/* (2) Fase de teste 2026 do IBS/CBS — tag "IBS/CBS • 2026" */}
                <div
                  data-testid="card-radar-fase-teste-2026"
                  className="rounded-xl bg-gradient-to-br from-[#071a2e]/90 via-[#0a2542]/80 to-[#07132B] border border-cyan-500/40 hover:border-cyan-400 shadow-lg relative overflow-hidden transition-all flex flex-col"
                >
                  <TarjaPrazoCard estado={estadoFaseTeste2026} />
                  <div className="relative z-10 p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-extrabold uppercase tracking-wider bg-cyan-400 text-[#07132B] shadow-sm">
                            Alerta Estratégico
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-cyan-300 border border-cyan-400/30">
                            IBS/CBS • 2026
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-cyan-300 font-semibold">
                          Homologação sem Risco
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="font-heading font-bold text-base sm:text-lg text-white leading-snug">
                          Fase de teste 2026 do IBS/CBS com alíquota zero
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
                          Em 2026 o IBS/CBS entra em fase de teste com alíquota zero; é o ano para
                          ajustar emissores, cadastro de clientes e apuração sem risco, porque em
                          janeiro de 2027 o imposto passa a ser real.
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-300 text-[11px] font-mono">
                        <span className="text-cyan-400">Ambiente:</span>
                        <span>Alíquota teste 0% • Vigência real janeiro/2027</span>
                      </div>
                      <Link
                        to={estadoFaseTeste2026.ctaHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-heading font-bold text-xs text-[#07132B] bg-cyan-400 hover:bg-cyan-300 transition-all shadow-sm"
                      >
                        {estadoFaseTeste2026.ctaTexto}
                      </Link>
                    </div>
                  </div>
                </div>

                {/* (3) Imposto Seletivo a partir de 2027 — tag "IS • 2027" */}
                <div
                  data-testid="card-radar-imposto-seletivo"
                  className="rounded-xl bg-gradient-to-br from-[#1f0b18]/90 via-[#2e1024]/80 to-[#07132B] border border-fuchsia-500/40 hover:border-fuchsia-400 shadow-lg relative overflow-hidden transition-all flex flex-col"
                >
                  <TarjaPrazoCard estado={estadoImpostoSeletivo} />
                  <div className="relative z-10 p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-extrabold uppercase tracking-wider bg-fuchsia-500 text-white shadow-sm">
                            Setores Específicos
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-fuchsia-300 border border-fuchsia-400/30">
                            IS • 2027
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-fuchsia-300 font-semibold">
                          Revisão de Precificação
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="font-heading font-bold text-base sm:text-lg text-white leading-snug">
                          Imposto Seletivo ("imposto do pecado") a partir de 2027
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
                          O Imposto Seletivo ("imposto do pecado") incide desde 2027 sobre bebidas,
                          cigarros, veículos e bens de luxo; empresas desses setores precisam
                          revisar precificação e enquadramento.
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-300 text-[11px] font-mono">
                        <span className="text-fuchsia-400">Incidência:</span>
                        <span>Bebidas, cigarros, veículos, minerais e bens de luxo</span>
                      </div>
                      <Link
                        to={estadoImpostoSeletivo.ctaHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-heading font-bold text-xs text-white bg-fuchsia-600 hover:bg-fuchsia-500 transition-all shadow-sm"
                      >
                        {estadoImpostoSeletivo.ctaTexto}
                      </Link>
                    </div>
                  </div>
                </div>

                {/* (4) Crédito parcial de fornecedores do Simples em 2027 — tag "Créditos • 2027" */}
                <div
                  data-testid="card-radar-credito-parcial-simples"
                  className="rounded-xl bg-gradient-to-br from-[#0c1f17]/90 via-[#133024]/80 to-[#07132B] border border-emerald-500/40 hover:border-emerald-400 shadow-lg relative overflow-hidden transition-all flex flex-col"
                >
                  <TarjaPrazoCard estado={estadoCreditoParcialSimples} />
                  <div className="relative z-10 p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-extrabold uppercase tracking-wider bg-emerald-400 text-[#07132B] shadow-sm">
                            Cadeia de Compras
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-emerald-300 border border-emerald-400/30">
                            Créditos • 2027
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-emerald-300 font-semibold">
                          Impacto na Margem
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="font-heading font-bold text-base sm:text-lg text-white leading-snug">
                          Crédito parcial de fornecedores do Simples Nacional em 2027
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
                          A partir de 2027, notas de fornecedores do Simples Nacional geram crédito
                          de IBS/CBS apenas parcial (50%); mapear quem é Simples na cadeia de
                          fornecedores passou a valer margem.
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-300 text-[11px] font-mono">
                        <span className="text-emerald-400">Regra de Crédito:</span>
                        <span>Apropriação parcial (50%) • Ponderação de compras B2B</span>
                      </div>
                      <Link
                        to={estadoCreditoParcialSimples.ctaHref}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-heading font-bold text-xs text-[#07132B] bg-emerald-400 hover:bg-emerald-300 transition-all shadow-sm"
                      >
                        {estadoCreditoParcialSimples.ctaTexto}
                      </Link>
                    </div>
                  </div>
                </div>

                {/* (5) Vedação silenciosa ao Simples — card fixo, CTA para /dados-empresa */}
                <div
                  data-testid="card-radar-vedacao-simples"
                  className="rounded-xl bg-gradient-to-br from-[#231a08]/90 via-[#33270e]/80 to-[#07132B] border border-amber-500/40 hover:border-amber-400 shadow-lg relative overflow-hidden transition-all flex flex-col"
                >
                  <div className="relative z-10 p-5 sm:p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2.5 py-0.5 rounded text-[11px] font-mono font-extrabold uppercase tracking-wider bg-amber-400 text-[#07132B] shadow-sm">
                            Simples Nacional
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-white/10 text-amber-300 border border-amber-400/30">
                            Art. 17 • LC 123/2006
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-amber-300 font-semibold">
                          Vedação Silenciosa
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h4 className="font-heading font-bold text-base sm:text-lg text-white leading-snug">
                          Sua empresa pode estar vedada ao Simples sem você saber
                        </h4>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
                          Débito com o INSS ou Fazendas Públicas sem exigibilidade suspensa, ou
                          sócio titular/participante de outra empresa, vedam a opção pelo Simples
                          Nacional (art. 17, LC 123/2006). Muitas empresas descobrem a vedação só ao
                          receberem o ofício de exclusão — confirme antes que isso aconteça.
                        </p>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                      <div className="flex items-center gap-2 text-slate-300 text-[11px] font-mono">
                        <span className="text-amber-400">Exclusão de ofício:</span>
                        <span>Vedado por débito ou por sócio em outra empresa</span>
                      </div>
                      <Link
                        to="/dados-empresa"
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-heading font-bold text-xs text-[#07132B] bg-amber-400 hover:bg-amber-300 transition-all shadow-sm"
                      >
                        Verificar na Dados da Empresa →
                      </Link>
                    </div>
                  </div>
                </div>

                {carregandoNotificacoes ? (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center text-xs text-slate-400 font-mono">
                    Carregando avisos do Radar...
                  </div>
                ) : notificacoesRadar.length === 0 ? (
                  <div className="p-4 rounded-xl bg-white/5 border border-white/10 text-center text-xs text-slate-400 font-mono">
                    Nenhum alerta tributário pendente. Acompanhamento automático ativo às
                    segundas-feiras.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {notificacoesRadar.map((notif) => {
                      const dataFormatada = notif.created
                        ? new Date(notif.created).toLocaleDateString('pt-BR', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })
                        : ''

                      return (
                        <div
                          key={notif.id}
                          className="rounded-xl bg-white/[0.07] hover:bg-white/[0.10] border border-[#D4AF37]/40 p-4 sm:p-5 flex flex-col justify-between space-y-3 shadow-md transition-all"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                {notif.tributo && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-[#D4AF37] text-[#07132B]">
                                    {notif.tributo}
                                    {notif.ano ? ` • ${notif.ano}` : ''}
                                  </span>
                                )}
                                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-white/10 text-slate-200 border border-white/20">
                                  {notif.tipo === 'aliquota_nova'
                                    ? 'Nova Alíquota Detectada'
                                    : notif.tipo === 'alerta_senado'
                                      ? 'Alerta do Senado'
                                      : notif.tipo === 'tese_jurisprudencia'
                                        ? 'Jurisprudência Favorável'
                                        : 'Legislação Nova'}
                                </span>
                              </div>

                              {dataFormatada && (
                                <span className="text-[11px] font-mono text-slate-400">
                                  {dataFormatada}
                                </span>
                              )}
                            </div>

                            <h3 className="font-heading font-bold text-sm sm:text-base text-white leading-snug">
                              <button
                                type="button"
                                onClick={() =>
                                  abrirFichaNorma({
                                    titulo: notif.titulo,
                                    tipo:
                                      notif.tipo === 'aliquota_nova'
                                        ? 'Nova Alíquota Detectada'
                                        : notif.tipo === 'alerta_senado'
                                          ? 'Alerta do Senado'
                                          : notif.tipo === 'tese_jurisprudencia'
                                            ? 'Jurisprudência Favorável'
                                            : 'Legislação Nova',
                                    numero: '',
                                    ano: notif.ano || '',
                                    orgao: notif.fonte || '',
                                    tributo: notif.tributo || '',
                                    ementa: notif.mensagem || '',
                                    linkOficial: notif.link_acao || '',
                                  })
                                }
                                className="text-left w-full underline decoration-1 underline-offset-4 decoration-transparent hover:decoration-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 rounded transition-colors"
                                aria-label={`Abrir ficha detalhada da norma ${notif.titulo}`}
                              >
                                {notif.titulo}
                              </button>
                            </h3>
                            <button
                              type="button"
                              onClick={() =>
                                abrirFichaNorma({
                                  titulo: notif.titulo,
                                  tipo:
                                    notif.tipo === 'aliquota_nova'
                                      ? 'Nova Alíquota Detectada'
                                      : notif.tipo === 'alerta_senado'
                                        ? 'Alerta do Senado'
                                        : notif.tipo === 'tese_jurisprudencia'
                                          ? 'Jurisprudência Favorável'
                                          : 'Legislação Nova',
                                  numero: '',
                                  ano: notif.ano || '',
                                  orgao: notif.fonte || '',
                                  tributo: notif.tributo || '',
                                  ementa: notif.mensagem || '',
                                  linkOficial: notif.link_acao || '',
                                })
                              }
                              className="w-fit text-[10px] font-mono font-bold uppercase tracking-wider text-[#D4AF37] bg-white/10 hover:bg-white/20 border border-[#D4AF37]/40 px-2 py-0.5 rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2"
                              aria-label={`Abrir ficha detalhada da norma ${notif.titulo}`}
                            >
                              Ficha detalhada
                            </button>

                            {typeof notif.aliquota === 'number' && (
                              <div className="inline-flex items-baseline gap-1.5 px-2.5 py-1 rounded-lg bg-[#07132B] border border-[#D4AF37]/40">
                                <span className="text-xs text-slate-400 font-mono">
                                  Alíquota apurada:
                                </span>
                                <span className="text-base font-mono font-extrabold text-[#D4AF37]">
                                  {notif.aliquota.toFixed(4)}%
                                </span>
                              </div>
                            )}

                            <p className="text-xs text-slate-200 leading-relaxed font-normal">
                              {notif.mensagem}
                            </p>
                          </div>

                          <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                            {notif.fonte ? (
                              <span className="text-[11px] text-[#D4AF37] font-mono font-medium">
                                Fonte: {notif.fonte}
                              </span>
                            ) : (
                              <span />
                            )}
                            {notif.tipo === 'tese_jurisprudencia' || notif.link_acao ? (
                              <Link
                                to={notif.link_acao || '/recuperador-creditos'}
                                className="inline-flex items-center text-[11px] font-bold text-[#D4AF37] hover:underline"
                              >
                                Recuperar este crédito →
                              </Link>
                            ) : (
                              <Link
                                to={`/calculadora-ibs-cbs?aplicar=${encodeURIComponent(String(notif.tributo || 'cbs').toLowerCase())}&aliquota=${encodeURIComponent(String(notif.aliquota || '11.3468'))}&ano=${encodeURIComponent(String(notif.ano || '2027'))}`}
                                className="inline-flex items-center text-[11px] font-bold text-[#D4AF37] hover:underline"
                              >
                                Aplicar na Calculadora →
                              </Link>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Rodapé informativo do Radar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-white/10 text-[11px] text-slate-400 font-mono">
                <span>Monitoramento semanal: Câmara, TCU, Senado e LexML.</span>
                <span className="text-[#D4AF37]">
                  Parâmetros refletidos na Calculadora IBS/CBS.
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* BARRA DE BUSCA E FILTROS */}
        <Card className="border-slate-200 shadow-md bg-white">
          <CardHeader className="pb-3 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-[#07132B]">
              Filtros de Pesquisa Normativa
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Campo de Busca Livre */}
              <div className="md:col-span-2">
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Termo de Busca (Número, Ementa ou Assunto)
                </label>
                <Input
                  type="text"
                  placeholder="Ex: CBS, 11,3468, LC 214, crédito presumido..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  className="h-10 text-xs"
                />
              </div>

              {/* Filtro: Tributo */}
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Tributo</label>
                <Select value={filtroTributo} onValueChange={setFiltroTributo}>
                  <SelectTrigger className="h-10 text-xs bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos os tributos</SelectItem>
                    <SelectItem value="ICMS">ICMS</SelectItem>
                    <SelectItem value="IPI">IPI</SelectItem>
                    <SelectItem value="PIS/Cofins">PIS/Cofins</SelectItem>
                    <SelectItem value="ISS">ISS</SelectItem>
                    <SelectItem value="IRPJ">IRPJ</SelectItem>
                    <SelectItem value="CSLL">CSLL</SelectItem>
                    <SelectItem value="INSS">INSS</SelectItem>
                    <SelectItem value="IBS">IBS</SelectItem>
                    <SelectItem value="CBS">CBS</SelectItem>
                    <SelectItem value="GERAL">Geral</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Filtro: Ano */}
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">
                  Ano da Norma
                </label>
                <Select value={filtroAno} onValueChange={setFiltroAno}>
                  <SelectTrigger className="h-10 text-xs bg-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="TODOS">Todos os anos</SelectItem>
                    <SelectItem value="2027">2027 (Transição CBS)</SelectItem>
                    <SelectItem value="2026">2026 (Fixação e Teste)</SelectItem>
                    <SelectItem value="2025">2025 (LC 214)</SelectItem>
                    <SelectItem value="2023">2023 (EC 132)</SelectItem>
                    <SelectItem value="2022">2022 (LC 190 / IN 2121)</SelectItem>
                    <SelectItem value="2018">2018 (RIR/2018)</SelectItem>
                    <SelectItem value="2014">2014 (Lei 12.973)</SelectItem>
                    <SelectItem value="2011">2011 (CPRB / Lei 12.546)</SelectItem>
                    <SelectItem value="2010">2010 (RIPI)</SelectItem>
                    <SelectItem value="2003">2003 (LC 116 / Lei 10.833)</SelectItem>
                    <SelectItem value="2002">2002 (Lei 10.637)</SelectItem>
                    <SelectItem value="1996">1996 (LC 87 Kandir)</SelectItem>
                    <SelectItem value="1995">1995 (Lei 9.249)</SelectItem>
                    <SelectItem value="1991">1991 (Lei 8.212)</SelectItem>
                    <SelectItem value="1988">1988 (Lei 7.689)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Filtro: Tipo de Ato */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
              <span className="font-semibold text-slate-500 mr-2">Tipo de Ato:</span>
              {[
                { id: 'todos', label: 'Todos os tipos' },
                { id: 'emenda', label: 'Emenda Constitucional' },
                { id: 'complementar', label: 'Lei Complementar' },
                { id: 'projeto', label: 'Projetos de Lei / PLN' },
                { id: 'resolucao', label: 'Resoluções do Senado' },
                { id: 'acordao', label: 'Acórdão / TCU' },
                { id: 'jurisprudencia', label: 'Jurisprudência / Teses' },
              ].map((tp) => (
                <button
                  key={tp.id}
                  type="button"
                  onClick={() => setFiltroTipo(tp.id)}
                  className={`px-3 py-1 rounded-full font-medium transition-all ${
                    filtroTipo === tp.id
                      ? 'bg-[#07132B] text-[#D4AF37] font-bold shadow-sm'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tp.label}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* FILTRO AVANÇADO DO ACERVO — fonte, tipo, jurisdição, período, tema e ementa (combináveis) */}
        <FiltroAvancadoLegislacao
          itens={acervoBase}
          filtro={filtroAvancado}
          onChange={setFiltroAvancado}
          onLimpar={limparFiltroAvancado}
        />
        {filtroAvancadoAtivo && acervoFiltrado.length === 0 && !carregando && (
          <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
            <p className="font-heading font-bold text-sm text-[#07132B]">
              Nenhuma norma corresponde aos filtros combinados.
            </p>
            <p className="text-xs text-slate-500">
              Ajuste os filtros ou limpe-os para reexibir todo o acervo.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={limparFiltroAvancado}
              className="text-xs font-bold"
            >
              Limpar filtros
            </Button>
          </div>
        )}

        {/* SEÇÃO FIXA: JURISPRUDÊNCIA-CHAVE PARA RECUPERAÇÃO DE CRÉDITOS (PADRÃO DIAMOND GROUP, SEM ÍCONES) */}
        <section aria-labelledby="titulo-jurisprudencia-chave" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b-2 border-[#D4AF37] gap-2">
            <div>
              <div className="inline-block px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-[#07132B] text-[#D4AF37] border border-[#D4AF37]/40 mb-1">
                Teses Vinculantes STF & STJ • Repercussão Geral
              </div>
              <h2
                id="titulo-jurisprudencia-chave"
                className="text-xl sm:text-2xl lg:text-3xl font-heading font-extrabold text-[#07132B]"
              >
                Jurisprudência-Chave para Recuperação de Créditos
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono font-bold bg-[#07132B] text-[#D4AF37] px-3 py-1.5 rounded-xl border border-[#D4AF37]/40">
                {jurisprudenciasFiltradas.length} teses geradoras de crédito
              </span>
              <Link
                to="/recuperador-creditos"
                className="hidden sm:inline-flex items-center text-xs font-bold px-3 py-1.5 rounded-xl bg-[#D4AF37] hover:bg-[#c49f2e] text-[#07132B] shadow-sm transition-all"
              >
                Abrir Recuperador de Créditos →
              </Link>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-600 leading-relaxed max-w-4xl space-y-1">
            <p>
              Teses pacificadas no STF e STJ com efeito vinculante ou repercussão geral favorável ao
              contribuinte.
            </p>
            <p className="text-slate-500 text-xs">
              Possibilitam o levantamento e repetição/compensação de indébito dos últimos 60 meses
              com atualização pela taxa SELIC.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {jurisprudenciasFiltradas.map((tese) => {
              return (
                <div
                  key={tese.id}
                  className="rounded-2xl border-2 border-[#07132B]/15 hover:border-[#D4AF37] bg-white p-5 sm:p-6 flex flex-col justify-between space-y-4 shadow-sm hover:shadow-lg transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-1.5">
                        <span className="px-2.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider bg-[#07132B] text-[#D4AF37]">
                          Tributo: {tese.tributo}
                        </span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-slate-100 text-slate-700 border border-slate-200">
                          {tese.tribunal}
                        </span>
                        {tese.alertaPrazo && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-800 border border-amber-300">
                            {tese.alertaPrazo}
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-mono font-bold text-slate-500">
                        Julgamento: {tese.dataJulgamento}
                      </span>
                    </div>

                    <div>
                      <h3 className="font-heading font-extrabold text-base sm:text-lg text-[#07132B] leading-snug">
                        <button
                          type="button"
                          onClick={() =>
                            abrirFichaNorma({
                              id: tese.id,
                              titulo: tese.teseNumero,
                              tipo: `Jurisprudência / ${tese.tribunal}`,
                              numero: tese.teseNumero,
                              ano: tese.ano,
                              orgao: tese.tribunal,
                              dataJulgamento: tese.dataJulgamento,
                              tributo: tese.tributo,
                              ementa: tese.ementa,
                              linkOficial: tese.linkOficial,
                            })
                          }
                          className="text-left w-full underline decoration-1 underline-offset-4 decoration-transparent hover:decoration-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 rounded transition-colors"
                          aria-label={`Abrir ficha detalhada da tese ${tese.teseNumero}`}
                        >
                          {tese.teseNumero}
                        </button>
                      </h3>
                      <button
                        type="button"
                        onClick={() =>
                          abrirFichaNorma({
                            id: tese.id,
                            titulo: tese.teseNumero,
                            tipo: `Jurisprudência / ${tese.tribunal}`,
                            numero: tese.teseNumero,
                            ano: tese.ano,
                            orgao: tese.tribunal,
                            dataJulgamento: tese.dataJulgamento,
                            tributo: tese.tributo,
                            ementa: tese.ementa,
                            linkOficial: tese.linkOficial,
                          })
                        }
                        className="mt-1 w-fit text-[10px] font-mono font-bold uppercase tracking-wider text-[#07132B] bg-amber-400/15 hover:bg-amber-400/25 border border-[#D4AF37]/40 px-2 py-0.5 rounded transition-colors"
                        aria-label={`Abrir ficha detalhada da tese ${tese.teseNumero}`}
                      >
                        Ficha detalhada
                      </button>
                      <p className="text-[11px] font-mono text-[#D4AF37] font-semibold mt-0.5">
                        {tese.impactoEconomico}
                      </p>
                    </div>

                    {tese.etiquetas && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-1">
                        {tese.etiquetas.regimes &&
                          tese.etiquetas.regimes.map((reg, idx) => (
                            <span
                              key={`reg-${idx}`}
                              className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-emerald-50 text-emerald-800 border border-emerald-200"
                            >
                              Regime: {reg}
                            </span>
                          ))}
                        {tese.etiquetas.segmentos &&
                          tese.etiquetas.segmentos.slice(0, 3).map((seg, idx) => (
                            <span
                              key={`seg-${idx}`}
                              className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-sky-50 text-sky-800 border border-sky-200"
                            >
                              {seg}
                            </span>
                          ))}
                        {tese.etiquetas.tributos &&
                          tese.etiquetas.tributos.map((trib, idx) => (
                            <span
                              key={`trib-${idx}`}
                              className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-100 text-slate-700 border border-slate-200"
                            >
                              {trib}
                            </span>
                          ))}
                      </div>
                    )}

                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                      <span className="text-[10px] font-mono uppercase font-bold text-slate-500 block">
                        Resumo da Tese:
                      </span>
                      <p className="text-xs text-slate-700 leading-relaxed font-medium">
                        {tese.resumo}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-3 pt-3 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs flex-wrap gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/recuperador-creditos?aba=${encodeURIComponent(tese.moduloAbaRecuperador)}&modulo=${encodeURIComponent(tese.moduloAbaRecuperador)}&tese=${encodeURIComponent(tese.teseRecuperadorId)}`}
                          className="font-heading font-bold text-xs text-[#07132B] hover:text-[#D4AF37] bg-amber-500/10 hover:bg-amber-500/20 px-3 py-1.5 rounded-lg border border-[#D4AF37]/50 transition-colors"
                        >
                          Recuperar este crédito →
                        </Link>
                      </div>

                      <a
                        href={tese.linkOficial}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-semibold text-slate-600 hover:text-[#07132B] underline decoration-1 underline-offset-2 transition-colors"
                      >
                        Ver acórdão oficial no {tese.tribunal}
                      </a>
                    </div>

                    {/* Botão e Bloco "Gerar Explicação" em Linguagem Leiga (com cache) */}
                    <CardExplicacaoLegislacao
                      norma={{
                        chave_norma: derivarChaveNorma({
                          id: tese.id,
                          titulo: tese.teseNumero,
                          tributo: tese.tributo,
                          ano: tese.ano,
                        }),
                        titulo: tese.teseNumero,
                        ementa: `${tese.resumo} Fundamento: ${tese.ementa}`,
                        tipo: `Jurisprudência / ${tese.tribunal}`,
                        numero: tese.teseNumero,
                        ano: tese.ano,
                        tributo: tese.tributo,
                        orgao: tese.tribunal,
                        link_oficial: tese.linkOficial,
                      }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        {/* SEÇÃO 1: LEGISLAÇÃO-CHAVE DA REFORMA TRIBUTÁRIA (FIXA E OBRIGATÓRIA) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b-2 border-[#D4AF37]">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-[#D4AF37]">
                Marco Legal Fundamental
              </span>
              <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-[#07132B]">
                Legislação-Chave da Reforma Tributária
              </h2>
            </div>
            <span className="text-xs font-mono font-bold bg-[#07132B] text-white px-3 py-1 rounded-lg">
              {normasChaveFiltradas.length} normas fundamentais
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {normasChaveFiltradas.map((item, idx) => (
              <div
                key={`${item.id}-${idx}`}
                className="bg-white rounded-xl border-2 border-[#07132B]/15 hover:border-[#D4AF37] shadow-sm hover:shadow-lg transition-all p-5 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#07132B] text-[#D4AF37]">
                        {item.tributo}
                      </span>
                      {item.pilar && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-sky-50 text-sky-800 border border-sky-200">
                          {item.pilar}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-slate-500">
                      Ano: {item.ano}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-sm sm:text-base text-[#07132B] leading-snug">
                    <button
                      type="button"
                      onClick={() => abrirFichaNorma(item)}
                      className="text-left w-full underline decoration-1 underline-offset-4 decoration-transparent hover:decoration-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 rounded transition-colors"
                      aria-label={`Abrir ficha detalhada da norma ${item.titulo}`}
                    >
                      {item.titulo}
                    </button>
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed">{item.ementa}</p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[11px] font-medium text-slate-500">{item.orgao}</span>
                    <a
                      href={item.linkOficial}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#07132B] hover:text-[#D4AF37] underline decoration-1 underline-offset-2 transition-colors"
                    >
                      Texto Integral →
                    </a>
                  </div>

                  {/* Botão e Bloco "Gerar Explicação" — Legislação-Chave da Reforma */}
                  <CardExplicacaoLegislacao
                    compacto
                    norma={{
                      chave_norma: derivarChaveNorma({
                        titulo: item.titulo,
                        numero: item.numero,
                        ano: item.ano,
                        tributo: item.tributo,
                      }),
                      titulo: item.titulo,
                      ementa: item.ementa,
                      tipo: item.tipo,
                      numero: item.numero,
                      ano: item.ano,
                      tributo: item.tributo,
                      orgao: item.orgao,
                      link_oficial: item.linkOficial,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SEÇÃO 2: LEGISLAÇÃO-CHAVE POR TRIBUTO (FIXA E OBRIGATÓRIA) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between pb-2 border-b-2 border-slate-300">
            <div>
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
                Estatutos & Legislação Estruturante
              </span>
              <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-[#07132B]">
                Legislação-Chave por Tributo
              </h2>
            </div>
            <span className="text-xs font-mono font-bold bg-slate-800 text-white px-3 py-1 rounded-lg">
              {legislacoesChaveFiltradas.length} normas de referência
            </span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Consulte os marcos regulatórios consolidados dos tributos vigentes (ICMS, IPI,
            PIS/Cofins, ISS, IRPJ, CSLL e INSS), incluindo a Lei Kandir (LC 87/96), Lei 12.973/2014,
            regulamentos e leis de apuração aplicáveis à rotina fiscal das empresas.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {legislacoesChaveFiltradas.map((item, idx) => (
              <div
                key={`${item.tributo}-${idx}`}
                className="bg-white rounded-xl border border-slate-200 hover:border-[#D4AF37] shadow-sm hover:shadow-md transition-all p-4 flex flex-col justify-between space-y-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#07132B] text-[#D4AF37]">
                        {item.tributo}
                      </span>
                      {item.alertaVencimento && (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-medium bg-slate-100 text-slate-700 border border-slate-200">
                          {item.alertaVencimento}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-slate-500">
                      Ano: {item.ano}
                    </span>
                  </div>

                  <h3 className="font-heading font-bold text-sm text-[#07132B] leading-snug">
                    <button
                      type="button"
                      onClick={() => abrirFichaNorma(item)}
                      className="text-left w-full underline decoration-1 underline-offset-4 decoration-transparent hover:decoration-[#D4AF37] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 rounded transition-colors"
                      aria-label={`Abrir ficha detalhada da norma ${item.titulo}`}
                    >
                      {item.titulo}
                    </button>
                  </h3>

                  <div className="text-[11px] font-semibold text-[#D4AF37] bg-slate-50 px-2 py-1 rounded border border-slate-100">
                    {item.destaqueItem}
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed pt-1">{item.ementa}</p>
                </div>

                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[11px] font-medium text-slate-500">{item.orgao}</span>
                    <a
                      href={item.linkOficial}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[#07132B] hover:text-[#D4AF37] underline decoration-1 underline-offset-2 transition-colors"
                    >
                      Texto Integral →
                    </a>
                  </div>

                  {/* Botão e Bloco "Gerar Explicação" — Legislação-Chave por Tributo */}
                  <CardExplicacaoLegislacao
                    compacto
                    norma={{
                      chave_norma: derivarChaveNorma({
                        titulo: item.titulo,
                        numero: item.numero,
                        ano: item.ano,
                        tributo: item.tributo,
                      }),
                      titulo: item.titulo,
                      ementa: item.ementa,
                      tipo: item.tipo,
                      numero: item.numero,
                      ano: item.ano,
                      tributo: item.tributo,
                      orgao: item.orgao,
                      link_oficial: item.linkOficial,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SEÇÃO 3: RESULTADOS DE BUSCA / OUTRAS MATÉRIAS ENCONTRADAS */}
        {outrasNormas.length > 0 && (
          <section className="space-y-4 pt-4">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <h2 className="text-lg sm:text-xl font-heading font-bold text-[#07132B]">
                Outras Normas & Proposições Relacionadas
              </h2>
              <span className="text-xs text-slate-500 font-mono">
                {outrasNormas.length} resultado(s)
              </span>
            </div>

            <div className="space-y-3">
              {outrasNormas.map((norma) => (
                <div
                  key={norma.id}
                  className="bg-white rounded-xl border border-slate-200 p-4 hover:border-slate-300 transition-all space-y-2"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <button
                        type="button"
                        onClick={() => abrirFichaNorma(norma)}
                        className="font-bold text-sm text-[#07132B] hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] focus-visible:ring-offset-2 rounded"
                        aria-label={`Abrir ficha detalhada da norma ${norma.titulo}`}
                      >
                        {norma.titulo}
                      </button>
                      {norma.alertaVencimento && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-[#D4AF37]/15 text-[#07132B] border border-[#D4AF37]/40">
                          {norma.alertaVencimento}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-mono text-slate-500">
                      {norma.dataPublicacao}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{norma.ementa}</p>
                  <div className="flex items-center justify-between pt-2 text-xs border-t border-slate-100">
                    <span className="text-slate-500 text-[11px]">
                      {norma.orgao} • {norma.tributo}
                    </span>
                    <a
                      href={norma.linkOficial}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#07132B] hover:text-[#D4AF37] underline"
                    >
                      Ver documento
                    </a>
                  </div>

                  {/* Botão e Bloco "Gerar Explicação" — Resultados de Busca Automática / LexML / Senado */}
                  <CardExplicacaoLegislacao
                    norma={{
                      chave_norma: derivarChaveNorma(norma),
                      titulo: norma.titulo,
                      ementa: norma.ementa,
                      tipo: norma.tipo,
                      numero: norma.numero,
                      ano: norma.ano,
                      tributo: norma.tributo,
                      orgao: norma.orgao,
                      link_oficial: norma.linkOficial,
                    }}
                  />
                </div>
              ))}
            </div>
          </section>
        )}

        {carregando && (
          <div className="p-8 text-center text-xs text-slate-500 font-mono">
            Carregando repositório de legislação...
          </div>
        )}

        {/* OPÇÕES FINAIS: PROPOSTA PERSONALIZADA & AGENDE COM ESPECIALISTA */}
        <SecaoDuplaAcaoFinal
          id="legislacao-acoes-finais"
          titulo="Dúvidas sobre o Impacto das Normas no seu Negócio?"
          subtitulo="Solicite uma proposta personalizada de assessoria e monitoramento normativo ou agende uma reunião reservada com nosso especialista tributário."
        />

        {/* FICHA DETALHADA DA NORMA — vale para TODAS as normas (acervo, Senado/Câmara, jurisprudência) */}
        <FichaNormaDetalhada
          norma={normaFicha}
          aberto={fichaAberta}
          onFechar={() => {
            setFichaAberta(false)
            setNormaFicha(null)
          }}
        />
      </main>
    </div>
  )
}
