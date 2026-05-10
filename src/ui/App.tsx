import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import {
  Activity,
  FlaskConical,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NewEvaluationPage } from './pages/NewEvaluationPage'
import { WorkflowsPage } from './pages/WorkflowsPage'
import { ResultsPage } from './pages/ResultsPage'
import { PendingApprovalPage } from './pages/PendingApprovalPage'
import { AdminUsersPage } from './pages/AdminUsersPage'
import { useAuth } from '../auth/AuthContext'
import { BRAND_NAME, BRAND_TAGLINE } from './brand'

const baseNav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/nueva', label: 'Nueva evaluación', icon: FlaskConical },
  { to: '/workflows', label: 'Workflows (preseed-lab)', icon: Sparkles },
  { to: '/resultados', label: 'Resultados', icon: Activity },
] as const

const adminNavItem = { to: '/admin/usuarios', label: 'Validar usuarios', icon: ShieldCheck } as const

export function App() {
  const { user, isLoading, accessLoading, accessApproved, isAdmin, signOut } = useAuth()
  const location = useLocation()
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  useEffect(() => {
    setMobileNavOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 981px)')
    const onChange = () => {
      if (mq.matches) setMobileNavOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    if (!mobileNavOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false)
    }
    document.addEventListener('keydown', onKey)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prevOverflow
    }
  }, [mobileNavOpen])

  if (isLoading) {
    return (
      <div className="authPage" role="status" aria-live="polite">
        <div className="authCard">
          <div className="authBrandCompact">
            <span className="seedVal seedVal--compact">{BRAND_NAME}</span>
            <span className="brandWordTagline brandWordTagline--compact">{BRAND_TAGLINE}</span>
          </div>
          <div className="authLogoWrap authCardCompactLogo">
            <img
              className="authLogo"
              src="/images.png"
              alt=""
              width={200}
              height={200}
              decoding="async"
            />
          </div>
          <strong>Cargando sesión…</strong>
          <div className="hint">Comprobando tu cuenta en InsForge.</div>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    )
  }

  if (accessLoading) {
    return (
      <div className="authPage" role="status" aria-live="polite">
        <div className="authCard">
          <div className="authBrandCompact">
            <span className="seedVal seedVal--compact">{BRAND_NAME}</span>
            <span className="brandWordTagline brandWordTagline--compact">{BRAND_TAGLINE}</span>
          </div>
          <strong>Comprobando acceso…</strong>
          <div className="hint">Verificando aprobación de cuenta en el servidor.</div>
        </div>
      </div>
    )
  }

  if (!isAdmin && !accessApproved) {
    return <PendingApprovalPage />
  }

  const nav = isAdmin ? [...baseNav, adminNavItem] : [...baseNav]

  return (
    <div className={`appShell${mobileNavOpen ? ' appShell--navOpen' : ''}`}>
      <header className="appMobileHeader">
        <button
          type="button"
          className="appMobileMenuBtn"
          aria-expanded={mobileNavOpen}
          aria-controls="app-nav"
          onClick={() => setMobileNavOpen((o) => !o)}
        >
          {mobileNavOpen ? <X size={22} strokeWidth={2.25} aria-hidden="true" /> : <Menu size={22} strokeWidth={2.25} aria-hidden="true" />}
          <span className="sr-only">{mobileNavOpen ? 'Cerrar menú de navegación' : 'Abrir menú de navegación'}</span>
        </button>
        <div className="appMobileBrand" aria-hidden="true">
          <img className="appMobileBrandLogo" src="/images.png" alt="" width={32} height={32} decoding="async" />
          <span className="appMobileBrandName">{BRAND_NAME}</span>
        </div>
      </header>

      <button
        type="button"
        className={`navBackdrop${mobileNavOpen ? ' navBackdrop--visible' : ''}`}
        aria-label="Cerrar menú"
        tabIndex={mobileNavOpen ? 0 : -1}
        onClick={() => setMobileNavOpen(false)}
      />

      <aside id="app-nav" className={`nav${mobileNavOpen ? ' nav--open' : ''}`}>
        <div className="brand">
          <div className="brandMark brandMarkLogo" aria-hidden="true">
            <img className="brandLogoImg" src="/images.png" alt="" width={40} height={40} decoding="async" />
          </div>
          <div className="brandTitle">
            <strong className="seedVal">{BRAND_NAME}</strong>
            <span>{BRAND_TAGLINE}</span>
          </div>
        </div>

        <ul className="navList">
          {nav.map((item) => (
            <li key={item.to} className="navItem">
              <NavLink to={item.to} end={item.to === '/'} onClick={() => setMobileNavOpen(false)}>
                <item.icon size={18} aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            </li>
          ))}
          <li className="navItem" style={{ marginTop: 10 }}>
            <div className="navProfile">
              <span className="avatar" aria-hidden="true">
                {user.profile?.avatar_url ? (
                  <img src={String(user.profile.avatar_url)} alt="" />
                ) : (
                  <span className="avatarFallback">
                    {(user.profile?.name ?? user.email ?? 'U')
                      .toString()
                      .slice(0, 1)
                      .toUpperCase()}
                  </span>
                )}
              </span>
              <div className="navProfileMeta">
                <b>{user.profile?.name ?? 'Perfil'}</b>
                <span>{user.email ?? ''}</span>
              </div>
            </div>
          </li>
          <li className="navItem navSignOutItem">
            <button
              type="button"
              className="navSignOutBtn"
              onClick={() => void signOut()}
            >
              <LogOut size={18} aria-hidden="true" />
              <span>Cerrar sesión</span>
            </button>
          </li>
        </ul>
      </aside>

      <main id="main-content" className="main" tabIndex={-1}>
        <Routes>
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/nueva" element={<NewEvaluationPage />} />
          <Route path="/workflows" element={<WorkflowsPage />} />
          <Route path="/resultados" element={<ResultsPage />} />
          <Route
            path="/admin/usuarios"
            element={isAdmin ? <AdminUsersPage /> : <Navigate to="/" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

