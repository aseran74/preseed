import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

/** Misma lógica que el SDK: base host → subdominio functions */
function deriveFunctionsUrl(base: string | undefined): string | undefined {
  if (!base) return undefined
  try {
    const { hostname } = new URL(base)
    if (!hostname.endsWith('.insforge.app')) return undefined
    const appKey = hostname.split('.')[0]
    return `https://${appKey}.functions.insforge.app`
  } catch {
    return undefined
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const fnTarget =
    env.VITE_INSFORGE_FUNCTIONS_URL?.replace(/\/$/, '') ||
    deriveFunctionsUrl(env.VITE_INSFORGE_BASE_URL)

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: fnTarget
        ? {
            // Mismo origen en dev → evita CORS con el subdominio *.functions.insforge.app
            '/insforge-fn': {
              target: fnTarget,
              changeOrigin: true,
              rewrite: (p) => p.replace(/^\/insforge-fn/, '') || '/',
              // analyze puede tardar varios minutos (varias llamadas a Gemini)
              timeout: 600_000,
              proxyTimeout: 600_000,
            },
          }
        : {},
    },
  }
})
