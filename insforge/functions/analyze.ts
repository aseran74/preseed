const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, content-type',
  'access-control-allow-methods': 'GET,POST,OPTIONS',
}

function json(data: unknown, status = 200, extraHeaders?: Record<string, string>) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  })
}

function safeStr(x: unknown) {
  return typeof x === 'string' ? x : ''
}

function profileText(profile: string) {
  if (profile === 'brutal') return 'Eres un VC brutal, directo y crítico. No adornes.'
  if (profile === 'operator') return 'Eres un operador: práctico, orientado a ejecución, con pasos concretos.'
  return 'Eres un mentor amable: constructivo, claro y accionable.'
}

/** Evita prompts enormes (menos tokens y menos riesgo de timeout). */
function clipDoc(x: unknown, max = 4000) {
  const t = safeStr(x)
  if (t.length <= max) return t
  return t.slice(0, max) + '\n\n[...truncado por límite...]'
}

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms))
}

function retryAfterMsFrom429(body: string): number | null {
  const m = body.match(/retry in ([\d.]+)\s*s/i)
  if (m) return Math.ceil(parseFloat(m[1]) * 1000) + 500
  return null
}

/** Primer mensaje útil del JSON de error de Google (sin sustituir el texto real por uno genérico). */
function extractGeminiApiMessage(txt: string): string {
  try {
    const j = JSON.parse(txt)
    const m = j?.error?.message
    if (typeof m === 'string' && m.trim()) return m.trim().slice(0, 800)
  } catch {
    /* ignore */
  }
  return txt.replace(/\s+/g, ' ').trim().slice(0, 600)
}

function briefGeminiFailure(status: number, txt: string): string {
  const detail = extractGeminiApiMessage(txt)
  if (status === 429) {
    return (
      `Gemini 429 (límite de uso o RPM). Google dice: ${detail} — ` +
      `Si ya activaste facturación, suele faltar: (1) clave API creada **después** de enlazar facturación en Google AI Studio, ` +
      `(2) actualizar el secreto **GEMINI_API_KEY** en InsForge (no en .env.local del front). ` +
      `Docs: https://ai.google.dev/gemini-api/docs/rate-limits`
    )
  }
  return `Gemini error ${status}: ${detail}`
}

/**
 * Presupuesto total para la petición a Gemini. InsForge devuelve 502 ISOLATE_INTERNAL_FAILURE
 * si el aislamiento supera ~50–60s; hay que cortar antes y devolver JSON nosotros.
 */
const GEMINI_BUDGET_MS = Number(Deno.env.get('GEMINI_BUDGET_MS') ?? '42000')

async function geminiGenerate(
  model: string,
  apiKey: string,
  prompt: string,
  maxOutputTokens: number,
  budgetMs: number,
) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model,
  )}:generateContent?key=${encodeURIComponent(apiKey)}`

  const deadline = Date.now() + budgetMs
  let lastErr = ''

  for (let attempt = 0; attempt < 3; attempt++) {
    const remaining = deadline - Date.now()
    if (remaining < 4000) {
      throw new Error(
        'Tiempo de ejecución agotado (límite del hosting ~50s). Acorta los .md, usa análisis "Rápido" o sube GEMINI_BUDGET_MS si tu plan lo permite.',
      )
    }

    const ctrl = new AbortController()
    const kill = setTimeout(() => ctrl.abort(), remaining - 1500)

    try {
      const resp = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        signal: ctrl.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.35, maxOutputTokens },
        }),
      })

      if (resp.ok) {
        const data = await resp.json()
        const text =
          data?.candidates?.[0]?.content?.parts?.map((p: any) => p?.text ?? '').join('') ?? ''
        return String(text)
      }

      const txt = await resp.text().catch(() => '')
      lastErr = txt

      if (resp.status === 429 && attempt < 2) {
        const fromMsg = retryAfterMsFrom429(txt)
        let wait = Math.min(fromMsg ?? 6000, 12_000)
        const left = deadline - Date.now() - 4000
        if (left < 2000) {
          throw new Error(briefGeminiFailure(429, txt))
        }
        wait = Math.min(wait, left)
        await sleep(Math.max(500, wait))
        continue
      }

      throw new Error(briefGeminiFailure(resp.status, txt))
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        throw new Error(
          'Gemini no respondió a tiempo (abort por límite del hosting). Reduce tamaño de documentos o el modo de análisis.',
        )
      }
      throw err
    } finally {
      clearTimeout(kill)
    }
  }

  throw new Error(lastErr ? `Gemini (tras reintentos): ${lastErr.slice(0, 700)}` : 'Gemini: sin respuesta')
}

/** Solo secciones con contenido → prompt más corto y respuesta antes. */
function buildDocsSection(docs: Record<string, unknown>) {
  const parts: string[] = []
  const add = (key: string, title: string) => {
    const c = clipDoc(docs[key]).trim()
    if (c) parts.push(`## ${title}\n${c}`)
  }
  add('pitch_deck', 'pitch_deck.md')
  add('financials', 'financials.md')
  add('memo', 'memo.md')
  add('team', 'team.md')
  return parts.length ? parts.join('\n\n') : '(sin documentos; infiere lo mínimo)'
}

function parseDelimitedOutputs(text: string): Record<string, string> {
  const out: Record<string, string> = {}
  const re = /---BEGIN:([a-z0-9_]+)---\s*([\s\S]*?)\s*---END:\1---/g
  let m: RegExpExecArray | null
  while ((m = re.exec(text)) !== null) {
    const body = (m[2] ?? '').trim()
    if (body) out[m[1]] = body + '\n'
  }
  return out
}

const SECTION_HELP: Record<string, string> = {
  pitch_deck_analyst: 'Pitch Deck Analyst. Encabezado obligatorio: # Pitch Deck Analyst. Narrativa, estructura, claridad.',
  market_analyst: 'Market Analyst. Encabezado obligatorio: # Market Analyst. TAM/SAM/SOM, competencia, timing.',
  financial_analyst: 'Financial Analyst. Encabezado obligatorio: # Financial Analyst. Unit economics, burn, runway.',
  vc_partner: 'VC Partner. Encabezado obligatorio: # VC Partner. Decisión de inversión, riesgos.',
  growth_expert: 'Growth Expert. Encabezado obligatorio: # Growth Expert. GTM, canales, experimentos.',
  founder_validator: 'Founder Validator. Encabezado obligatorio: # Founder Validator. Equipo y credibilidad.',
  checklist: 'Checklist Evaluator. Encabezado obligatorio: # Checklist Evaluator — Pre-Seed Readiness.',
  vc_qa_simulator: 'VC Q&A Simulator. Encabezado obligatorio: # VC Q&A Simulator. Preguntas tipo VC + feedback.',
  competitive_intelligence:
    'Competitive Intelligence. Encabezado obligatorio: # Competitive Intelligence. Competidores, posicionamiento y diferenciación.',
  market_validator:
    'Market Validator. Encabezado obligatorio: # Market Validator. Contrasta claims de mercado con evidencia y riesgos.',
  global_score:
    'Global Scorer. Encabezado obligatorio: # Global Scorer — Resultado global. DEBE ser el ÚLTIMO bloque: sintetiza los bloques anteriores que ya escribiste en esta misma respuesta (no pidas texto externo). Score global, veredicto y 3–5 próximos pasos.',
}

function batchPrompt(keys: string[], base: string) {
  const tight = keys.length > 4
  const ultra = keys.length > 8
  const breve = ultra
    ? 'markdown mínimo (aprox. máx. 70 palabras o ~10 líneas por bloque)'
    : tight
      ? 'markdown compacto (aprox. máx. 100 palabras o ~12 líneas por bloque)'
      : 'markdown breve (aprox. máx. 160 palabras o ~18 líneas por bloque)'

  const perKey = keys
    .map((k, i) => {
      const hint = SECTION_HELP[k] ?? k
      const extra =
        k === 'global_score'
          ? 'Incluye "Score: X /10" global y "Deal-breakers" si aplica al conjunto.'
          : 'Incluye "Score: X /10" y "Deal-breakers".'
      return `${i + 1}) clave \`${k}\`: ${hint} — ${breve}, ${extra}`
    })
    .join('\n')

  return `${base}

Tarea: En UNA SOLA respuesta, emite EXACTAMENTE ${keys.length} bloques seguidos, en ESTE ORDEN: ${keys.join(' → ')}.
Sin texto antes del primer ---BEGIN.

Para cada clave K:
- línea exacta ---BEGIN:K---
- markdown del rol
- línea exacta ---END:K---

Roles:
${perKey}`.trim()
}

function keysForAnalysis(want: string): string[] {
  const g = 'global_score' as const
  const w = want.trim().toLowerCase()

  if (w === 'full') {
    return [
      'pitch_deck_analyst',
      'market_analyst',
      'financial_analyst',
      'vc_partner',
      'growth_expert',
      'founder_validator',
      'competitive_intelligence',
      'market_validator',
      'checklist',
      'vc_qa_simulator',
      g,
    ]
  }
  if (w === 'pitch') return ['pitch_deck_analyst', 'vc_partner', 'vc_qa_simulator', g]
  if (w === 'market') return ['market_analyst', 'checklist', g]
  if (w === 'meeting') return ['vc_qa_simulator', 'checklist', g]
  if (w === 'quick') return ['checklist', g]

  /** Un agente + global (ids `agent_*` desde la UI). */
  const agentPlusGlobal: Record<string, string> = {
    agent_checklist: 'checklist',
    agent_pitch_deck_analyst: 'pitch_deck_analyst',
    agent_market_analyst: 'market_analyst',
    agent_financial_analyst: 'financial_analyst',
    agent_vc_partner: 'vc_partner',
    agent_growth_expert: 'growth_expert',
    agent_founder_validator: 'founder_validator',
    agent_vc_qa_simulator: 'vc_qa_simulator',
    agent_competitive_intelligence: 'competitive_intelligence',
    agent_market_validator: 'market_validator',
  }
  if (w === 'agent_global_scorer') return [g]
  const single = agentPlusGlobal[w]
  if (single) return [single, g]

  return ['checklist', g]
}

export default async function handler(request: Request) {
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS })
  }
  if (request.method === 'GET') {
    return json({ ok: true, ts: Date.now() })
  }
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'Method not allowed' }, 405)
  }

  const rid = crypto.randomUUID()

  try {
    const apiKey = Deno.env.get('GEMINI_API_KEY') ?? ''
    if (!apiKey) {
      console.error('[analyze]', rid, 'missing GEMINI_API_KEY')
      return json({ ok: false, error: 'Missing GEMINI_API_KEY secret', requestId: rid }, 500, {
        'x-analyze-request-id': rid,
      })
    }

    const body = await request.json().catch(() => ({}))
    const nombre = safeStr(body?.nombre).trim()
    const profile = safeStr(body?.profile).trim() || 'friendly'
    const analysisId = safeStr(body?.analysisId).trim() || 'quick'
    const docs = body?.docs ?? {}

    if (!nombre) {
      console.warn('[analyze]', rid, 'validation: falta nombre')
      return json({ ok: false, error: 'Falta nombre', requestId: rid }, 400, { 'x-analyze-request-id': rid })
    }

    const base = `Actúa como los agentes de preseed-lab. Devuelve SIEMPRE Markdown.
Incluye SIEMPRE una línea exacta con: "Score: X /10" (X con 1 decimal) en cada bloque de agente (el global puede ser score agregado).
Incluye "Deal-breakers" con bullets donde corresponda.

${profileText(profile)}
Startup: ${nombre}
Análisis solicitado: ${analysisId}

DOCUMENTOS (Markdown):

${buildDocsSection(docs as Record<string, unknown>)}`.trim()

    const model = (Deno.env.get('GEMINI_MODEL') ?? 'gemini-2.5-flash').trim()
    const want = analysisId.toLowerCase()
    const keys = keysForAnalysis(want)

    // Una sola llamada; presupuesto total acotado para evitar 502 de la plataforma.
    const maxOut =
      keys.length > 9 ? 12_288 : keys.length >= 4 ? 8192 : keys.length === 2 ? 4096 : 3072
    const budget = Number.isFinite(GEMINI_BUDGET_MS) && GEMINI_BUDGET_MS > 10_000 ? GEMINI_BUDGET_MS : 42_000
    const prompt = batchPrompt(keys, base)

    console.log(
      JSON.stringify({
        msg: 'analyze:start',
        requestId: rid,
        analysisId: want,
        keys,
        model,
        maxOut,
        budgetMs: budget,
        promptChars: prompt.length,
        docChars: Object.fromEntries(
          Object.entries(docs as Record<string, unknown>).map(([k, v]) => [
            k,
            typeof v === 'string' ? v.length : 0,
          ]),
        ),
      }),
    )

    const text = await geminiGenerate(model, apiKey, prompt, maxOut, budget)

    console.log(
      JSON.stringify({
        msg: 'analyze:gemini_ok',
        requestId: rid,
        responseChars: text.length,
      }),
    )

    const outputs = parseDelimitedOutputs(text)

    if (Object.keys(outputs).length === 0) {
      console.error(
        JSON.stringify({
          msg: 'analyze:parse_empty',
          requestId: rid,
          snippet: text.slice(0, 1500),
        }),
      )
      return json(
        {
          ok: false,
          requestId: rid,
          error:
            'Gemini no devolvió bloques ---BEGIN/END--- reconocibles. Reintenta o acorta documentos.',
        },
        422,
        { 'x-analyze-request-id': rid },
      )
    }

    console.log(
      JSON.stringify({
        msg: 'analyze:done',
        requestId: rid,
        outputKeys: Object.keys(outputs),
      }),
    )

    return json({ ok: true, used: 'gemini', outputs, requestId: rid }, 200, { 'x-analyze-request-id': rid })
  } catch (e) {
    const err = e as Error
    console.error(
      JSON.stringify({
        msg: 'analyze:exception',
        requestId: rid,
        error: String(err?.message ?? e),
        stack: err?.stack?.split('\n').slice(0, 8).join(' | '),
      }),
    )
    return json(
      { ok: false, requestId: rid, error: String(err?.message ?? e) },
      500,
      { 'x-analyze-request-id': rid },
    )
  }
}
