import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { BRAND_NAME, BRAND_TAGLINE } from '../brand'

const LOGIN_LOGO_SRC = '/images.png'

function LoginBrandLogo({ compact }: { compact?: boolean }) {
  return (
    <div className={`authLogoWrap${compact ? ' authCardCompactLogo' : ''}`}>
      <img
        className="authLogo"
        src={LOGIN_LOGO_SRC}
        alt={BRAND_NAME}
        width={280}
        height={280}
        decoding="async"
      />
    </div>
  )
}

export function LoginPage() {
  const nav = useNavigate()
  const { user, isLoading, signInWithPassword, signUp, signInWithOAuth } = useAuth()

  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const title = useMemo(() => (mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta'), [mode])

  async function submit(e: React.FormEvent) {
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
        nav('/')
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
      nav('/')
    } finally {
      setBusy(false)
    }
  }

  if (isLoading) {
    return (
      <div className="authPage">
        <div className="authCard">
          <div className="authBrandCompact">
            <span className="seedVal seedVal--compact">{BRAND_NAME}</span>
            <span className="brandWordTagline brandWordTagline--compact">{BRAND_TAGLINE}</span>
          </div>
          <LoginBrandLogo compact />
          <strong>Cargando sesión…</strong>
          <div className="hint">Conectando con InsForge.</div>
        </div>
      </div>
    )
  }

  if (user) {
    return (
      <div className="authPage">
        <div className="authCard">
          <span className="seedVal seedVal--compact">SeedVal</span>
          <LoginBrandLogo compact />
          <strong>Ya has iniciado sesión</strong>
          <div className="hint">{user.email ?? ''}</div>
          <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
            <button className="btn btnPrimary" type="button" onClick={() => nav('/')}>
              Ir al dashboard
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="authPage">
      <div className="authCard" role="region" aria-label={title}>
        <p className="seedValHeroWrap">
          <span className="seedVal seedVal--hero">{BRAND_NAME}</span>
          <span className="brandWordTagline">{BRAND_TAGLINE}</span>
        </p>
        <LoginBrandLogo />
        <div className="authHeader">
          <strong>{title}</strong>
          <span className="hint">InsForge Auth</span>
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
          </div>

          <div className="divider" />

          <div className="oauthRow">
            <button className="btn" type="button" onClick={() => void signInWithOAuth('google')} disabled={busy}>
              Google
            </button>
            <button className="btn" type="button" onClick={() => void signInWithOAuth('github')} disabled={busy}>
              GitHub
            </button>
          </div>

          <div className="hint">
            Nota: tu backend exige verificación de email. Si al registrarte te pide verificación, revisa el correo y completa el código.
          </div>
        </form>
      </div>
    </div>
  )
}

