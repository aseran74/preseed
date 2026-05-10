import type { Evaluation } from './storage'

export type ParsedSignals = {
  score10?: number
  dealBreakers: string[]
  highlights: string[]
}

/** Etiquetas cortas para ejes de gráficas (orden sugerido: global primero). */
const CHART_LABELS: Record<string, string> = {
  global_score: 'Global',
  checklist: 'Checklist',
  pitch_deck_analyst: 'Pitch',
  market_analyst: 'Mercado',
  financial_analyst: 'Finanzas',
  vc_partner: 'VC Partner',
  growth_expert: 'Growth',
  founder_validator: 'Founders',
  competitive_intelligence: 'Competencia',
  market_validator: 'Valid. mercado',
  vc_qa_simulator: 'Q&A VC',
}

const CHART_ORDER = [
  'global_score',
  'checklist',
  'pitch_deck_analyst',
  'market_analyst',
  'market_validator',
  'financial_analyst',
  'vc_partner',
  'growth_expert',
  'founder_validator',
  'competitive_intelligence',
  'vc_qa_simulator',
] as const

export type ScoreChartRow = {
  key: string
  label: string
  score: number
  blockers: number
}

export type ScoreChartStats = {
  count: number
  avg: number
  totalBlockers: number
  best: ScoreChartRow
  worst: ScoreChartRow
}

export function chartStatsFromRows(rows: ScoreChartRow[]): ScoreChartStats | null {
  if (!rows.length) return null
  let best = rows[0]!
  let worst = rows[0]!
  let sum = 0
  let totalBlockers = 0
  for (const r of rows) {
    sum += r.score
    totalBlockers += r.blockers
    if (r.score > best.score) best = r
    if (r.score < worst.score) worst = r
  }
  return {
    count: rows.length,
    avg: sum / rows.length,
    totalBlockers,
    best,
    worst,
  }
}

/** Una fila por cada output con markdown y score detectable (p. ej. `Score: 7.5 /10`). */
export function scoresFromEvaluation(ev: Evaluation | null | undefined): ScoreChartRow[] {
  if (!ev?.outputs) return []
  const rows: ScoreChartRow[] = []
  for (const key of CHART_ORDER) {
    const md = ev.outputs[key as keyof typeof ev.outputs]
    if (!md || typeof md !== 'string' || !md.trim()) continue
    const sig = parseSignalsFromMarkdown(md)
    if (sig.score10 === undefined) continue
    rows.push({
      key,
      label: CHART_LABELS[key] ?? key,
      score: sig.score10,
      blockers: sig.dealBreakers.length,
    })
  }
  return rows
}

const SCORE_RE = /\b(?:score|puntuaci[oó]n|readiness)\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*\/\s*10\b/i

export function parseSignalsFromMarkdown(md: string): ParsedSignals {
  const dealBreakers: string[] = []
  const highlights: string[] = []
  const lines = md.split(/\r?\n/)

  let score10: number | undefined
  for (const line of lines) {
    const m = line.match(SCORE_RE)
    if (m) {
      const n = Number(m[1])
      if (Number.isFinite(n)) score10 = Math.max(0, Math.min(10, n))
    }

    if (/\bdeal[-\s]?breaker(s)?\b/i.test(line) || /\bbloqueador(es)?\b/i.test(line)) {
      const trimmed = line.replace(/^[-*]\s*/, '').trim()
      if (trimmed.length > 0) dealBreakers.push(trimmed)
    }
    if (/^\s*[-*]\s+/.test(line) && (/\brecomendaci[oó]n\b/i.test(line) || /\bproblema\b/i.test(line))) {
      const trimmed = line.replace(/^[-*]\s*/, '').trim()
      if (trimmed.length > 0) highlights.push(trimmed)
    }
  }

  return {
    score10,
    dealBreakers: uniq(dealBreakers).slice(0, 8),
    highlights: uniq(highlights).slice(0, 10),
  }
}

function uniq(xs: string[]) {
  const seen = new Set<string>()
  const out: string[] = []
  for (const x of xs) {
    const k = x.toLowerCase()
    if (seen.has(k)) continue
    seen.add(k)
    out.push(x)
  }
  return out
}

