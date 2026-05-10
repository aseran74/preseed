-- Metadatos por evaluación (p. ej. nombre del archivo subido por cada doc).
-- Ejecutar en InsForge si la tabla evaluations existía antes sin esta columna.

ALTER TABLE evaluations ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;
