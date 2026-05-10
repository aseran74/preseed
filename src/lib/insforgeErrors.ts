import { InsForgeError } from '@insforge/sdk'

/** Token caducado o sesión inválida con InsForge. */
export function isInsforgeUnauthorized(err: unknown): boolean {
  if (err instanceof InsForgeError) {
    return err.statusCode === 401 || err.error === 'AUTH_UNAUTHORIZED'
  }
  if (typeof err === 'object' && err !== null) {
    const o = err as { statusCode?: number; error?: string }
    return o.statusCode === 401 || o.error === 'AUTH_UNAUTHORIZED'
  }
  return false
}

/** Mensaje legible para UI o throw new Error(...). */
export function formatInsforgeError(err: unknown): string {
  if (err instanceof InsForgeError) {
    return `${err.message} (${err.error}${err.statusCode != null ? ` · HTTP ${err.statusCode}` : ''})`
  }
  if (err instanceof Error) return err.message
  if (typeof err === 'object' && err !== null && 'message' in err) {
    const o = err as { message?: unknown; error?: unknown; statusCode?: unknown }
    const msg = typeof o.message === 'string' ? o.message : 'Error'
    const bits = [msg]
    if (typeof o.error === 'string') bits.push(o.error)
    if (typeof o.statusCode === 'number') bits.push(`HTTP ${o.statusCode}`)
    return bits.join(' · ')
  }
  return 'Error desconocido al hablar con InsForge'
}
