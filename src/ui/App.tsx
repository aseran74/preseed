import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Activity, FlaskConical, LayoutDashboard, Sparkles } from 'lucide-react'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { NewEvaluationPage } from './pages/NewEvaluationPage'
import { WorkflowsPage } from './pages/WorkflowsPage'
import { ResultsPage } from './pages/ResultsPage'
import { useAuth } from '../auth/AuthContext'

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/nueva', label: 'Nueva evaluación', icon: FlaskConical },
  { to: '/workflows', label: 'Workflows (preseed-lab)', icon: Sparkles },
  { to: '/resultados', label: 'Resultados', icon: Activity },
] as const

export function App() {
  const { user, isLoading } = useAuth()

  if (isLoading) {
    return (
      <div className="authPage" role="status" aria-live="polite">
        <div className="authCard">
          <span className="seedVal seedVal--compact">SeedVal</span>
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

  return (
    <div className="appShell">
      <aside className="nav">
        <div className="brand">
          <div className="brandMark brandMarkLogo" aria-hidden="true">
            <img className="brandLogoImg" src="/images.png" alt="" width={40} height={40} decoding="async" />
          </div>
          <div className="brandTitle">
            <strong className="seedVal">SeedVal</strong>
            <span>Evaluación visual · local · pre-seed</span>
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
        </ul>
      </aside>

      <main className="main">
        <Routes>
          <Route path="/login" element={<Navigate to="/" replace />} />
          <Route path="/" element={<HomePage />} />
          <Route path="/nueva" element={<NewEvaluationPage />} />
          <Route path="/workflows" element={<WorkflowsPage />} />
          <Route path="/resultados" element={<ResultsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

