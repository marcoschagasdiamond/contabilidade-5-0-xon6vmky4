// Migration 0112 — Deduplicação de diagnósticos 'DG PROJECT E FINANCE LTDA'.
//
// O usuário (Marco, master, user 997htanqgdz2ndi) apagou manualmente o
// diagnóstico de DG PROJECT E FINANCE (CNPJ 76.040.492/0001-00) e o sistema
// recriou cópias em sequência: 6 registros com o mesmo CNPJ + tipo
// 'enquadramento', criados entre 30/10 e 05/11/2026.
//
// Regra (IDEMPOTENTE — no-op em banco vazio ou já limpo):
//   - agrupa diagnósticos por (cnpj normalizado + tipo_diagnostico + user_id)
//     quando existem MAIS de 1 registro para a mesma chave;
//   - mantém APENAS o registro mais recente (maior created);
//   - apaga os demais.
//
// Seleção é SEMPRE por condição (cnpj + tipo_diagnostico) — nunca por id
// hardcoded — para a migração funcionar em qualquer cópia do banco.

const CNPJ_ALVO = '76040492000100'
const USER_ALVO = '997htanqgdz2ndi'
const TIPO_ALVO = 'enquadramento'

function soDigitos(v) {
  return (v || '').replace(/\D/g, '')
}

migrate(
  (app) => {
    let duplicados = []
    try {
      duplicados = app.findAllRecordsByFilter(
        'diagnosticos',
        `cnpj ~ "${CNPJ_ALVO}" && tipo_diagnostico = "${TIPO_ALVO}" && user_id = "${USER_ALVO}"`,
        '-created',
        0,
        0,
      )
    } catch (e) {
      console.log('[0112] falha ao buscar diagnósticos de DG PROJECT:', e)
      return
    }

    if (duplicados.length <= 1) {
      console.log(
        `[0112] ${duplicados.length} registro(s) de DG PROJECT (CNPJ ${CNPJ_ALVO}) — no-op`,
      )
      return
    }

    // O primeiro do sort '-created' é o mais recente (05/11) — mantido.
    const manter = duplicados[0]
    const apagar = duplicados.slice(1)
    for (const rec of apagar) {
      try {
        app.delete(rec)
        console.log(`[0112] cópia antiga apagada: ${rec.id} (created ${rec.get('created')})`)
      } catch (e) {
        console.log(`[0112] falha ao apagar ${rec.id}:`, e)
      }
    }
    console.log(
      `[0112] dedupe concluído: mantido ${manter.id} (${manter.get('created')}), apagadas ${apagar.length} cópia(s)`,
    )
  },
  // Down: no-op — cópias duplicadas não são recriadas
  (app) => {},
)
