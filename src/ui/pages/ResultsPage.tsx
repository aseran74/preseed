import { useMemo, useState } from 'react'
import {
  type OutputKey,
} from '../lib/storage'
import type { Evaluation } from '../lib/storage'
import { parseSignalsFromMarkdown } from '../lib/scoring'
import { useEvaluationsStore } from '../lib/useEvaluationsStore'
import { EvaluationCharts } from '../components/EvaluationCharts'
import { formatInsforgeError } from '../../lib/insforgeErrors'

const OUTPUTS: { key: OutputKey; label: string; hint: string }[] = [
  { key: 'global_score', label: 'Global Scorer', hint: 'Recomendado para señal final (score + deal-breakers).' },
  { key: 'checklist', label: 'Checklist Evaluator', hint: 'Diagnóstico rápido: readiness + gaps.' },
  { key: 'pitch_deck_analyst', label: 'Pitch Deck Analyst', hint: 'Narrativa, claridad, storytelling.' },
  { key: 'market_analyst', label: 'Market Analyst', hint: 'TAM/SAM/SOM, timing, competencia.' },
  { key: 'financial_analyst', label: 'Financial Analyst', hint: 'Unit economics, burn, proyecciones.' },
  { key: 'vc_partner', label: 'VC Partner', hint: 'Decisión de inversión, blockers.' },
  { key: 'growth_expert', label: 'Growth Expert', hint: 'GTM, palancas de crecimiento.' },
  { key: 'founder_validator', label: 'Founder Validator', hint: 'Credibilidad del equipo (web).' },
  { key: 'competitive_intelligence', label: 'Competitive Intelligence', hint: 'Panorama real de competidores.' },
  { key: 'market_validator', label: 'Market Validator', hint: 'Fact-check de claims del mercado.' },
  { key: 'vc_qa_simulator', label: 'VC Q&A Simulator', hint: 'Simulación de preguntas de VC.' },
] as const

async function readTextFile(file: File) {
  return await file.text()
}

function guessOutputKeyFromFilename(filename: string): OutputKey | null {
  const f = filename.toLowerCase()

  if (f.includes('global') && (f.includes('score') || f.includes('scorer'))) return 'global_score'
  if (f.includes('checklist') || f.includes('readiness')) return 'checklist'
  if (f.includes('pitch') && f.includes('deck')) return 'pitch_deck_analyst'
  if (f.includes('market') && (f.includes('analyst') || f.includes('validator'))) return f.includes('validator') ? 'market_validator' : 'market_analyst'
  if (f.includes('financial') || f.includes('finance') || f.includes('unit') || f.includes('burn')) return 'financial_analyst'
  if (f.includes('vc') && (f.includes('partner') || f.includes('decision'))) return 'vc_partner'
  if (f.includes('growth') || f.includes('gtm')) return 'growth_expert'
  if (f.includes('founder') || f.includes('team') || f.includes('validator')) return f.includes('market') ? 'market_validator' : 'founder_validator'
  if (f.includes('competitive') || f.includes('competitor') || f.includes('intelligence')) return 'competitive_intelligence'
  if (f.includes('qa') || f.includes('q&a') || f.includes('simulator') || (f.includes('vc') && f.includes('questions'))) return 'vc_qa_simulator'

  return null
}

export function ResultsPage() {
  const { evals, activeId, setActive, active, patch, usingRemote } = useEvaluationsStore()

  const [selectedKey, setSelectedKey] = useState<OutputKey>('global_score')
  const [text, setText] = useState('')
  const [status, setStatus] = useState<string | null>(null)

  const signals = useMemo(() => parseSignalsFromMarkdown(active?.outputs[selectedKey] ?? ''), [active, selectedKey])
  const quickSignals = useMemo(() => {
    const md = active?.outputs.global_score ?? active?.outputs.checklist ?? ''
    return parseSignalsFromMarkdown(md)
  }, [active])

  const currentOutput = active?.outputs[selectedKey] ?? ''

  function onActivate(id: string) {
    setActive(id)
    setStatus(null)
    setText('')
  }

  async function copyCurrent() {
    if (!currentOutput.trim()) {
      setStatus('No hay contenido para copiar en este output.')
      return
    }
    try {
      await navigator.clipboard.writeText(currentOutput)
      setStatus('Copiado al portapapeles.')
    } catch {
      setStatus('No pude copiar (permiso del navegador). Selecciona el texto manualmente.')
    }
  }

  async function saveOutput(md: string) {
    if (!active) {
      setStatus('Primero crea/activa una evaluación en “Nueva evaluación”.')
      return
    }
    const next: Evaluation = {
      ...active,
      outputs: {
        ...active.outputs,
        [selectedKey]: md,
      },
    }
    try {
      await patch(next)
      setStatus(`Guardado en “${active.nombre}” → ${selectedKey}. (${usingRemote ? 'InsForge' : 'local'})`)
    } catch (e) {
      setStatus(formatInsforgeError(e))
    }
  }

  async function onImportFile(file: File | null) {
    if (!file) return
    const md = await readTextFile(file)
    await saveOutput(md)
  }

  async function onImportFolder(files: FileList | null) {
    if (!files || files.length === 0) return
    if (!active) {
      setStatus('Primero crea/activa una evaluación en “Nueva evaluación”.')
      return
    }

    const entries = Array.from(files).filter((f) => /\.(md|txt)$/i.test(f.name))
    if (entries.length === 0) {
      setStatus('No encontré archivos .md/.txt en la carpeta seleccionada.')
      return
    }

    const activeEval = active
    const next: Evaluation = { ...activeEval, outputs: { ...activeEval.outputs } }
    const unmapped: string[] = []

    for (const f of entries) {
      const rel = (f as unknown as { webkitRelativePath?: string }).webkitRelativePath
      const name = rel && rel.length > 0 ? rel : f.name
      const key = guessOutputKeyFromFilename(name)
      if (!key) {
        unmapped.push(name)
        continue
      }
      next.outputs[key] = await readTextFile(f)
    }

    try {
      await patch(next)
    } catch (e) {
      setStatus(formatInsforgeError(e))
      return
    }

    if (unmapped.length) {
      setStatus(
        `Importado(s) ${entries.length - unmapped.length}/${entries.length}. No pude mapear: ${unmapped
          .slice(0, 4)
          .join(', ')}${unmapped.length > 4 ? '…' : ''}`,
      )
    } else {
      setStatus(`Importado(s) ${entries.length} archivo(s) desde la carpeta.`)
    }
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Resultados</h1>
          <p>
            Pega o importa markdown generado por los agentes (por ejemplo <b>Global Scorer</b>). La UI extrae señales (score /10,
            posibles bloqueadores y highlights), muestra <b>gráficas</b> comparativas y guarda localmente o en InsForge.
          </p>
        </div>
      </div>

      <div className="cardGrid">
        <section className="card">
          <h2>Activa</h2>
          <div className="value">
            <div className="score" style={{ fontSize: 36 }}>
              {active ? active.nombre : '—'}
            </div>
          </div>
          <div className="sub">
            {active ? `ID: ${active.id.slice(0, 8)}…` : 'No hay evaluación activa.'}
          </div>
        </section>

        <section className="card">
          <h2>Señal global</h2>
          <div className="value">
            <div className="score">{quickSignals.score10?.toFixed(1) ?? '—'}</div>
            <div className="badge">{quickSignals.dealBreakers.length ? 'bloqueadores' : 'sin bloqueadores detectados'}</div>
          </div>
          <div className="sub">Toma Global Scorer si existe; si no, Checklist.</div>
        </section>
      </div>

      <section className="panel">
        <div className="panelHeader">
          <strong>Vista gráfica</strong>
          <span className="hint">scores y bloqueadores por sección</span>
        </div>
        <div className="panelBody">
          <EvaluationCharts evaluation={active ?? undefined} />
        </div>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <strong>Seleccionar evaluación</strong>
          <span className="hint">{evals.length} total</span>
        </div>
        <div className="panelBody">
          <div className="pillRow">
            {evals.slice(0, 16).map((e) => (
              <button
                key={e.id}
                className="btn btnGhost"
                onClick={() => onActivate(e.id)}
                style={{ borderColor: e.id === activeId ? 'rgba(183, 255, 90, 0.35)' : undefined }}
              >
                {e.nombre}
              </button>
            ))}
          </div>
          {evals.length === 0 ? <div className="hint">Crea una evaluación en “Nueva evaluación”.</div> : null}
        </div>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <strong>Outputs</strong>
          <span className="hint">{usingRemote ? 'InsForge' : 'local'}</span>
        </div>
        <div className="panelBody">
          <label className="hint" style={{ display: 'grid', gap: 8 }}>
            Tipo de output
            <select
              className="input"
              value={selectedKey}
              onChange={(e) => setSelectedKey(e.target.value as OutputKey)}
            >
              {OUTPUTS.map((o) => (
                <option key={o.key} value={o.key}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <div className="hint">{OUTPUTS.find((o) => o.key === selectedKey)?.hint}</div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <button className="btn btnGhost" onClick={() => void copyCurrent()}>
              Copiar output actual
            </button>
            {status ? <span className="hint">{status}</span> : null}
          </div>

          <textarea
            className="input"
            style={{ minHeight: 240, resize: 'vertical', fontFamily: 'var(--mono)' }}
            readOnly
            value={currentOutput}
            placeholder="Aquí aparecerá el output generado (Checklist / Global Scorer)…"
          />

          <div className="divider" />

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <label className="btn btnGhost" style={{ cursor: 'pointer' }}>
              Importar carpeta outputs/
              <input
                type="file"
                // @ts-expect-error - atributo no estándar, pero soportado por Chromium/Edge.
                webkitdirectory="true"
                multiple
                className="sr-only"
                onChange={(e) => onImportFolder(e.target.files)}
              />
            </label>
            <label className="btn btnGhost" style={{ cursor: 'pointer' }}>
              Importar archivo (.md/.txt)
              <input
                type="file"
                accept=".md,.txt,text/markdown,text/plain"
                className="sr-only"
                onChange={(e) => onImportFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <button className="btn btnPrimary" onClick={() => void saveOutput(text)}>
              Guardar pegado
            </button>
          </div>

          <div className="hint">
            Sugerencia: selecciona <code style={{ fontFamily: 'var(--mono)' }}>preseed-ui/preseed-lab-main/preseed-lab-main/outputs/</code>.
          </div>

          <textarea
            className="input"
            style={{ minHeight: 180, resize: 'vertical', fontFamily: 'var(--mono)' }}
            placeholder="Pega aquí el output en Markdown…"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
        </div>
      </section>

      <section className="panel">
        <div className="panelHeader">
          <strong>Señales extraídas</strong>
          <span className="hint">del output seleccionado</span>
        </div>
        <div className="panelBody">
          <div className="pillRow">
            <span className="pill">
              <b>Score /10</b> {signals.score10?.toFixed(1) ?? '—'}
            </span>
            <span className="pill">
              <b>Bloqueadores</b> {signals.dealBreakers.length}
            </span>
            <span className="pill">
              <b>Highlights</b> {signals.highlights.length}
            </span>
          </div>

          {signals.dealBreakers.length ? (
            <div>
              <div className="hint" style={{ marginBottom: 8 }}>
                Bloqueadores (detectados por texto)
              </div>
              <div className="pillRow">
                {signals.dealBreakers.map((d, idx) => (
                  <span key={idx} className="pill" style={{ borderColor: 'rgba(255, 77, 109, 0.35)' }}>
                    <b>!</b> {d}
                  </span>
                ))}
              </div>
            </div>
          ) : (
            <div className="hint">No se han detectado “deal-breakers/bloqueadores” en el texto.</div>
          )}

          {signals.highlights.length ? (
            <div>
              <div className="hint" style={{ marginBottom: 8 }}>
                Highlights (heurístico)
              </div>
              <div className="pillRow">
                {signals.highlights.map((h, idx) => (
                  <span key={idx} className="pill">
                    {h}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </section>
    </>
  )
}

