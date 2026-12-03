import pb from '@/lib/pocketbase/client'
import type { RecordModel } from 'pocketbase'
import type { CasoReforma } from '@/types/casoReforma'

/**
 * Serviço da Base de Casos Práticos da Reforma Tributária (coleção `casos_reforma`,
 * migração 0081). Leitura para qualquer usuário logado; escrita master/analista
 * (regras na coleção). Os dados entram EXCLUSIVAMENTE pela importação na tela
 * /reforma-tributaria/casos/importar — upsert por id_caso.
 */

const COLECAO = 'casos_reforma'

const CAMPOS = [
  'id',
  'id_caso',
  'bloco_tematico',
  'tributos_afetados',
  'tipo_operacao',
  'regime_contribuinte',
  'setor',
  'titulo',
  'situacao',
  'questao_central',
  'tratamento_entendimento',
  'fundamentacao_normativa',
  'impacto',
  'risco',
  'esforco',
  'prioridade',
  'acao_necessaria',
  'area_responsavel',
  'prazo',
  'observacoes_lacunas',
  'data_importacao',
  'created',
  'updated',
].join(',')

function esc(v: string): string {
  return (v || '').replace(/"/g, '\\"')
}

function paraCaso(rec: RecordModel): CasoReforma {
  const r = rec as any
  return {
    id: r.id,
    id_caso: r.id_caso || '',
    bloco_tematico: r.bloco_tematico || '',
    tributos_afetados: r.tributos_afetados || '',
    tipo_operacao: r.tipo_operacao || '',
    regime_contribuinte: r.regime_contribuinte || '',
    setor: r.setor || '',
    titulo: r.titulo || '',
    situacao: r.situacao || '',
    questao_central: r.questao_central || '',
    tratamento_entendimento: r.tratamento_entendimento || '',
    fundamentacao_normativa: r.fundamentacao_normativa || '',
    impacto: r.impacto || null,
    risco: r.risco || null,
    esforco: r.esforco || null,
    prioridade: r.prioridade || '',
    acao_necessaria: r.acao_necessaria || '',
    area_responsavel: r.area_responsavel || '',
    prazo: r.prazo || '',
    observacoes_lacunas: r.observacoes_lacunas || '',
    data_importacao: r.data_importacao || '',
    created: r.created,
    updated: r.updated,
  }
}

/** Lista todos os casos (para qualquer usuário logado). */
export async function listarCasosReforma(): Promise<CasoReforma[]> {
  const recs = await pb.collection(COLECAO).getFullList<RecordModel>({
    fields: CAMPOS,
    sort: 'id_caso',
  })
  return recs.map(paraCaso)
}

/** Busca o registro existente pelo id_caso (chave de upsert). */
async function buscarPorIdCaso(idCaso: string): Promise<CasoReforma | null> {
  try {
    const rec = await pb
      .collection(COLECAO)
      .getFirstListItem<RecordModel>(`id_caso = "${esc(idCaso)}"`, { fields: CAMPOS })
    return paraCaso(rec)
  } catch (_) {
    return null
  }
}

function payloadDoCaso(caso: CasoReforma): Record<string, unknown> {
  return {
    id_caso: caso.id_caso,
    bloco_tematico: caso.bloco_tematico,
    tributos_afetados: caso.tributos_afetados,
    tipo_operacao: caso.tipo_operacao,
    regime_contribuinte: caso.regime_contribuinte,
    setor: caso.setor,
    titulo: caso.titulo,
    situacao: caso.situacao,
    questao_central: caso.questao_central,
    tratamento_entendimento: caso.tratamento_entendimento,
    fundamentacao_normativa: caso.fundamentacao_normativa,
    impacto: caso.impacto || '',
    risco: caso.risco || '',
    esforco: caso.esforco || '',
    prioridade: caso.prioridade,
    acao_necessaria: caso.acao_necessaria,
    area_responsavel: caso.area_responsavel,
    prazo: caso.prazo,
    observacoes_lacunas: caso.observacoes_lacunas,
  }
}

export interface ResultadoUpsert {
  novos: number
  atualizados: number
  rejeitados: number
  falhas: Array<{ id_caso: string; motivo: string }>
}

/**
 * Upsert em lote por id_caso: cria o que não existe, atualiza o que existe.
 * Nunca duplica (chave única id_caso, índice unique na coleção).
 */
export async function upsertCasos(casos: CasoReforma[]): Promise<ResultadoUpsert> {
  const saida: ResultadoUpsert = { novos: 0, atualizados: 0, rejeitados: 0, falhas: [] }

  for (const caso of casos) {
    try {
      const existente = await buscarPorIdCaso(caso.id_caso)
      if (existente) {
        await pb.collection(COLECAO).update(existente.id, payloadDoCaso(caso))
        saida.atualizados++
      } else {
        await pb.collection(COLECAO).create(payloadDoCaso(caso))
        saida.novos++
      }
    } catch (e) {
      saida.rejeitados++
      saida.falhas.push({ id_caso: caso.id_caso, motivo: e instanceof Error ? e.message : 'erro' })
    }
  }
  return saida
}

/** Contagem rápida (estado vazio da tela de consulta). */
export async function contarCasos(): Promise<number> {
  try {
    return await pb
      .collection(COLECAO)
      .getFullList<RecordModel>({ fields: 'id' })
      .then((r) => r.length)
  } catch (_) {
    return 0
  }
}
