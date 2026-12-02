/**
 * Checklist de Adequação à Reforma Tributária — Fase 1 (v0.0.x).
 *
 * Coleção checklist_itens: um registro por item do plano de ação.
 *  - Registros de TEMPLATE: empresa = '' (o modelo de 9 blocos, ~153 itens).
 *  - Registros de INSTÂNCIA: empresa = id de clientes_empresas (progresso da empresa).
 *
 * Idempotente: cria a coleção somente se não existir e semeia item a item, pulando
 * os templates que já existem (chave subsecao|descricao) — no-op em banco já seedado.
 *
 * Acesso:
 *  - Leitura: usuário logado vê templates (empresa = '') e instâncias próprias
 *    (user_id = logado ou via empresa.user_id); master vê TUDO (incluindo clientes
 *    de analistas) — e-mail hardcoded do Marco + nivel_acesso = 'master'.
 *  - Escrita: dono do registro ou master. Exclusão: somente master.
 *
 * Seed: texto VERBATIM da versão revisada (9 blocos) fornecida pelo usuário — prazos
 * Dez/2026 a Dez/2027 e itens contínuos até 2032. O PDF original (7 blocos, 2025)
 * NÃO é a fonte da seed.
 */
const MASTER_EMAIL = 'marcoschagasdiamond@icloud.com'

const REGRA_LEITURA =
  "@request.auth.id != '' && (empresa = '' || user_id = @request.auth.id || empresa.user_id = @request.auth.id || @request.auth.nivel_acesso = 'master' || @request.auth.email = '" +
  MASTER_EMAIL +
  "')"
const REGRA_ESCRITA =
  "@request.auth.id != '' && (user_id = @request.auth.id || @request.auth.nivel_acesso = 'master' || @request.auth.email = '" +
  MASTER_EMAIL +
  "')"
const REGRA_MASTER =
  "@request.auth.id != '' && (@request.auth.nivel_acesso = 'master' || @request.auth.email = '" +
  MASTER_EMAIL +
  "')"

// ---------------------------------------------------------------------------
// SEED (VERBATIM — não reformular)
// ---------------------------------------------------------------------------
const SEED = [
  {
    bloco: 1,
    area: 'Sistemas e TI',
    objetivo:
      'garantir que ERP, emissor NF-e/NFS-e e apuração suportem IBS/CBS/IS nos prazos legais.',
    subsecoes: [
      {
        subsecao: '1.1 Diagnóstico de sistemas',
        prazo: 'Dez/2026',
        responsavel: 'TI + Fiscal',
        criticidade: 'Crítica',
        evidencia: 'relatório técnico do fornecedor',
        itens: [
          'homologar ERP quanto a IBS/CBS/IS e layout NF-e com grupos de tributação',
          'obter cronograma formal de releases do fornecedor com data de produção',
          'verificar compatibilidade do emissor NF-e/NFS-e com campos IBS/CBS e IS',
          'levantar necessidade de módulo de split payment e apuração assistida',
          'orçar custo total (licença, implantação, treinamento, infraestrutura)',
        ],
      },
      {
        subsecao: '1.2 Parametrização',
        prazo: 'Mar/2027',
        responsavel: 'Fiscal',
        criticidade: 'Crítica',
        evidencia: 'print de parametrização + termo de aceite',
        itens: [
          'cadastrar alíquotas de referência (CBS, IBS estadual, IBS municipal, IS)',
          'parametrizar regimes padrão, redução 30%, redução 60%, isenção e específicos',
          'configurar CST e classificação tributária IBS/CBS',
          'configurar crédito sobre aquisições com vinculação por destino',
          'parametrizar IS para NCM sujeito',
          'configurar apuração mensal segregada por ente (União, Estado, Município)',
          'configurar geração da EFD com blocos IBS/CBS',
        ],
      },
      {
        subsecao: '1.3 Integração e automação',
        prazo: 'Jun/2027',
        responsavel: 'TI',
        criticidade: 'Alta',
        evidencia: 'log de integração + teste documentado',
        itens: [
          'integrar split payment quando produção disponível',
          'automatizar cálculo IBS/CBS na emissão sem digitação manual',
          'integrar fiscal ao contábil com conciliação automática',
          'configurar alertas de prazo de apuração e obrigações',
        ],
      },
      {
        subsecao: '1.4 Testes e validação',
        prazo: 'Set/2027',
        responsavel: 'Fiscal + TI',
        criticidade: 'Crítica',
        evidencia: 'dossiê de testes com XMLs e relatórios',
        itens: [
          'emitir NF-e de teste com todos os grupos IBS/CBS',
          'testar crédito em compras com diferentes regimes',
          'simular apuração de mês completo em homologação',
          'testar EFD com dados reais de período fechado',
          'testar split payment em operação simulada',
        ],
      },
      {
        subsecao: '1.5 Infraestrutura e segurança',
        prazo: 'Dez/2026',
        responsavel: 'TI',
        criticidade: 'Alta',
        evidencia: 'política de backup + certificado válido',
        itens: [
          'dimensionar armazenamento para volume fiscal adicional',
          'backup automático de XMLs com teste de restauração',
          'certificado digital válido para todos os CNPJs do grupo',
        ],
      },
    ],
  },
  {
    bloco: 2,
    area: 'Cadastros e Classificação',
    objetivo:
      '100% do portfólio classificado no novo regime, com critério documentado e defensável.',
    subsecoes: [
      {
        subsecao: '2.1 Saneamento de cadastros',
        prazo: 'Fev/2027',
        responsavel: 'Fiscal',
        criticidade: 'Crítica',
        evidencia: 'base exportada + relatório de divergências',
        itens: [
          'exportar base completa de produtos e serviços',
          'revisar/corrigir NCM de todos os itens',
          'revisar/corrigir código de serviço',
          'padronizar descrições',
          'eliminar duplicidades e cadastros obsoletos',
        ],
      },
      {
        subsecao: '2.2 Enquadramento no novo regime',
        prazo: 'Jun/2027',
        responsavel: 'Fiscal',
        criticidade: 'Crítica',
        evidencia: 'planilha aprovada',
        itens: [
          'classificar alíquota padrão',
          'redução 30%',
          'redução 60%',
          'isentos e cesta básica',
          'sujeitos ao IS',
          'regimes específicos (combustíveis, serviços financeiros, imóveis, saúde, educação)',
          'criar campo "Regime da Reforma" e preencher 100% da base',
        ],
      },
      {
        subsecao: '2.3 Documentação do critério',
        prazo: 'Ago/2027',
        responsavel: 'Fiscal + Jurídico',
        criticidade: 'Alta',
        evidencia: 'parecer + memorial',
        itens: [
          'registrar critério técnico de cada enquadramento',
          'parecer para casos duvidosos e de fronteira',
          'procedimento de classificação para novos produtos',
          'aprovação formal pela diretoria',
        ],
      },
      {
        subsecao: '2.4 Auditoria de classificação',
        prazo: 'Out/2027',
        responsavel: 'Fiscal',
        criticidade: 'Alta',
        evidencia: 'relatório de auditoria',
        itens: [
          'auditar amostra representativa',
          'corrigir inconsistências',
          'revalidar com consultoria externa nos casos de maior exposição',
        ],
      },
    ],
  },
  {
    bloco: 3,
    area: 'Processos Internos',
    objetivo:
      'redesenhar o ciclo fiscal para operar dois sistemas simultâneos sem perda de controle.',
    subsecoes: [
      {
        subsecao: '3.1 Mapeamento',
        prazo: 'Jan/2027',
        responsavel: 'Processos',
        criticidade: 'Alta',
        evidencia: 'fluxograma AS-IS',
        itens: [
          'mapear emissão de documentos fiscais',
          'apuração de tributos',
          'apropriação e aproveitamento de créditos',
          'identificar pontos de ruptura com o novo modelo',
        ],
      },
      {
        subsecao: '3.2 Redesenho',
        prazo: 'Jun/2027',
        responsavel: 'Fiscal + Processos',
        criticidade: 'Crítica',
        evidencia: 'fluxograma TO-BE aprovado',
        itens: [
          'redesenhar emissão NF-e/NFS-e com novos grupos',
          'apuração mensal segregada por ente federativo',
          'criar gestão de créditos IBS/CBS',
          'criar conferência de entrada e validação de crédito',
          'fluxo de aprovação para operações especiais',
        ],
      },
      {
        subsecao: '3.3 Documentação',
        prazo: 'Set/2027',
        responsavel: 'Fiscal',
        criticidade: 'Alta',
        evidencia: 'manuais publicados',
        itens: [
          'manual de emissão',
          'manual de apuração IBS/CBS',
          'checklist de fechamento fiscal mensal',
          'procedimentos de exceção e contingência',
        ],
      },
      {
        subsecao: '3.4 Integração entre áreas',
        prazo: 'Ago/2027',
        responsavel: 'Fiscal',
        criticidade: 'Alta',
        evidencia: 'matriz RACI',
        itens: [
          'Fiscal↔Compras (validação de crédito na entrada)',
          'Fiscal↔Vendas (enquadramento na saída)',
          'Fiscal↔Financeiro (split payment e caixa)',
          'Fiscal↔Contabilidade (contas e conciliação)',
        ],
      },
      {
        subsecao: '3.5 Controles e indicadores',
        prazo: 'Out/2027',
        responsavel: 'Fiscal',
        criticidade: 'Média',
        evidencia: 'painel ativo',
        itens: [
          'indicadores de conformidade',
          'controle de prazos de acessórias',
          'painel de créditos a recuperar',
          'revisão periódica dos processos',
        ],
      },
    ],
  },
  {
    bloco: 4,
    area: 'Transição e Créditos',
    objetivo: 'proteger caixa e crédito na convivência entre sistema antigo e novo.',
    subsecoes: [
      {
        subsecao: '4.1 Estoque de créditos',
        prazo: 'Mar/2027',
        responsavel: 'Fiscal + Financeiro',
        criticidade: 'Crítica',
        evidencia: 'relatório de saldos por tributo',
        itens: [
          'saldo de crédito ICMS por estabelecimento',
          'saldo ISS',
          'saldo PIS/COFINS e demais federais',
          'regras de aproveitamento e ressarcimento por saldo',
          'impacto financeiro do cronograma de extinção',
        ],
      },
      {
        subsecao: '4.2 Split payment e capital de giro',
        prazo: 'Jun/2027',
        responsavel: 'Financeiro',
        criticidade: 'Crítica',
        evidencia: 'simulação de caixa',
        itens: [
          'simular recolhimento na liquidação financeira',
          'reprojetar fluxo de caixa com prazo líquido novo',
          'dimensionar capital de giro adicional',
          'avaliar linhas de crédito e antecipação',
        ],
      },
      {
        subsecao: '4.3 Convivência dos dois sistemas',
        prazo: 'Contínuo 2026-2032',
        responsavel: 'Fiscal',
        criticidade: 'Crítica',
        evidencia: 'cronograma de transição aprovado',
        itens: [
          'cronograma de redução gradual das alíquotas antigas',
          'extinção faseada PIS/COFINS/IPI',
          'redução e extinção ICMS/ISS',
          'critério de rateio de crédito na convivência',
        ],
      },
      {
        subsecao: '4.4 Simples Nacional',
        prazo: 'Set/2027',
        responsavel: 'Fiscal',
        criticidade: 'Alta',
        evidencia: 'simulação comparativa',
        itens: [
          'avaliar opção de recolhimento IBS/CBS fora do Simples',
          'simular carga comparativa',
          'definir critério de decisão e registrar escolha',
        ],
      },
      {
        subsecao: '4.5 Benefícios fiscais e contencioso',
        prazo: 'Dez/2027',
        responsavel: 'Jurídico + Fiscal',
        criticidade: 'Alta',
        evidencia: 'parecer + mapa de riscos',
        itens: [
          'mapear incentivos estaduais e compensação federativa',
          'risco de glosa de créditos ICMS sobre base de investimento',
          'contingência de teses em curso',
          'estratégia de manutenção ou renúncia',
        ],
      },
    ],
  },
  {
    bloco: 5,
    area: 'Capacitação',
    objetivo: 'equipe apta antes da entrada em produção.',
    subsecoes: [
      {
        subsecao: '5.1 Planejamento',
        prazo: 'Fev/2027',
        responsavel: 'RH + Fiscal',
        criticidade: 'Alta',
        evidencia: 'plano aprovado',
        itens: [
          'necessidades por função',
          'público-alvo e carga horária por trilha',
          'orçamento',
          'especialista externo para temas complexos',
        ],
      },
      {
        subsecao: '5.2 Execução',
        prazo: 'Mar-Set/2027',
        responsavel: 'RH + Fiscal',
        criticidade: 'Crítica',
        evidencia: 'lista de presença + avaliação',
        itens: [
          'treinar Fiscal (conceitos, cálculo, sistema)',
          'Compras (conferência de nota e validação de crédito)',
          'Vendas (emissão e impacto comercial)',
          'Financeiro (split payment e caixa)',
          'Contábil (lançamentos e conciliação)',
          'Diretoria (visão estratégica e risco)',
        ],
      },
      {
        subsecao: '5.3 Avaliação e reciclagem',
        prazo: 'Out/2027',
        responsavel: 'RH',
        criticidade: 'Média',
        evidencia: 'relatório de avaliação',
        itens: ['avaliação por trilha', 'lacunas e reforço', 'reciclagem antes do go-live'],
      },
      {
        subsecao: '5.4 Suporte contínuo',
        prazo: 'Contínuo',
        responsavel: 'Fiscal',
        criticidade: 'Média',
        evidencia: 'canal ativo + FAQ',
        itens: [
          'canal interno de dúvidas',
          'FAQ atualizado com mudanças regulatórias',
          'atualização anual obrigatória',
        ],
      },
    ],
  },
  {
    bloco: 6,
    area: 'Documentação e Compliance',
    objetivo: 'política, obrigações e contratos alinhados, com trilha de auditoria.',
    subsecoes: [
      {
        subsecao: '6.1 Política e manuais',
        prazo: 'Jun/2027',
        responsavel: 'Fiscal + Jurídico',
        criticidade: 'Alta',
        evidencia: 'política publicada',
        itens: [
          'aprovar política tributária do novo regime',
          'documentar critérios de classificação',
          'manual de procedimentos',
          'registrar decisões em ata/parecer',
        ],
      },
      {
        subsecao: '6.2 Obrigações acessórias',
        prazo: 'Abr/2027',
        responsavel: 'Fiscal',
        criticidade: 'Crítica',
        evidencia: 'calendário + protocolos',
        itens: [
          'mapear novas obrigações e leiautes',
          'calendário consolidado mensal/anual',
          'alertas de vencimento',
          'testar entrega da EFD com blocos IBS/CBS',
        ],
      },
      {
        subsecao: '6.3 Contratos e terceiros',
        prazo: 'Set/2027',
        responsavel: 'Jurídico',
        criticidade: 'Alta',
        evidencia: 'contratos revisados',
        itens: [
          'revisar cláusulas tributárias e de crédito em fornecedores',
          'repasse de tributos em clientes',
          'atualizar contratos de serviços',
          'comunicar formalmente fornecedores e clientes',
        ],
      },
      {
        subsecao: '6.4 Auditoria e conformidade',
        prazo: 'Nov/2027',
        responsavel: 'Fiscal + Auditoria',
        criticidade: 'Alta',
        evidencia: 'relatório de auditoria',
        itens: [
          'auditoria interna pré-go-live',
          'auditoria externa independente',
          'plano de contingência para não conformidades',
        ],
      },
      {
        subsecao: '6.5 Guarda e arquivo',
        prazo: 'Dez/2026',
        responsavel: 'TI + Fiscal',
        criticidade: 'Alta',
        evidencia: 'política de retenção',
        itens: [
          'política de guarda de documentos fiscais',
          'backup de XMLs com retenção legal',
          'repositório de legislação e normas aplicáveis',
        ],
      },
    ],
  },
  {
    bloco: 7,
    area: 'Financeiro e Precificação',
    objetivo: 'conhecer o impacto real na margem e reprecificar antes da virada.',
    subsecoes: [
      {
        subsecao: '7.1 Análise de impacto',
        prazo: 'Mai/2027',
        responsavel: 'Fiscal + Financeiro',
        criticidade: 'Crítica',
        evidencia: 'simulação por item',
        itens: [
          'carga atual por produto/serviço',
          'carga futura com IBS/CBS/IS',
          'itens com aumento e com redução de carga',
          'impacto no fluxo de caixa e na margem',
        ],
      },
      {
        subsecao: '7.2 Precificação',
        prazo: 'Ago/2027',
        responsavel: 'Diretoria + Comercial',
        criticidade: 'Crítica',
        evidencia: 'tabela aprovada',
        itens: [
          'estratégia de repasse tributário',
          'recalcular preços de todo o portfólio',
          'atualizar tabelas nos sistemas',
          'comunicar clientes com antecedência contratual',
        ],
      },
      {
        subsecao: '7.3 Gestão financeira',
        prazo: 'Set/2027',
        responsavel: 'Financeiro',
        criticidade: 'Alta',
        evidencia: 'projeção aprovada',
        itens: [
          'projetar fluxo de caixa da transição',
          'estratégia de monetização dos créditos acumulados',
          'capital de giro para convivência dos regimes',
        ],
      },
    ],
  },
  {
    bloco: 8,
    area: 'Jurídico e Consultoria',
    objetivo: 'antecipar risco jurídico e capturar oportunidade lícita de planejamento.',
    subsecoes: [
      {
        subsecao: '8.1 Assessoria',
        prazo: 'Mar/2027',
        responsavel: 'Diretoria',
        criticidade: 'Alta',
        evidencia: 'contrato + pareceres',
        itens: [
          'contratar consultoria especializada',
          'pareceres para enquadramentos complexos',
          'riscos tributários da transição',
          'oportunidades lícitas de planejamento',
        ],
      },
      {
        subsecao: '8.2 Acompanhamento regulatório',
        prazo: 'Contínuo',
        responsavel: 'Jurídico',
        criticidade: 'Alta',
        evidencia: 'boletim periódico',
        itens: [
          'monitorar leis complementares e resoluções',
          'regulamentações do Comitê Gestor do IBS',
          'participar de associações e fóruns setoriais',
          'alerta formal de mudança legislativa',
        ],
      },
    ],
  },
  {
    bloco: 9,
    area: 'Governança e Risco',
    objetivo: 'dar dono, rito e evidência ao processo de adequação.',
    subsecoes: [
      {
        subsecao: '9.1 Estrutura de governança',
        prazo: 'Jan/2027',
        responsavel: 'Diretoria',
        criticidade: 'Crítica',
        evidencia: 'ato de designação',
        itens: [
          'comitê de reforma tributária com patrocínio da diretoria',
          'dono do projeto e responsáveis por área',
          'rito de decisão e escalonamento',
          'periodicidade de reunião e pauta mínima',
        ],
      },
      {
        subsecao: '9.2 Matriz de risco',
        prazo: 'Fev/2027',
        responsavel: 'Fiscal + Jurídico',
        criticidade: 'Crítica',
        evidencia: 'matriz aprovada',
        itens: [
          'classificar cada item por probabilidade × impacto financeiro',
          'plano de resposta para riscos altos',
          'apetite de risco e limites de tolerância',
          'revisão trimestral',
        ],
      },
      {
        subsecao: '9.3 Trilha de auditoria',
        prazo: 'Contínuo',
        responsavel: 'Fiscal',
        criticidade: 'Alta',
        evidencia: 'dossiê por item',
        itens: [
          'exigir evidência documental de cada item concluído',
          'dossiê organizado por área e item',
          'registrar responsável, data e evidência de cada conclusão',
          'preservar histórico para defesa em fiscalização',
        ],
      },
      {
        subsecao: '9.4 Indicadores',
        prazo: 'Contínuo',
        responsavel: 'Fiscal',
        criticidade: 'Média',
        evidencia: 'painel mensal',
        itens: [
          '% de itens concluídos por área',
          '% da base de produtos enquadrada',
          'pendências críticas em aberto',
          'prazo médio de resolução',
        ],
      },
    ],
  },
]

migrate(
  (app) => {
    // ---------- coleção checklist_itens ----------
    let col = null
    try {
      col = app.findCollectionByNameOrId('checklist_itens')
    } catch (_) {}
    if (!col) {
      const colEmpresas = app.findCollectionByNameOrId('clientes_empresas')
      col = new Collection({
        name: 'checklist_itens',
        type: 'base',
        listRule: REGRA_LEITURA,
        viewRule: REGRA_LEITURA,
        createRule: REGRA_ESCRITA,
        updateRule: REGRA_ESCRITA,
        deleteRule: REGRA_MASTER,
        fields: [
          {
            name: 'empresa',
            type: 'relation',
            required: false,
            collectionId: colEmpresas.id,
            cascadeDelete: true,
            maxSelect: 1,
          },
          { name: 'user_id', type: 'text', required: false },
          { name: 'template_id', type: 'text', required: false },
          { name: 'bloco', type: 'number', required: true, onlyInt: true },
          { name: 'area', type: 'text', required: true },
          { name: 'subsecao', type: 'text', required: true },
          { name: 'descricao', type: 'text', required: true },
          { name: 'prazo', type: 'text', required: false },
          { name: 'responsavel', type: 'text', required: false },
          {
            name: 'criticidade',
            type: 'select',
            required: true,
            values: ['Crítica', 'Alta', 'Média'],
            maxSelect: 1,
          },
          {
            name: 'status',
            type: 'select',
            required: true,
            values: ['pendente', 'em_andamento', 'concluido'],
            maxSelect: 1,
          },
          { name: 'data_conclusao', type: 'text', required: false },
          { name: 'observacao', type: 'text', required: false },
          { name: 'evidencia', type: 'text', required: false },
          { name: 'created', type: 'autodate', onCreate: true, onUpdate: false },
          { name: 'updated', type: 'autodate', onCreate: true, onUpdate: true },
        ],
        indexes: [
          'CREATE UNIQUE INDEX idx_checklist_instancia ON checklist_itens (subsecao, descricao, empresa)',
          'CREATE INDEX idx_checklist_empresa ON checklist_itens (empresa)',
        ],
      })
      app.save(col)
      ec
    }

    // ---------- seed idempotente item a item (apenas templates, empresa = '') ----------
    const existentes = new Set()
    const templates = app.findRecordsByFilter('checklist_itens', "empresa = ''", '', 1000, 0)
    templates.forEach((t) => {
      existentes.add(t.getString('subsecao') + '|' + t.getString('descricao'))
    })

    let criados = 0
    SEED.forEach((bloco) => {
      bloco.subsecoes.forEach((sub) => {
        sub.itens.forEach((descricao) => {
          const chave = sub.subsecao + '|' + descricao
          if (existentes.has(chave)) return
          const rec = new Record(app.findCollectionByNameOrId('checklist_itens'))
          rec.set('empresa', '')
          rec.set('user_id', '')
          rec.set('template_id', '')
          rec.set('bloco', bloco.bloco)
          rec.set('area', bloco.area)
          rec.set('subsecao', sub.subsecao)
          rec.set('descricao', descricao)
          rec.set('prazo', sub.prazo)
          rec.set('responsavel', sub.responsavel)
          rec.set('criticidade', sub.criticidade)
          rec.set('status', 'pendente')
          rec.set('data_conclusao', '')
          rec.set('observacao', '')
          rec.set('evidencia', sub.evidencia)
          app.save(rec)
          criados++
        })
      })
    })

    console.log(
      '[Migração 0080] checklist_itens: ' +
        existentes.size +
        ' templates já existentes, ' +
        criados +
        ' criados agora.',
    )
  },
  (app) => {
    try {
      app.delete(app.findCollectionByNameOrId('checklist_itens'))
    } catch (_) {}
  },
)
