import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { GoogleGenerativeAI } from '@google/generative-ai'

const PORT = process.env.PORT ? Number(process.env.PORT) : 8787
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || ''

const app = express()
app.use(cors({ origin: true }))
app.use(express.json({ limit: '8mb' }))

const ROOT = process.cwd()
const OUTPUTS_DIR = path.join(
  ROOT,
  'preseed-lab-main',
  'preseed-lab-main',
  'outputs',
)

function nowIso() {
  return new Date().toISOString()
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n))
}

function cheapScoreFromText(t) {
  const len = (t ?? '').trim().length
  // regla simple para demo: más info => mejor score (hasta cierto punto)
  return clamp(Math.round((len / 2500) * 10 * 10) / 10, 1.0, 8.2)
}

function renderChecklist({ nombre, docs, profile }) {
  const score = cheapScoreFromText(
    [docs.pitch_deck, docs.financials, docs.memo, docs.team].join('\n\n'),
  )
  const blockers = []
  if ((docs.financials ?? '').length < 300) blockers.push('Bloqueador: financials demasiado corto (faltan unit economics/burn/runway).')
  if ((docs.pitch_deck ?? '').length < 300) blockers.push('Bloqueador: pitch deck demasiado corto (falta historia, mercado y GTM).')
  if ((docs.team ?? '').length < 200) blockers.push('Riesgo: equipo poco detallado (roles/track record).')

  const tone =
    profile === 'brutal'
      ? 'Tono: Brutal VC (sin filtros).'
      : profile === 'operator'
        ? 'Tono: Operator (ejecución y siguientes pasos).'
        : 'Tono: Friendly Mentor (constructivo).'

  return `# Checklist Evaluator — Pre-Seed Readiness

Startup: **${nombre}**
Fecha: ${nowIso()}
${tone}

## Readiness score
Score: **${score} /10**

## Diagnóstico (rápido)
- Claridad de propuesta de valor: ${(docs.pitch_deck ?? '').trim() ? 'presente' : 'pendiente'}
- Finanzas / unit economics: ${(docs.financials ?? '').trim() ? 'presente' : 'pendiente'}
- Plan y tesis (memo): ${(docs.memo ?? '').trim() ? 'presente' : 'pendiente'}
- Equipo: ${(docs.team ?? '').trim() ? 'presente' : 'pendiente'}

## Deal-breakers / Bloqueadores (heurístico)
${blockers.length ? blockers.map((b) => `- ${b}`).join('\n') : '- No detectados por heurística.'}

## Recomendaciones (acciones)
- Define 3 métricas core (adquisición, activación, retención) y reporta baseline + objetivo 90 días.
- Añade unit economics mínimos: CAC (o proxy), margen bruto, payback, burn mensual, runway.
- Concreta ICP + canal dominante + 2 experimentos GTM con coste/tiempo.
`
}

function renderGlobalScore({ nombre, docs, profile, checklistMd }) {
  const score = cheapScoreFromText(checklistMd) + (profile === 'brutal' ? -0.3 : 0)
  const score10 = clamp(Math.round(score * 10) / 10, 1.0, 9.2)

  return `# Global Scorer — Resultado global

Startup: **${nombre}**
Fecha: ${nowIso()}
Perfil: **${profile}**

## Global score
Score: **${score10} /10**

## Deal-breakers (si aplica)
- (Demo) Si faltan finanzas detalladas: el round puede morir por credibilidad.

## Top 5 problemas
- Story/ICP no completamente afilado.
- Unit economics incompletos o sin supuestos claros.
- Plan de GTM demasiado general.
- Riesgos y mitigaciones no priorizados.
- Evidencia/tracción no comparada contra benchmarks.

## Recomendación de siguiente iteración (7 días)
- Reescribe “who/what/why now” en 3 bullets.
- Añade tabla simple: supuestos → ingresos → burn → runway.
- Define 2 canales: uno “rápido” (outbound) y uno “compuesto” (content/partners).
- Lista 5 competidores y tu wedge (por qué tú).
`
}

async function geminiGenerate({ nombre, docs, profile, analysisId }) {
  if (!GEMINI_API_KEY) {
    return null
  }

  const genAI = new GoogleGenerativeAI(GEMINI_API_KEY)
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
${docs.pitch_deck ?? ''}

## financials.md
${docs.financials ?? ''}

## memo.md
${docs.memo ?? ''}

## team.md
${docs.team ?? ''}`.trim()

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
Puedes referenciar de forma resumida el checklist anterior si es útil.
No menciones archivos ni marcadores.`

  const globalRes = await model.generateContent({
    contents: [{ role: 'user', parts: [{ text: globalPrompt }] }],
    generationConfig: {
      temperature: profile === 'brutal' ? 0.25 : 0.35,
      maxOutputTokens: 2600,
    },
  })
  const globalScore = globalRes?.response?.text?.() ?? ''

  return { checklist, globalScore }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, ts: Date.now(), gemini: Boolean(GEMINI_API_KEY) })
})

app.post('/api/analyze', async (req, res) => {
  try {
    const { nombre, profile, analysisId, docs } = req.body ?? {}
    if (!nombre || typeof nombre !== 'string') {
      return res.status(400).json({ ok: false, error: 'Falta nombre' })
    }
    if (!docs || typeof docs !== 'object') {
      return res.status(400).json({ ok: false, error: 'Faltan docs' })
    }

    await mkdir(OUTPUTS_DIR, { recursive: true })

    const p = profile ?? 'friendly'
    let checklist
    let globalScore
    let used = 'demo'
    let geminiError = null
    let geminiRaw = null

    const geminiOut = await geminiGenerate({ nombre, docs, profile: p, analysisId }).catch((e) => {
      geminiError = String(e?.message ?? e)
      console.error('[gemini] error:', geminiError)
      return null
    })
    if (geminiOut) {
      geminiRaw = `---CHECKLIST---\n${geminiOut.checklist}\n\n---GLOBAL---\n${geminiOut.globalScore}\n`
      const hasChecklist = Boolean(geminiOut.checklist?.trim())
      const hasGlobal = Boolean(geminiOut.globalScore?.trim())
      if (hasChecklist && hasGlobal) {
        checklist = geminiOut.checklist.trim() + '\n'
        globalScore = geminiOut.globalScore.trim() + '\n'
        used = 'gemini'
      } else {
        geminiError = 'Gemini devolvió checklist/global incompleto (posible límite de salida).'
        console.error('[gemini] incomplete output:', geminiError)
      }
    }

    if (!checklist || !globalScore) {
      checklist = renderChecklist({ nombre, docs, profile: p })
      globalScore = renderGlobalScore({ nombre, docs, profile: p, checklistMd: checklist })
    }

    const written = []
    await writeFile(path.join(OUTPUTS_DIR, 'checklist_readiness.md'), checklist, 'utf8')
    written.push('checklist_readiness.md')
    await writeFile(path.join(OUTPUTS_DIR, 'global_score.md'), globalScore, 'utf8')
    written.push('global_score.md')
    if (geminiRaw && used !== 'gemini') {
      await writeFile(path.join(OUTPUTS_DIR, 'gemini_raw.md'), geminiRaw, 'utf8')
      written.push('gemini_raw.md')
    }

    res.json({
      ok: true,
      analysisId: analysisId ?? 'unknown',
      used,
      geminiEnabled: Boolean(GEMINI_API_KEY),
      geminiError,
      outputsDir: OUTPUTS_DIR,
      written,
    })
  } catch (e) {
    res.status(500).json({ ok: false, error: String(e?.message ?? e) })
  }
})

app.listen(PORT, () => {
  console.log(`Local API listening on http://localhost:${PORT}`)
  console.log(`Outputs directory: ${OUTPUTS_DIR}`)
})

