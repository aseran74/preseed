import { insforge } from '../insforge/client'

export type UserAccessRow = {
  user_id: string
  email: string
  approved: boolean
  created_at: string
  approved_at: string | null
  approved_by: string | null
}

/**
 * Crea fila pendiente si el usuario aún no existe (primer login / registro).
 */
export async function ensureUserAccessRecord(userId: string, email: string) {
  const { data: existing, error: selErr } = await insforge.database
    .from('user_access')
    .select('user_id')
    .eq('user_id', userId)
    .maybeSingle()

  if (selErr) throw selErr
  if (existing) return

  const { error: insErr } = await insforge.database.from('user_access').insert({
    user_id: userId,
    email: normalizeEmail(email),
    approved: false,
  })

  if (insErr) {
    const msg = String(insErr.message ?? insErr)
    if (/duplicate|unique/i.test(msg)) return
    throw insErr
  }
}

export async function fetchUserAccess(userId: string): Promise<UserAccessRow | null> {
  const { data, error } = await insforge.database
    .from('user_access')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle()

  if (error) throw error
  return (data as UserAccessRow | null) ?? null
}

export async function listPendingUserAccess(): Promise<UserAccessRow[]> {
  const { data, error } = await insforge.database
    .from('user_access')
    .select('*')
    .eq('approved', false)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data ?? []) as UserAccessRow[]
}

export async function approveUserAccess(targetUserId: string, adminEmail: string) {
  const { error } = await insforge.database
    .from('user_access')
    .update({
      approved: true,
      approved_at: new Date().toISOString(),
      approved_by: normalizeEmail(adminEmail),
    })
    .eq('user_id', targetUserId)

  if (error) throw error
}

function normalizeEmail(e: string) {
  return e.trim().toLowerCase()
}
