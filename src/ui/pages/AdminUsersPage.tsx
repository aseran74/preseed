import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { approveUserAccess, listPendingUserAccess, type UserAccessRow } from '../../lib/userAccessRepo'

export function AdminUsersPage() {
  const { user } = useAuth()
  const [rows, setRows] = useState<UserAccessRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const list = await listPendingUserAccess()
      setRows(list)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function approve(row: UserAccessRow) {
    const adminEmail = user?.email ?? ''
    if (!adminEmail) return
    setBusyId(row.user_id)
    setError(null)
    try {
      await approveUserAccess(row.user_id, adminEmail)
      setRows((prev) => prev.filter((r) => r.user_id !== row.user_id))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="topbar">
        <div>
          <h1>Validar usuarios</h1>
          <p className="hint">
            Aprueba cuentas nuevas para que puedan usar el tablero y los análisis. Solo administradores ven esta
            página.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <button className="btn btnGhost" type="button" onClick={() => void load()} disabled={loading}>
            Actualizar
          </button>
          <Link className="btn btnPrimary" to="/">
            Volver al dashboard
          </Link>
        </div>
      </div>

      {error ? (
        <div className="dialogMessage" role="alert" style={{ marginBottom: 16 }}>
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="hint">Cargando solicitudes pendientes…</p>
      ) : rows.length === 0 ? (
        <section className="card">
          <p>No hay usuarios pendientes de aprobación.</p>
        </section>
      ) : (
        <section className="card">
          <h2 style={{ marginTop: 0 }}>Pendientes ({rows.length})</h2>
          <div className="adminUserTableWrap">
            <table className="adminUserTable">
              <thead>
                <tr>
                  <th>Email</th>
                  <th>User ID</th>
                  <th>Alta</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.user_id}>
                    <td>{r.email}</td>
                    <td>
                      <code className="inlineCode">{r.user_id}</code>
                    </td>
                    <td>{new Date(r.created_at).toLocaleString('es')}</td>
                    <td>
                      <button
                        className="btn btnPrimary"
                        type="button"
                        disabled={busyId === r.user_id}
                        onClick={() => void approve(r)}
                      >
                        {busyId === r.user_id ? 'Aprobando…' : 'Aprobar acceso'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  )
}
