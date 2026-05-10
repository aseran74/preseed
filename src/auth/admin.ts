/** Emails con rol admin (validación de usuarios y acceso sin aprobación). */
const ADMIN_EMAILS_LOWER = new Set(['admin@test.com', 'alvaroserr@gmail.com'])

export function normalizeAuthEmail(email: string | undefined | null) {
  return (email ?? '').trim().toLowerCase()
}

export function isAdminEmail(email: string | undefined | null) {
  return ADMIN_EMAILS_LOWER.has(normalizeAuthEmail(email))
}
