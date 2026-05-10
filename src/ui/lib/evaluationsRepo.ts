import { insforge } from '../../insforge/client'
import type { Evaluation } from './storage'

type EvaluationRow = {
  id: string
  user_id: string
  nombre: string
  profile: string
  docs: Record<string, unknown>
  outputs: Record<string, unknown>
  metadata?: Record<string, unknown> | null
  created_at: string
  updated_at: string
}

function rowToEvaluation(row: EvaluationRow): Evaluation {
  const meta = row.metadata && typeof row.metadata === 'object' ? row.metadata : {}
  return {
    id: row.id,
    nombre: row.nombre,
    createdAt: Date.parse(row.created_at),
    profile: (row.profile as any) ?? 'friendly',
    docs: (row.docs as any) ?? {},
    outputs: (row.outputs as any) ?? {},
    metadata: {
      docFileNames: (meta as { docFileNames?: Record<string, string> }).docFileNames,
    },
  }
}

function evaluationToRow(userId: string, ev: Evaluation): Omit<EvaluationRow, 'created_at' | 'updated_at'> & { created_at?: string } {
  return {
    id: ev.id,
    user_id: userId,
    nombre: ev.nombre,
    profile: ev.profile ?? 'friendly',
    docs: ev.docs as any,
    outputs: ev.outputs as any,
    metadata: (ev.metadata ?? {}) as any,
    created_at: new Date(ev.createdAt).toISOString(),
  }
}

export async function listEvaluations(userId: string) {
  const { data, error } = await insforge.database
    .from('evaluations')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) throw error
  const rows = (data ?? []) as EvaluationRow[]
  return rows.map(rowToEvaluation)
}

export async function upsertEvaluation(userId: string, ev: Evaluation) {
  // Usamos insert + update simple (evita depender de "upsert" del SDK).
  // Intentamos update primero; si no hay filas, insertamos.
  const updateRes = await insforge.database
    .from('evaluations')
    .update({
      nombre: ev.nombre,
      profile: ev.profile ?? 'friendly',
      docs: ev.docs as any,
      outputs: ev.outputs as any,
      metadata: (ev.metadata ?? {}) as any,
    })
    .eq('id', ev.id)
    .eq('user_id', userId)
    .select()

  if (updateRes.error) throw updateRes.error
  const updated = (updateRes.data ?? []) as EvaluationRow[]
  if (updated.length > 0) return rowToEvaluation(updated[0]!)

  const insertRes = await insforge.database
    .from('evaluations')
    .insert(evaluationToRow(userId, ev))
    .select()

  if (insertRes.error) throw insertRes.error
  const inserted = (insertRes.data ?? []) as EvaluationRow[]
  return inserted.length ? rowToEvaluation(inserted[0]!) : ev
}

