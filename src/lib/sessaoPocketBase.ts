/**
 * Alinhamento de sessão entre o authStore do PocketBase e a sessão persistida
 * no localStorage (bug do módulo "Serviços na Reforma": o guard RotaAutenticada
 * enxergava a sessão, mas o authStore estava vazio no momento da leitura — as
 * 4 requisições das coleções nem saíam do navegador por causa do corte cedo de
 * listarColecao()).
 *
 * O SDK padrão (LocalAuthStore) persiste token+model em uma chave do
 * localStorage ("pocketbase_auth" no SDK atual, "pocketbase_session" em
 * versões antigas). Se o authStore está vazio mas o storage tem uma sessão,
 * recolocamos os DOIS (token + model) no authStore antes da leitura — salvar
 * só o token deixaria isValid=false e o SDK não autenticaria a requisição.
 */
import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'

const CHAVES_PREFERIDAS = ['pocketbase_auth', 'pocketbase_session', 'pb_auth']

function chavesCandidatas(): string[] {
  if (typeof window === 'undefined' || !window.localStorage) return []
  const encontradas: string[] = []
  try {
    const total = window.localStorage.length
    for (let i = 0; i < total; i++) {
      const k = window.localStorage.key(i)
      if (k && (k.includes('pocketbase') || k === 'pb_auth') && !encontradas.includes(k)) {
        encontradas.push(k)
      }
    }
  } catch {
    /* storage indisponível — nada a restaurar */
  }
  // Preferência primeiro, depois o resto (todas são tentadas).
  return [...CHAVES_PREFERIDAS.filter((k) => encontradas.includes(k)), ...encontradas]
}

/**
 * Tenta recolocar a sessão persistida no authStore. Retorna true se, ao final,
 * o authStore tem sessão válida (token + model).
 */
export function restaurarAuthStoreDoStorage(): boolean {
  if (pb.authStore.isValid) return true
  for (const chave of chavesCandidatas()) {
    try {
      const bruto = window.localStorage.getItem(chave)
      if (!bruto) continue
      const dados = JSON.parse(bruto) as { token?: unknown; model?: unknown }
      if (
        typeof dados?.token === 'string' &&
        dados.token !== '' &&
        dados.model &&
        typeof dados.model === 'object'
      ) {
        const model = dados.model as RecordModel
        pb.authStore.save(dados.token, model)
        if (pb.authStore.isValid) return true
      }
    } catch {
      /* chave corrompida — tenta a próxima */
    }
  }
  return false
}

/**
 * Rede de segurança contra corrida de hidratação: espera um instante e tenta
 * restaurar de novo (cobre o authStore sendo preenchido depois da primeira
 * leitura do painel).
 */
export function aguardarHidratacaoSessao(ms = 350): Promise<boolean> {
  return new Promise((resolve) => {
    window.setTimeout(() => resolve(restaurarAuthStoreDoStorage()), ms)
  })
}
