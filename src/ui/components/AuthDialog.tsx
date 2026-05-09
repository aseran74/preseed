import type { FormEvent } from 'react'
import { useMemo, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'

type Props = {
  open: boolean
  onClose: () => void
}

export function AuthDialog({ open, onClose }: Props) {
  const { signInWithPassword, signUp, signInWithOAuth } = useAuth()
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const title = useMemo(() => (mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'), [mode])

  if (!open) return null

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage(null)
    try {
      if (mode === 'login') {
        const res = await signInWithPassword({ email, password })
        if (!res.ok) {
          setMessage(res.message)
          return
        }
        onClose()
        return
      }

      const res = await signUp({ email, password, name: name.trim() || undefined })
      if (!res.ok) {
        setMessage(res.message)
        return
      }
      if (res.needsEmailVerification) {
        setMessage(res.message ?? 'Revisa tu email para verificar la cuenta.')
        return
      }
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="dialogOverlay" role="dialog" aria-modal="true" aria-label={title}>
      <div className="dialog">
        <div className="dialogHeader">
          <strong>{title}</strong>
          <button className="iconBtn" type="button" onClick={onClose} aria-label="Cerrar">
            ✕
          </button>
        </div>

        <div className="dialogTabs" role="tablist" aria-label="Autenticación">
          <button
            className="tabBtn"
            role="tab"
            aria-selected={mode === 'login'}
            data-active={mode === 'login' ? 'true' : 'false'}
            type="button"
            onClick={() => setMode('login')}
          >
            Logarse
          </button>
          <button
            className="tabBtn"
            role="tab"
            aria-selected={mode === 'signup'}
            data-active={mode === 'signup' ? 'true' : 'false'}
            type="button"
            onClick={() => setMode('signup')}
          >
            Registrarse
          </button>
        </div>

        <form onSubmit={submit} className="dialogBody">
          {mode === 'signup' ? (
            <label className="field">
              <span className="fieldLabel">Nombre</span>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Tu nombre" />
            </label>
          ) : null}

          <label className="field">
            <span className="fieldLabel">Email</span>
            <input
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
              autoComplete="email"
              inputMode="email"
              required
            />
          </label>

          <label className="field">
            <span className="fieldLabel">Contraseña</span>
            <input
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              type="password"
              required
            />
          </label>

          {message ? <div className="dialogMessage">{message}</div> : null}

          <div className="dialogActions">
            <button className="btn btnPrimary" type="submit" disabled={busy}>
              {busy ? 'Procesando…' : mode === 'login' ? 'Entrar' : 'Crear cuenta'}
            </button>
            <button className="btn btnGhost" type="button" onClick={onClose} disabled={busy}>
              Cancelar
            </button>
          </div>

          <div className="divider" />

          <div className="oauthRow">
            <button
              className="btn"
              type="button"
              onClick={() => void signInWithOAuth('google')}
              disabled={busy}
              aria-label="Entrar con Google"
            >
              Google
            </button>
            <button
              className="btn"
              type="button"
              onClick={() => void signInWithOAuth('github')}
              disabled={busy}
              aria-label="Entrar con GitHub"
            >
              GitHub
            </button>
          </div>

          <div className="hint">
            Nota: tu backend exige verificación de email. Si al registrarte te pide verificación, revisa el correo y completa el
            código.
          </div>
        </form>
      </div>
    </div>
  )
}

