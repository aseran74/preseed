import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { insforge } from '../insforge/client'
import { isAdminEmail } from './admin'
import { ensureUserAccessRecord, fetchUserAccess } from '../lib/userAccessRepo'

type InsforgeUser = {
  id: string
  email?: string
  profile?: {
    name?: string
    avatar_url?: string
    [k: string]: unknown
  }
  [k: string]: unknown
}

type AuthState = {
  user: InsforgeUser | null
  isLoading: boolean
  /** Comprobación de fila user_access tras tener usuario */
  accessLoading: boolean
  /** true si admin (emails fijos) o fila approved */
  accessApproved: boolean
  accessCheckError: string | null
  isAdmin: boolean
  refreshUserAccess: () => Promise<void>
  signInWithPassword: (args: { email: string; password: string }) => Promise<{ ok: true } | { ok: false; message: string }>
  signUp: (args: { email: string; password: string; name?: string }) => Promise<
    | { ok: true; needsEmailVerification: boolean; message?: string }
    | { ok: false; message: string }
  >
  signInWithOAuth: (provider: 'google' | 'github') => Promise<{ ok: true } | { ok: false; message: string }>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<InsforgeUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [accessLoading, setAccessLoading] = useState(false)
  const [accessApproved, setAccessApproved] = useState(false)
  const [accessCheckError, setAccessCheckError] = useState<string | null>(null)

  const refreshUserAccess = useCallback(async () => {
    const u = user
    if (!u) {
      setAccessApproved(false)
      setAccessLoading(false)
      setAccessCheckError(null)
      return
    }
    if (isAdminEmail(u.email)) {
      setAccessApproved(true)
      setAccessLoading(false)
      setAccessCheckError(null)
      return
    }

    setAccessLoading(true)
    setAccessCheckError(null)
    try {
      await ensureUserAccessRecord(u.id, u.email ?? '')
      const row = await fetchUserAccess(u.id)
      setAccessApproved(row?.approved === true)
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setAccessCheckError(msg)
      setAccessApproved(false)
    } finally {
      setAccessLoading(false)
    }
  }, [user])

  useEffect(() => {
    let alive = true
    ;(async () => {
      setIsLoading(true)
      const { data, error } = await insforge.auth.getCurrentUser()
      if (!alive) return
      if (error) {
        setUser(null)
        setIsLoading(false)
        return
      }
      setUser((data?.user as InsforgeUser | null) ?? null)
      setIsLoading(false)
    })()
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    void refreshUserAccess()
  }, [refreshUserAccess])

  const signInWithPassword = useCallback(async ({ email, password }: { email: string; password: string }) => {
    const { data, error } = await insforge.auth.signInWithPassword({ email, password })
    if (error || !data?.user) {
      return { ok: false as const, message: error?.message ?? 'No se pudo iniciar sesión.' }
    }
    setUser(data.user as InsforgeUser)
    return { ok: true as const }
  }, [])

  const signUp = useCallback(async ({ email, password, name }: { email: string; password: string; name?: string }) => {
    const { data, error } = await insforge.auth.signUp({ email, password, name })
    if (error) {
      return { ok: false as const, message: error.message ?? 'No se pudo crear la cuenta.' }
    }

    const needsEmailVerification = Boolean(data?.requireEmailVerification && !data?.accessToken)
    if (data?.user) setUser(data.user as InsforgeUser)

    if (needsEmailVerification) {
      return {
        ok: true as const,
        needsEmailVerification: true,
        message: 'Cuenta creada. Revisa tu email: debes verificarlo (código) antes de poder entrar.',
      }
    }
    return { ok: true as const, needsEmailVerification: false }
  }, [])

  const signInWithOAuth = useCallback(async (provider: 'google' | 'github') => {
    const { data, error } = await insforge.auth.signInWithOAuth({
      provider,
      redirectTo: window.location.origin,
    })
    if (error) return { ok: false as const, message: error.message ?? 'No se pudo iniciar con OAuth.' }
    if (data?.url) window.location.href = data.url
    return { ok: true as const }
  }, [])

  const signOut = useCallback(async () => {
    try {
      await insforge.auth.signOut()
    } catch {
      /* Token inválido o red: igualmente cerramos sesión en la UI */
    }
    setUser(null)
    setAccessApproved(false)
    setAccessLoading(false)
    setAccessCheckError(null)
  }, [])

  const isAdmin = isAdminEmail(user?.email)

  const value = useMemo<AuthState>(
    () => ({
      user,
      isLoading,
      accessLoading,
      accessApproved,
      accessCheckError,
      isAdmin,
      refreshUserAccess,
      signInWithPassword,
      signUp,
      signInWithOAuth,
      signOut,
    }),
    [
      accessApproved,
      accessCheckError,
      accessLoading,
      isAdmin,
      isLoading,
      refreshUserAccess,
      signInWithOAuth,
      signInWithPassword,
      signOut,
      signUp,
      user,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider />')
  return ctx
}
