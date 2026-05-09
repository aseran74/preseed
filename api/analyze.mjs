import { GoogleGenerativeAI } from '@google/generative-ai'

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n))
}

function safeStr(x) {
  return typeof x === 'string' ? x : ''
}

function nowIso() {
  return new Date().toISOString()
}

function fallbackChecklist({ nombre, profile }) {
  return `# Checklist Evaluator — Pre-Seed Readiness

Startup: **${nombre}**
Fecha: ${nowIso()}
Perfil: **${profile}**

## Readiness score
Score: **5.0 /10**

## Deal-breakers
- No detectados (fallback).
`
}

function fallbackGlobal({ nombre, profile }) {
  return `# Global Scorer — Resultado global

Startup: **${nombre}**
Fecha: ${nowIso()}
Perfil: **${profile}**

## Global score
Score: **5.0 /10**

## Deal-breakers
- No detectados (fallback).
`
}

async function geminiTwoCall({ apiKey, nombre, docs, profile, analysisId }) {
  const genAI = new GoogleGenerativeAI(apiKey)
  const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' })

  const profileText =
    profile === 'brutal'
      ? 'Eres un VC brutal, directo y crítico. No adornes.'
      : profile === 'operator'
        ? 'Eres un operador: práctico, orientado a ejecución, con pasos concretos.'
        : 'Eres un mentor amable: constructivo, claro y accionable.'

  const base = `Actúa como los agentes de preseed-lab. Devuelve SIEMPRE Markdown.
Incluye SIEMPRE una línea exacta con: "Score: X /10" (X con 1 decimal).
Incluye una sección "Deal-breakers" con bullets.

${profileText}
Startup: ${nombre}
Análisis solicitado: ${analysisId}

DOCUMENTOS (Markdown):

## pitch_deck.md
${safeStr(docs?.pitch_deck)}

## financials.md
${safeStr(docs?.financials)}

## memo.md
${safeStr(docs?.memo)}

## team.md
${safeStr(docs?.team)}`.trim()

  const checklistPrompt = `${base}

Tarea: Genera SOLO el output del agente "Checklist Evaluator".
Encabezado obligatorio: "# Checklist Evaluator — Pre-Seed Readiness".
No menciones archivos ni marcadores.`

  const checklistRes = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: checklistPrompt }] }],
    generationConfig: {
      temperature: profile === 'brutal' ? 0.25 : 0.35,
      maxOutputTokens: 2600,
    },
  })
  const checklist = checklistRes?.response?.text?.() ?? ''

  const globalPrompt = `${base}

Tarea: Genera SOLO el output del agente "Global Scorer".
Encabezado obligatorio: "# Global Scorer — Resultado global".
No menciones archivos ni marcadores.`

  const globalRes = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: globalPrompt }] }],
    generationConfig: {
      temperature: profile === 'brutal' ? 0.25 : 0.35,
      maxOutputTokens: 2600,
    },
  })
  const globalScore = globalRes?.response?.text?.() ?? ''

  return {
    checklist: checklist.trim() + '\n',
    global_score: globalScore.trim() + '\n',
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' })
    return
  }

  try {
    const { nombre, profile, analysisId, docs } = req.body ?? {}
    const p = profile ?? 'friendly'
    const name = typeof nombre === 'string' && nombre.trim() ? nombre.trim() : null
    if (!name) {
      res.status(400).json({ ok: false, error: 'Falta nombre' })
      return
    }

    const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || ''
    if (!apiKey) {
      res.status(400).json({ ok: false, error: 'Falta GEMINI_API_KEY en variables de entorno' })
      return
    }

    const out = await geminiTwoCall({
      apiKey,
      nombre: name,
      docs,
      profile: p,
      analysisId: analysisId ?? 'unknown',
    })

    // Normaliza si viniera vacío
    const checklist = out.checklist?.trim() ? out.checklist : fallbackChecklist({ nombre: name, profile: p })
    const global_score = out.global_score?.trim() ? out.global_score : fallbackGlobal({ nombre: name, profile: p })

    res.status(200).json({
      ok: true,
      used: 'gemini',
      outputs: {
        checklist,
        global_score,
      },
    })
  } catch (e) {
    const msg = String(e?.message ?? e)
    res.status(500).json({ ok: false, error: msg.slice(0, 2000) })
  }
}

