import { NavLink, Route, Routes } from 'react-router-dom'
import {
  Activity,
  FileText,
  FlaskConical,
  LayoutDashboard,
  LogIn,
  Sparkles,
} from 'lucide-react'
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

  return (
    <div className="appShell">
      <aside className="nav">
        <div className="brand">
          <div className="brandMark" aria-hidden="true">
            <FileText size={18} />
          </div>
          <div className="brandTitle">
            <strong>Preseed Lab</strong>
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
            {isLoading ? (
              <div className="hint" style={{ padding: '8px 12px' }}>
                Cargando sesión…
              </div>
            ) : user ? (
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
            ) : (
              <NavLink to="/login">
                <LogIn size={18} aria-hidden="true" />
                <span>Logarse</span>
              </NavLink>
            )}
          </li>
        </ul>
      </aside>

      <main className="main">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/nueva" element={<NewEvaluationPage />} />
          <Route path="/workflows" element={<WorkflowsPage />} />
          <Route path="/resultados" element={<ResultsPage />} />
        </Routes>
      </main>
    </div>
  )
}

