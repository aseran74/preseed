import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { insforge } from '../insforge/client'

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
    // Por defecto, el SDK redirige el navegador; si no redirige, caerá aquí.
    if (error) return { ok: false as const, message: error.message ?? 'No se pudo iniciar con OAuth.' }
    if (data?.url) window.location.href = data.url
    return { ok: true as const }
  }, [])

  const signOut = useCallback(async () => {
    await insforge.auth.signOut()
    setUser(null)
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      user,
      isLoading,
      signInWithPassword,
      signUp,
      signInWithOAuth,
      signOut,
    }),
    [isLoading, signInWithOAuth, signInWithPassword, signOut, signUp, user],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth debe usarse dentro de <AuthProvider />')
  return ctx
}

