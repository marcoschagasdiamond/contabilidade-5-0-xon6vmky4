/**
 * Simples na Reforma 2027 — 0118: Tradução C50 nos prazos (Fatia 2).
 *
 * Acrescenta o campo `traducao_c50` (texto opcional) na coleção
 * `prazos_simples_reforma` — a explicação SEM juridiquês de cada prazo, em
 * linguagem de dono de negócio, exibida no PrazosOpcaoSimples sob "O que vale".
 *
 * Idempotente: só adiciona o campo se ele não existir e só atualiza as 14
 * linhas cuja tradução ainda está vazia (no-op em banco já migrado; em banco
 * vazio aplica o seed da 0117 e em seguida preenche as traduções). NÃO recria
 * a coleção.
 */
migrate(
  (app) => {
    // 1) campo novo (opcional) — guarda contra re-execução
    const col = app.findCollectionByNameOrId('prazos_simples_reforma')
    if (!col.fields.getByName('traducao_c50')) {
      col.fields.add(new TextField({ name: 'traducao_c50', max: 600 }))
      app.save(col)
    }

    // 2) traduções por ordem do prazo (mesmas 14 linhas da 0117)
    const TRADUCOES = {
      1: 'A opção pelo regime regular vale a partir de 1º de janeiro do ano seguinte e não pode ser desfeita, salvo cancelamento dentro da janela própria (novembro).',
      2: 'Arrependeu da opção feita em setembro? Novembro é a última chance de cancelar — depois não tem mais volta.',
      3: 'Há dúvida sobre até quando dá para desistir da opção de 2026: uma fonte diz 20/12, a norma diz 30/11. Confirme no Portal do Simples antes de decidir.',
      4: 'Última chance de optar pelo DAS reduzido com efeito já em 1º de julho — depois só no ano seguinte.',
      5: 'Se optou na janela de março, maio é o mês para desfazer (irretratável). A Receita avisou que esse prazo pode mudar: acompanhe.',
      6: 'Quem quer entrar no regime regular a partir de 2028 precisa optar em setembro de 2027 — perdeu, espera mais um ano.',
      7: 'Optou na janela de setembro de 2027? Novembro de 2027 é a última chance de cancelar.',
      8: 'Empresa recém-aberta: a escolha do regime regular é feita na mesma hora da opção pelo Simples e vale desde a inscrição no CNPJ — não deixa para depois.',
      9: 'Quem quer seguir (ou entrar) no Simples em 2028 precisa pedir a opção em setembro de 2027; cancelamento em novembro.',
      10: 'Em 1º de janeiro de 2027 a CBS/IBS entram e PIS/Cofins saem de vez — a partir daí o cálculo muda de base.',
      11: 'Quem virou optante em 2027 precisa conferir receita e folha informadas no Portal até 20/12 (e dezembro até 20/01) — se não mexer, vale o que a Receita pré-preencheu, que pode estar errado.',
      12: 'Declaração anual do Simples (Defis) do ano de 2026: até 31/03/2027 pelo PGDAS-D. Não entregou, multa.',
      13: 'Valores de vendas de 2026 que o cliente só recebeu em dezembro entram na apuração de dezembro — não deixe para lançar em janeiro.',
      14: 'A nota fiscal eletrônica nacional passa a ser obrigatória para ME e EPP do Simples a partir de 01/11/2026 — fonte secundária, confirme antes de cobrar do cliente.',
    }

    const registros = app.findRecordsByFilter('prazos_simples_reforma', '', 'ordem', 200, 0)
    let atualizadas = 0
    for (const rec of registros) {
      const ordem = rec.getInt('ordem')
      const trad = TRADUCOES[ordem]
      if (!trad) continue
      if (rec.getString('traducao_c50')) continue // já preenchida: no-op
      rec.set('traducao_c50', trad)
      app.save(rec)
      atualizadas++
    }
    console.log('[0118] traducao_c50: ' + atualizadas + ' prazos atualizados')
  },
  (app) => {
    // Revert: remove os textos e o campo
    const col = app.findCollectionByNameOrId('prazos_simples_reforma')
    const registros = app.findRecordsByFilter('prazos_simples_reforma', '', 'ordem', 200, 0)
    for (const rec of registros) {
      rec.set('traducao_c50', '')
      app.save(rec)
    }
    if (col.fields.getByName('traducao_c50')) {
      col.fields.removeByName('traducao_c50')
      app.save(col)
    }
  },
)
