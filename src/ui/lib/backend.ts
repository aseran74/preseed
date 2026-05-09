import { InsForgeError } from '@insforge/sdk'
import { insforge } from '../../insforge/client'

type AnalyzeRequest = {
  nombre: string
  profile: 'friendly' | 'operator' | 'brutal'
  analysisId: string
  docs: Record<string, string | undefined>
}

function summarizeDocs(docs: Record<string, string | undefined>) {
  return Object.fromEntries(
    Object.entries(docs).map(([k, v]) => [k, typeof v === 'string' ? v.length : 0]),
  )
}

function logAnalyzeFailure(req: AnalyzeRequest, err: unknown) {
  const meta = {
    analysisId: req.analysisId,
    profile: req.profile,
    nombreLen: req.nombre?.length ?? 0,
    docChars: summarizeDocs(req.docs ?? {}),
  }
  if (err instanceof InsForgeError) {
    console.error('[preseed:analyze] InsForgeError', {
      ...meta,
      message: err.message,
      statusCode: err.statusCode,
      code: err.error,
      nextActions: err.nextActions,
    })
    return
  }
  console.error('[preseed:analyze] fallo', meta, err)
}

/**
 * Invoca la edge function `analyze` vía SDK (ruta correcta: `{functionsHost}/analyze`, no `/functions/analyze`).
 * En desarrollo, `insforge` usa el proxy `/insforge-fn` definido en vite.config.ts.
 */
export async function analyzeWithInsforge(req: AnalyzeRequest) {
  let data: unknown
  let error: unknown

  try {
    const r = await insforge.functions.invoke('analyze', { body: req })
    data = r.data
    error = r.error
  } catch (e) {
    logAnalyzeFailure(req, e)
    throw e
  }

  if (error) {
    logAnalyzeFailure(req, error)
    const extra =
      error instanceof InsForgeError
        ? ` (HTTP ${error.statusCode}${error.error ? ` · ${error.error}` : ''})`
        : ''
    const msg =
      error instanceof Error
        ? error.message
        : typeof error === 'object' && error !== null && 'message' in error
          ? String((error as { message: unknown }).message)
          : 'Error al invocar la función analyze'
    throw new Error(msg + extra)
  }

  const payload = data as {
    ok?: boolean
    error?: string
    used?: string
    outputs?: Record<string, string | undefined>
  }

  if (!payload || payload.ok !== true) {
    console.error('[preseed:analyze] respuesta no ok', {
      analysisId: req.analysisId,
      payloadKeys: payload ? Object.keys(payload) : [],
      serverError: payload?.error,
    })
    throw new Error(payload?.error ?? 'Respuesta inválida del análisis')
  }

  return payload as {
    ok: true
    used: string
    outputs: Record<string, string | undefined>
  }
}
