-- Tabla de aprobación de acceso (ejecutar en el SQL editor de InsForge / Postgres del proyecto).
-- Ajusta las funciones JWT si tu instancia no usa auth.uid() / auth.jwt() al estilo Supabase.

CREATE TABLE IF NOT EXISTS user_access (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  approved_at TIMESTAMPTZ,
  approved_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_user_access_pending ON user_access (created_at)
  WHERE approved = FALSE;

ALTER TABLE user_access ENABLE ROW LEVEL SECURITY;

-- Re-ejecutar el script sin error si las políticas ya existen
DROP POLICY IF EXISTS user_access_select_own ON user_access;
DROP POLICY IF EXISTS user_access_select_admin ON user_access;
DROP POLICY IF EXISTS user_access_insert_own ON user_access;
DROP POLICY IF EXISTS user_access_update_admin ON user_access;

-- Lectura: cada usuario ve solo su fila; los admin ven todas.
CREATE POLICY user_access_select_own ON user_access
  FOR SELECT
  USING (auth.uid()::text = user_id);

CREATE POLICY user_access_select_admin ON user_access
  FOR SELECT
  USING (
    lower(coalesce(auth.jwt() ->> 'email', '')) IN ('admin@test.com', 'alvaroserr@gmail.com')
  );

-- Alta: solo la propia fila (registro pendiente).
CREATE POLICY user_access_insert_own ON user_access
  FOR INSERT
  WITH CHECK (auth.uid()::text = user_id);

-- Solo admin puede aprobar (actualizar approved, approved_at, approved_by).
CREATE POLICY user_access_update_admin ON user_access
  FOR UPDATE
  USING (
    lower(coalesce(auth.jwt() ->> 'email', '')) IN ('admin@test.com', 'alvaroserr@gmail.com')
  );
