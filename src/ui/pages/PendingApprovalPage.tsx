import { useAuth } from '../../auth/AuthContext'
import { BRAND_NAME, BRAND_TAGLINE } from '../brand'

export function PendingApprovalPage() {
  const { user, signOut, refreshUserAccess, accessCheckError } = useAuth()

  return (
    <div className="authPage">
      <div className="authCard" style={{ maxWidth: 520 }}>
        <div className="authBrandCompact">
          <span className="seedVal seedVal--compact">{BRAND_NAME}</span>
          <span className="brandWordTagline brandWordTagline--compact">{BRAND_TAGLINE}</span>
        </div>
        <div className="authLogoWrap authCardCompactLogo">
          <img className="authLogo" src="/images.png" alt="" width={160} height={160} decoding="async" />
        </div>
        <strong>Acceso pendiente de aprobación</strong>
        <p className="hint" style={{ margin: '12px 0 0', lineHeight: 1.5 }}>
          Tu cuenta <b>{user?.email ?? ''}</b> está registrada, pero un administrador debe confirmarla antes de que
          puedas usar la aplicación y consumir análisis (tokens).
        </p>
        <p className="hint" style={{ margin: '10px 0 0', lineHeight: 1.5 }}>
          Cuando te den de alta, pulsa «Comprobar de nuevo» o vuelve a iniciar sesión.
        </p>
        {accessCheckError ? (
          <div className="dialogMessage" role="alert" style={{ marginTop: 14 }}>
            No se pudo verificar el acceso: {accessCheckError}. Si acabas de desplegar, ejecuta el SQL de{' '}
            <code className="inlineCode">insforge/schema-user-access.sql</code> en tu proyecto InsForge.
          </div>
        ) : null}
        <div className="dialogActions" style={{ marginTop: 18, justifyContent: 'flex-start' }}>
          <button className="btn btnPrimary" type="button" onClick={() => void refreshUserAccess()}>
            Comprobar de nuevo
          </button>
          <button className="btn btnGhost" type="button" onClick={() => void signOut()}>
            Cerrar sesión
          </button>
        </div>
      </div>
    </div>
  )
}
