// Migration 0113 — Deduplicação de diagnósticos 'DG PROJECT E FINANCE LTDA' (correção da 0112).
//
// A 0112 rodou como no-op por dois motivos:
//   1) usava app.findAllRecordsByFilter (não existe na runtime goja — o correto é
//      app.findRecordsByFilter) e o try/catch engoliu o erro;
//   2) filtrava cnpj ~ "76040492000100" (só dígitos), que não casa com o valor
//      formatado '76.040.492/0001-00' gravado no banco.
//
// Regra (IDEMPOTENTE — no-op em banco vazio ou já limpo):
//   - busca diagnósticos de DG PROJECT (CNPJ formatado + tipo 'enquadramento'
//     + user 997htanqgdz2ndi); se houver MAIS de 1, mantém APENAS o mais
//     recente (maior created — a cópia de 05/11) e apaga os demais.
//
// Seleção é SEMPRE por condição — nunca por id hardcoded — para rodar sem efeito
// em qualquer cópia do projeto.

const CNPJ_FORMATADO = '76.040.492/0001-00'
const USER_ALVO = '997htanqgdz2ndi'
const TIPO_ALVO = 'enquadramento'

migrate(
  (app) => {
    let duplicados = []
    try {
      duplicados = app.findRecordsByFilter(
        'diagnosticos',
        `cnpj = "${CNPJ_FORMATADO}" && tipo_diagnostico = "${TIPO_ALVO}" && user_id = "${USER_ALVO}"`,
        '-created',
        100,
        0,
      )
    } catch (e) {
      console.log('[0113] falha ao buscar diagnósticos de DG PROJECT:', e)
      return
    }

    if (duplicados.length <= 1) {
      console.log(
        `[0113] ${duplicados.length} registro(s) de DG PROJECT (CNPJ ${CNPJ_FORMATADO}) — no-op`,
      )
      return
    }

    // O primeiro do sort '-created' é o mais recente (05/11) — mantido.
    const manter = duplicados[0]
    const apagar = duplicados.slice(1)
    for (const rec of apagar) {
      try {
        app.delete(rec)
        console.log(`[0113] cópia antiga apagada: ${rec.id} (created ${rec.get('created')})`)
      } catch (e) {
        console.log(`[0113] falha ao apagar ${rec.id}:`, e)
      }
    }
    console.log(
      `[0113] dedupe concluído: mantido ${manter.id} (${manter.get('created')}), apagadas ${apagar.length} cópia(s)`,
    )
  },
  // Down: no-op — cópias duplicadas não são recriadas
  (app) => {},
)
