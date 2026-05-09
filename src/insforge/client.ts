import { createClient } from '@insforge/sdk'

const baseUrl =
  import.meta.env.VITE_INSFORGE_BASE_URL ?? 'https://27jfyy42.eu-central.insforge.app'

const anonKey = import.meta.env.VITE_INSFORGE_ANON_KEY

/**
 * El SDK corta las peticiones a 30s por defecto; `analyze` hace varias llamadas a Gemini con pausas
 * anti-429 y puede tardar varios minutos.
 */
const httpTimeoutMs = Number(
  import.meta.env.VITE_INSFORGE_HTTP_TIMEOUT_MS ?? String(8 * 60 * 1000),
)

/** En dev, las functions van por proxy de Vite (vite.config) para evitar CORS en el subhosting. */
const devFunctionsProxy =
  import.meta.env.DEV && typeof window !== 'undefined'
    ? `${window.location.origin}/insforge-fn`
    : undefined

export const insforge = createClient({
  baseUrl,
  anonKey,
  timeout: Number.isFinite(httpTimeoutMs) && httpTimeoutMs > 0 ? httpTimeoutMs : 8 * 60 * 1000,
  ...(devFunctionsProxy ? { functionsUrl: devFunctionsProxy } : {}),
})

