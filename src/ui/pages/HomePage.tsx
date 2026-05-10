import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { loadEvaluations, findEvaluation, getActiveEvaluationId } from '../lib/storage'
import { parseSignalsFromMarkdown } from '../lib/scoring'
import { useAuth } from '../../auth/AuthContext'
import { AuthDialog } from '../components/AuthDialog'

export function HomePage() {
  const { user, isLoading, signOut } = useAuth()
  const [authOpen, setAuthOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)

  const { evals, active } = useMemo(() => {
    const evals = loadEvaluations().sort((a, b) => b.createdAt - a.createdAt)
    const active = findEvaluation(evals, getActiveEvaluationId())
    return { evals, active }
  }, [])

  const signals = useMemo(() => {
    const md = active?.outputs.global_score ?? active?.outputs.checklist ?? ''
    return parseSignalsFromMarkdown(md)
  }, [active])

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Tablero</h1>
          <p>
            Un visor local para organizar documentos, ejecutar workflows de <b>preseed-lab</b> y pegar/importar resultados.
            Empieza creando una evaluación y subiendo tus archivos.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {isLoading ? (
            <span className="hint">Cargando sesión…</span>
          ) : user ? (
            <div className={`profileMenu${profileMenuOpen ? ' profileMenu--open' : ''}`}>
              <button
                className="profileBtn"
                type="button"
                aria-label="Menú de perfil"
                aria-expanded={profileMenuOpen}
                onClick={() => setProfileMenuOpen((o) => !o)}
              >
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
                <span className="profileMeta">
                  <b>{user.profile?.name ?? 'Perfil'}</b>
                  <span>{user.email ?? ''}</span>
                </span>
              </button>
              <div className="profileDropdown" role="menu">
                <button
                  className="dropdownItem"
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false)
                    void signOut()
                  }}
                >
                  Cerrar sesión
                </button>
              </div>
            </div>
          ) : (
            <button className="btn btnPrimary" type="button" onClick={() => setAuthOpen(true)}>
              Logarse
            </button>
          )}
          <Link className="btn btnGhost" to="/workflows">
            Ver workflows
          </Link>
          <Link className="btn btnPrimary" to="/nueva">
            Nueva evaluación
          </Link>
        </div>
      </div>

      <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} />

      <div className="cardGrid">
        <section className="card">
          <h2>Evaluación activa</h2>
          <div className="value">
            <div className="score" style={{ fontSize: 36 }}>
              {active ? active.nombre : '—'}
            </div>
          </div>
          <div className="sub">
            {active ? new Date(active.createdAt).toLocaleString() : 'Crea una evaluación para comenzar.'}
          </div>
        </section>

        <section className="card">
          <h2>Señal rápida</h2>
          <div className="value">
            <div className="score">{signals.score10?.toFixed(1) ?? '—'}</div>
            <div className="badge">{signals.dealBreakers.length > 0 ? 'bloqueadores' : 'sin bloqueadores detectados'}</div>
          </div>
          <div className="sub">
            Extraído de <code style={{ fontFamily: 'var(--mono)' }}>outputs</code> pegados/importados (Global Scorer o Checklist).
          </div>
        </section>
      </div>

      <section className="panel">
        <div className="panelHeader">
          <strong>Últimas evaluaciones</strong>
          <span className="hint">{evals.length} guardada(s) en este navegador</span>
        </div>
        <div className="panelBody">
          {evals.length === 0 ? (
            <div className="hint">Aún no hay evaluaciones. Crea una en “Nueva evaluación”.</div>
          ) : (
            <div className="pillRow">
              {evals.slice(0, 10).map((e) => (
                <span key={e.id} className="pill">
                  <b>{e.nombre}</b> · {new Date(e.createdAt).toLocaleDateString()}
                </span>
              ))}
            </div>
          )}
          <div className="divider" />
          <div className="hint">
            Nota: la app guarda datos en <b>localStorage</b>. Si quieres compartir evaluaciones entre equipos, el siguiente paso es añadir
            export/import JSON o un backend.
          </div>
        </div>
      </section>
    </>
  )
}

