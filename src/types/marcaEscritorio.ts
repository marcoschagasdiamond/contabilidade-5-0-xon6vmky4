import pb from '@/lib/pocketbase/client'

/**
 * White-label — marca do escritório parceiro.
 *
 * C50 (Contabilidade 5.0) é a "fábrica técnica" do escritório; a marca do
 * escritório aparece nas telas/relatórios que os clientes dele acessam.
 * As telas internas da C50 (carteira, checklist, CRM) NÃO usam esta marca.
 */

export interface MarcaEscritorio {
  id: string
  owner_user: string
  escritorio_nome: string
  /** Nome do arquivo gravado no storage do PocketBase. */
  logo?: string
  cor_primaria: string
  cor_secundaria: string
  cor_acento: string
  mensagem_rodape: string
  mensagem_topo: string
  ativo: boolean
  updated?: string
}

/** Marca padrão da plataforma (Contabilidade 5.0). */
export const MARCA_PADRAO_C50: Omit<MarcaEscritorio, 'id' | 'owner_user' | 'ativo'> = {
  escritorio_nome: 'Contabilidade 5.0',
  cor_primaria: '#2ECC71',
  cor_secundaria: '#07132B',
  cor_acento: '#D4AF37',
  mensagem_rodape: 'Contabilidade Digital & Estratégica',
  mensagem_topo: '',
}

/** Marca padrão completa (formato de registro) — fallback quando não há marca ativa. */
export function marcaPadraoCompleta(): MarcaEscritorio {
  return { ...MARCA_PADRAO_C50, id: '', owner_user: '', logo: '', ativo: false }
}

export const CORES_PREDEFINIDAS = [
  '#2ECC71',
  '#145A32',
  '#07132B',
  '#D4AF37',
  '#2563EB',
  '#7C3AED',
  '#DB2777',
  '#EA580C',
  '#0D9488',
  '#DC2626',
]

/** URL pública do logo (campo file NÃO protegido → sem token). */
export function urlLogoMarca(marca: Pick<MarcaEscritorio, 'id' | 'logo'> | null): string | null {
  if (!marca?.logo) return null
  try {
    return pb.files.getURL(marca as any, marca.logo)
  } catch {
    return null
  }
}

/**
 * Normaliza uma cor digitada/colada para `#RRGGBB` (ou '' se inválida).
 * Aceita `rgb(...)`, `#RGB` e `#RRGGBB`.
 */
export function normalizarCorHex(valor: string): string {
  const v = (valor || '').trim()
  if (!v) return ''
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase()
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    return (
      '#' +
      v
        .slice(1)
        .split('')
        .map((c) => c + c)
        .join('')
    ).toLowerCase()
  }
  const m = v.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})/i)
  if (m) {
    const hex = m
      .slice(1)
      .map((n) =>
        Math.max(0, Math.min(255, parseInt(n, 10)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
    return '#' + hex
  }
  return ''
}

/** Carrega os dados da marca do escritório a partir de um registro PocketBase. */
export function registroParaMarca(rec: Record<string, any>): MarcaEscritorio {
  return {
    id: rec.id,
    owner_user: rec.owner_user || '',
    escritorio_nome: rec.escritorio_nome || '',
    logo: rec.logo || '',
    cor_primaria: normalizarCorHex(rec.cor_primaria) || MARCA_PADRAO_C50.cor_primaria,
    cor_secundaria: normalizarCorHex(rec.cor_secundaria) || MARCA_PADRAO_C50.cor_secundaria,
    cor_acento: normalizarCorHex(rec.cor_acento) || MARCA_PADRAO_C50.cor_acento,
    mensagem_rodape: rec.mensagem_rodape || '',
    mensagem_topo: rec.mensagem_topo || '',
    ativo: rec.ativo !== false,
    updated: rec.updated,
  }
}
