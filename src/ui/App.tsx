import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Activity, FlaskConical, LayoutDashboard, LogOut, ShieldCheck, Sparkles } from 'lucide-react'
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
    <div className="appShell">
      <aside className="nav">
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
              <NavLink to={item.to} end={item.to === '/'}>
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

      <main className="main">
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

