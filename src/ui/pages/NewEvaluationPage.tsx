import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Evaluation } from '../lib/storage'
import { useEvaluationsStore } from '../lib/useEvaluationsStore'
import { analyzeWithInsforge } from '../lib/backend'
import { ANALYSIS_MODES, DEFAULT_ANALYSIS_ID, findAnalysisMode } from '../lib/analysisModes'
import {
  DEMO_MD_BY_KEY,
  EMPTY_SCAFFOLD_BY_KEY,
  demoKeysForEvaluation,
} from '../lib/demoDocs'
import { CLAUDE_DOC_REDESIGN_GUIDE } from '../lib/claudeDocGuide'
import { formatInsforgeError } from '../../lib/insforgeErrors'

const PROFILES = [
  { id: 'friendly' as const, title: 'Friendly Mentor', desc: 'Constructivo, claro, sin destruirte.' },
  { id: 'operator' as const, title: 'Operator', desc: 'Práctico, orientado a ejecución y siguientes pasos.' },
  { id: 'brutal' as const, title: 'Brutal VC', desc: 'Directo y crítico (simula partner meeting).' },
] as const

const DOCS = [
  { key: 'pitch_deck' as const, label: 'Pitch deck (.md)', hint: 'Tu narrativa: problema, solución, mercado, tracción.' },
  { key: 'financials' as const, label: 'Financials (.md)', hint: 'Unit economics, burn, runway, proyecciones.' },
  { key: 'memo' as const, label: 'Memo (.md)', hint: 'Investment memo: tesis, plan, riesgos, milestones.' },
  { key: 'team' as const, label: 'Team (.md)', hint: 'Equipo: roles, credenciales, ejecución.' },
] as const

type DocSlot = (typeof DOCS)[number]['key']

function mergeDocFileName(ev: Evaluation, key: DocSlot, fileName: string | null): Evaluation {
  const docFileNames = { ...(ev.metadata?.docFileNames ?? {}) }
  if (fileName) docFileNames[key] = fileName
  else delete docFileNames[key]
  const has = Object.keys(docFileNames).length > 0
  return {
    ...ev,
    metadata: {
      ...ev.metadata,
      docFileNames: has ? docFileNames : undefined,
    },
  }
}

async function readText(file: File) {
  return await file.text()
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

async function copyTextToClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.left = '-9999px'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      return true
    } catch {
      return false
    }
  }
}

export function NewEvaluationPage() {
  const navigate = useNavigate()
  const [nombre, setNombre] = useState('')
  const [status, setStatus] = useState<string | null>(null)
  const [step, setStep] = useState<1 | 2>(1)
  const [running, setRunning] = useState(false)

  const { evals: existing, activeId, setActive, active, create, patch, usingRemote } = useEvaluationsStore()

  const [analysisId, setAnalysisId] = useState<string>(DEFAULT_ANALYSIS_ID)
  const [profileId, setProfileId] = useState<(typeof PROFILES)[number]['id']>('friendly')
  /** Solo errores reales del motor; separado del bloque “Qué incluye este modo” y de hints. */
  const [analyzeError, setAnalyzeError] = useState<string | null>(null)
  const [guideCopyHint, setGuideCopyHint] = useState<string | null>(null)
  const [syncing, setSyncing] = useState(false)
  /** Muestra el formulario para crear otra evaluación sin quitar la activa del histórico. */
  const [showNewEvalForm, setShowNewEvalForm] = useState(false)

  async function onCreate() {
    const trimmed = nombre.trim()
    if (!trimmed) {
      setStatus('Pon un nombre (ej. “Acme — Mayo 2026”).')
      return
    }
    try {
      const ev = await create(trimmed)
      setNombre('')
      setShowNewEvalForm(false)
      setStep(1)
      setAnalyzeError(null)
      setStatus(
        `Evaluación creada y marcada como activa: “${ev.nombre}”. Ahora sube tus 4 archivos .md. (${
          usingRemote ? 'sincronizando con InsForge si la sesión es válida' : 'solo en este navegador'
        })`,
      )
    } catch (e) {
      setStatus(formatInsforgeError(e))
    }
  }

  async function patchActive(next: Evaluation): Promise<boolean> {
    try {
      await patch(next)
      return true
    } catch (e) {
      setStatus(formatInsforgeError(e))
      return false
    }
  }

  function onSelectProfile(id: (typeof PROFILES)[number]['id']) {
    setProfileId(id)
    if (!active) return
    void patchActive({ ...active, profile: id })
  }

  async function onUploadDoc(docKey: (typeof DOCS)[number]['key'], file: File | null) {
    if (!file) return
    if (!active) {
      setStatus('Primero crea/activa una evaluación.')
      return
    }
    const md = await readText(file)
    const withMeta = mergeDocFileName(active, docKey, file.name)
    const next: Evaluation = {
      ...withMeta,
      docs: {
        ...withMeta.docs,
        [docKey]: md,
      },
    }
    const ok = await patchActive(next)
    if (ok) setStatus(`Guardado: ${docKey} · archivo «${file.name}».`)
  }

  async function setDocMarkdown(docKey: DocSlot, md: string, label: string, sourceFileName: string | null) {
    if (!active) {
      setStatus('Primero crea/activa una evaluación.')
      return
    }
    const withMeta = mergeDocFileName(active, docKey, sourceFileName)
    const next: Evaluation = {
      ...withMeta,
      docs: {
        ...withMeta.docs,
        [docKey]: md,
      },
    }
    const ok = await patchActive(next)
    if (ok) setStatus(`Guardado: ${label}.`)
  }

  async function fillAllDemoDocs() {
    if (!active) {
      setStatus('Primero crea/activa una evaluación.')
      return
    }
    let next: Evaluation = { ...active, docs: { ...active.docs }, metadata: { ...active.metadata } }
    const names: Record<string, string> = { ...(next.metadata?.docFileNames ?? {}) }
    for (const k of demoKeysForEvaluation()) {
      next.docs[k] = DEMO_MD_BY_KEY[k]
      names[k] = `${k}-demo.md`
    }
    next = { ...next, metadata: { ...next.metadata, docFileNames: names } }
    const ok = await patchActive(next)
    if (ok)
      setStatus('Listo: los 4 documentos se rellenaron con textos demo (startup ficticia “DemoCo”).')
  }

  async function syncEvaluationToCloud() {
    if (!active) {
      setStatus('No hay evaluación activa.')
      return
    }
    if (!usingRemote) {
      setStatus('Inicia sesión para guardar la evaluación y los resultados en InsForge (persistente en la nube).')
      return
    }
    setSyncing(true)
    try {
      const ok = await patchActive(active)
      if (ok) setStatus('Evaluación sincronizada con InsForge (documentos, metadatos y resultados).')
    } finally {
      setSyncing(false)
    }
  }

  async function copyClaudeGuide() {
    const ok = await copyTextToClipboard(CLAUDE_DOC_REDESIGN_GUIDE)
    setGuideCopyHint(ok ? 'Instrucciones copiadas al portapapeles.' : 'No se pudo copiar; selecciona el texto manualmente.')
    setTimeout(() => setGuideCopyHint(null), 4000)
  }

  function canContinue() {
    if (!active) return false
    return DOCS.every((d) => Boolean(active.docs[d.key]?.trim()))
  }

  function goToAnalysis() {
    if (!canContinue()) {
      setStatus('Sube los 4 archivos .md antes de continuar.')
      return
    }
    setStep(2)
    setStatus(null)
    setAnalyzeError(null)
  }

  function goToWorkflows() {
    navigate('/workflows')
  }

  async function runLocalEngine() {
    if (!active) {
      setStatus('Primero crea/activa una evaluación.')
      return
    }
    if (!canContinue()) {
      setStatus('Sube los 4 archivos .md antes de ejecutar el motor local.')
      return
    }
    setRunning(true)
    setAnalyzeError(null)
    setStatus('Generando análisis…')
    try {
      const data = await analyzeWithInsforge({
        nombre: active.nombre,
        profile: (active.profile ?? profileId) as any,
        analysisId,
        docs: active.docs,
      })

      const outputs = (data?.outputs ?? null) as Record<string, string | undefined> | null
      let savedSections = 0
      if (outputs && Object.keys(outputs).length > 0) {
        const nextOutputs = { ...active.outputs }
        for (const [k, v] of Object.entries(outputs)) {
          if (!v || typeof v !== 'string') continue
          // Solo aceptamos keys conocidas (por si el backend devuelve extras).
          if (
            k === 'checklist' ||
            k === 'global_score' ||
            k === 'pitch_deck_analyst' ||
            k === 'market_analyst' ||
            k === 'financial_analyst' ||
            k === 'vc_partner' ||
            k === 'growth_expert' ||
            k === 'founder_validator' ||
            k === 'competitive_intelligence' ||
            k === 'market_validator' ||
            k === 'vc_qa_simulator'
          ) {
            ;(nextOutputs as any)[k] = v
            savedSections += 1
          }
        }
        const next: Evaluation = {
          ...active,
          metadata: active.metadata ? { ...active.metadata } : {},
          outputs: {
            ...nextOutputs,
          },
        }
        const savedOk = await patchActive(next)
        if (!savedOk) {
          setAnalyzeError(
            'El análisis terminó pero no se pudieron guardar los resultados. Revisa el mensaje de estado o tu sesión.',
          )
          return
        }
      }
      setAnalyzeError(null)
      setStatus(
        savedSections > 0
          ? `Listo. Motor: ${data.used ?? 'gemini'} · ${savedSections} sección(es) guardada(s). Ve a “Resultados”.`
          : `Listo. Motor: ${data.used ?? 'gemini'}, pero no llegaron secciones reconocibles. Revisa la consola o vuelve a intentar.`,
      )
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e)
      console.error('[preseed:analyze:ui]', { analysisId, message: msg, err: e })
      setStatus(null)
      setAnalyzeError(msg)
    } finally {
      setRunning(false)
    }
  }

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Nueva evaluación</h1>
          <p>
            Sube tus 4 documentos en Markdown (o usa las <b>plantillas demo</b> y la <b>guía para Claude</b>) y luego elige el
            análisis. Los datos se guardan en este navegador o en InsForge si lo tienes activado.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          {active ? (
            <button
              type="button"
              className="btn btnPrimary"
              onClick={() => {
                setShowNewEvalForm(true)
                setNombre('')
                setStep(1)
                setStatus(null)
                setAnalyzeError(null)
              }}
            >
              + Nueva evaluación
            </button>
          ) : null}
          <Link className="btn btnGhost" to="/resultados">
            Ir a resultados
          </Link>
          <Link className="btn btnGhost" to="/workflows">
            Ver biblioteca
          </Link>
        </div>
      </div>

      <section className="panel">
        <div className="panelHeader">
          <strong>Paso {step}/2 · Base</strong>
          <span className="hint">Evaluación + documentos</span>
        </div>
        <div className="panelBody">
          {!active ? (
            <>
              <label>
                <span className="sr-only">Nombre de evaluación</span>
                <input
                  className="input"
                  placeholder="Nombre (ej. “Helio — Preseed — v3”)"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                />
              </label>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
                <button className="btn btnPrimary" onClick={onCreate}>
                  Crear y activar
                </button>
                <span className="hint">Se guarda en este navegador.</span>
              </div>
              {status ? <div className="hint">{status}</div> : null}
            </>
          ) : (
            <>
              <div className="activeEvalHeader">
                <div className="pillRow activeEvalPills">
                  <span className="pill">
                    <b>Activa</b> {active.nombre}
                  </span>
                  <span className="pill">
                    <b>Creada</b> {new Date(active.createdAt).toLocaleString()}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btnPrimary"
                  onClick={() => {
                    setShowNewEvalForm((prev) => {
                      if (!prev) {
                        setNombre('')
                        setStatus(null)
                        setStep(1)
                      }
                      return !prev
                    })
                    setAnalyzeError(null)
                  }}
                >
                  {showNewEvalForm ? 'Cerrar formulario' : '+ Otra evaluación'}
                </button>
              </div>

              {showNewEvalForm ? (
                <div className="newEvalInline">
                  <p className="hint" style={{ margin: '0 0 10px' }}>
                    La evaluación actual permanece guardada. Al crear una nueva, pasará a ser la <b>activa</b>.
                  </p>
                  <label>
                    <span className="sr-only">Nombre de la nueva evaluación</span>
                    <input
                      className="input"
                      placeholder="Nombre (ej. “Otra ronda — Junio 2026”)"
                      value={nombre}
                      onChange={(e) => setNombre(e.target.value)}
                    />
                  </label>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
                    <button type="button" className="btn btnPrimary" onClick={() => void onCreate()}>
                      Crear y activar
                    </button>
                    <button
                      type="button"
                      className="btn btnGhost"
                      onClick={() => {
                        setShowNewEvalForm(false)
                        setNombre('')
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </div>
              ) : null}

              <div className="divider" />

              <div style={{ display: 'grid', gap: 10 }}>
                <div className="hint">Perfil de feedback</div>
                <div className="pillRow">
                  {PROFILES.map((p) => (
                    <button
                      key={p.id}
                      className="btn btnGhost"
                      onClick={() => onSelectProfile(p.id)}
                      style={{
                        borderColor:
                          (active.profile ?? profileId) === p.id
                            ? 'rgba(183, 255, 90, 0.35)'
                            : undefined,
                      }}
                    >
                      {p.title}
                    </button>
                  ))}
                </div>
                <div className="hint">
                  {PROFILES.find((p) => p.id === (active.profile ?? profileId))?.desc}
                </div>
              </div>

              <div className="divider" />

              <div className="persistPanel">
                <div className="persistPanelTitle">Persistencia</div>
                <p className="hint persistPanelText">
                  {usingRemote ? (
                    <>
                      Con tu sesión activa, cada guardado envía la evaluación a la tabla{' '}
                      <code className="inlineCode">evaluations</code> en InsForge (incluye{' '}
                      <code className="inlineCode">outputs</code> tras analizar y{' '}
                      <code className="inlineCode">metadata</code> con el nombre de cada .md).
                    </>
                  ) : (
                    <>
                      Los datos viven solo en este navegador. <b>Inicia sesión</b> para guardarlos de forma persistente en
                      InsForge.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  className="btn btnGhost"
                  disabled={!active || syncing}
                  onClick={() => void syncEvaluationToCloud()}
                >
                  {syncing ? 'Sincronizando…' : 'Guardar ahora en la nube (InsForge)'}
                </button>
              </div>

              <div className="divider" />

              <div className="docHelperPanel">
                <div className="docHelperPanelTitle">Plantillas demo y Claude</div>
                <p className="hint docHelperPanelIntro">
                  Puedes <b>rellenar la evaluación con textos de ejemplo</b> para probar el flujo, o <b>abrir Claude</b> (u otra
                  IA), pegar las instrucciones y tu material en bruto para que te devuelva los cuatro Markdown listos.
                </p>
                <div className="docHelperActions">
                  <button type="button" className="btn btnPrimary" onClick={() => void fillAllDemoDocs()}>
                    Rellenar los 4 con demo
                  </button>
                  <button type="button" className="btn btnGhost" onClick={() => void copyClaudeGuide()}>
                    Copiar guía para Claude
                  </button>
                </div>
                {guideCopyHint ? <div className="hint docHelperCopyHint">{guideCopyHint}</div> : null}
                <details className="docHelperDetails">
                  <summary>Vista previa del texto que se copia (instrucciones para la IA)</summary>
                  <pre className="docHelperPre">{CLAUDE_DOC_REDESIGN_GUIDE}</pre>
                </details>
              </div>

              <div style={{ display: 'grid', gap: 12 }}>
                {DOCS.map((d) => {
                  const present = Boolean(active.docs[d.key]?.trim())
                  const loadedFile = active.metadata?.docFileNames?.[d.key]
                  const demo = DEMO_MD_BY_KEY[d.key]
                  const scaffold = EMPTY_SCAFFOLD_BY_KEY[d.key]
                  return (
                    <div
                      key={d.key}
                      style={{
                        display: 'grid',
                        gap: 8,
                        padding: 12,
                        borderRadius: 14,
                        border: '1px solid rgba(255,255,255,0.10)',
                        background: 'rgba(7,7,10,0.22)',
                      }}
                    >
                      <div className="pillRow" style={{ justifyContent: 'space-between' }}>
                        <span className="pill">
                          <b>{d.label}</b>
                        </span>
                        <span
                          className="pill"
                          style={{
                            borderColor: present
                              ? 'rgba(64, 249, 155, 0.30)'
                              : 'rgba(255,255,255,0.14)',
                          }}
                        >
                          <b>{present ? 'OK' : 'pendiente'}</b>
                        </span>
                      </div>
                      <div className="hint">{d.hint}</div>
                      {present ? (
                        <div className="docLoadedName">
                          <span className="hint">Archivo cargado:</span>{' '}
                          <code className="inlineCode">{loadedFile ?? '— (demo / plantilla / sin nombre)'}</code>
                        </div>
                      ) : null}
                      <div className="docCardActions">
                        <label className="btn btnGhost" style={{ cursor: 'pointer', width: 'fit-content' }}>
                          Subir .md
                          <input
                            type="file"
                            accept=".md,text/markdown,text/plain"
                            className="sr-only"
                            onChange={(e) => onUploadDoc(d.key, e.target.files?.[0] ?? null)}
                          />
                        </label>
                        <button
                          type="button"
                          className="btn btnGhost"
                          onClick={() => void setDocMarkdown(d.key, demo, `${d.key} (demo)`, `${d.key}-demo.md`)}
                        >
                          Usar demo
                        </button>
                        <button
                          type="button"
                          className="btn btnGhost"
                          onClick={() => downloadTextFile(`${d.key}-demo.md`, demo)}
                        >
                          Descargar demo
                        </button>
                        <button
                          type="button"
                          className="btn btnGhost"
                          onClick={() => downloadTextFile(`${d.key}-plantilla.md`, scaffold)}
                        >
                          Descargar plantilla vacía
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 10 }}>
                <button className="btn btnPrimary" onClick={goToAnalysis} disabled={!canContinue()}>
                  Continuar → Elegir análisis
                </button>
                <span className="hint">Requiere los 4 archivos (pitch, financials, memo, team).</span>
              </div>

              {status ? <div className="hint">{status}</div> : null}
            </>
          )}
        </div>
      </section>

      {step === 2 ? (
        <section className="panel">
          <div className="panelHeader">
            <strong>Paso 2/2 · Tipo de análisis</strong>
            <span className="hint">Elegir workflow</span>
          </div>
          <div className="panelBody">
            <div className="hint" style={{ marginBottom: 8 }}>
              Perfil actual: <b>{PROFILES.find((p) => p.id === (active?.profile ?? profileId))?.title}</b>
            </div>
            <div className="analysisModeGroup">
              <div className="analysisModeGroupTitle">Use-cases</div>
              <div className="pillRow analysisModePills">
                {ANALYSIS_MODES.filter((m) => m.category === 'use-case').map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="btn btnGhost analysisModeBtn"
                    title={m.ref}
                    onClick={() => {
                      setAnalysisId(m.id)
                      setAnalyzeError(null)
                    }}
                    style={{
                      borderColor: m.id === analysisId ? 'rgba(183, 255, 90, 0.35)' : undefined,
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="analysisModeGroup">
              <div className="analysisModeGroupTitle">Agents</div>
              <div className="pillRow analysisModePills">
                {ANALYSIS_MODES.filter((m) => m.category === 'agent').map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="btn btnGhost analysisModeBtn"
                    title={m.ref}
                    onClick={() => {
                      setAnalysisId(m.id)
                      setAnalyzeError(null)
                    }}
                    style={{
                      borderColor: m.id === analysisId ? 'rgba(114, 208, 255, 0.35)' : undefined,
                    }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="divider" />
            <div className="analysisModeInfo">
              <div className="analysisModeInfoLabel">Qué incluye este modo</div>
              <p className="analysisModeInfoBody">{findAnalysisMode(analysisId)?.desc ?? '—'}</p>
              <p className="analysisModeInfoRef">
                Referencia en biblioteca: <code>{findAnalysisMode(analysisId)?.ref ?? '—'}</code>
              </p>
            </div>
            <div className="persistPanel persistPanel--inline">
              <div className="persistPanelTitle">Resultados persistentes</div>
              <p className="hint persistPanelText">
                Tras generar, los outputs se guardan en la evaluación. Con sesión InsForge, usa el botón para forzar
                sincronización en la base de datos.
              </p>
              <button
                type="button"
                className="btn btnGhost"
                disabled={!active || syncing}
                onClick={() => void syncEvaluationToCloud()}
              >
                {syncing ? 'Sincronizando…' : 'Guardar evaluación + resultados en InsForge'}
              </button>
            </div>
            <div className="divider" />
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
              <button className="btn btnPrimary" onClick={runLocalEngine} disabled={running}>
                {running ? 'Generando…' : 'Generar (Gemini)'}
              </button>
              <button className="btn btnPrimary" onClick={goToWorkflows}>
                Abrir biblioteca de prompts
              </button>
              <Link className="btn btnGhost" to="/resultados">
                Ir a resultados (importar outputs)
              </Link>
            </div>
            <div className="hint" style={{ marginTop: 8 }}>
              El análisis se ejecuta en la función InsForge <code className="inlineCode">analyze</code> (Gemini). Revisa
              variables <code className="inlineCode">VITE_INSFORGE_*</code> y el secreto{' '}
              <code className="inlineCode">GEMINI_API_KEY</code> en el backend.
            </div>
            {analyzeError ? (
              <div className="analyzeErrorBanner" role="alert">
                <strong>Error al analizar</strong>
                <p>{analyzeError}</p>
                <p className="analyzeErrorHint">
                  Abre las herramientas de desarrollo (F12) → pestaña Consola: busca líneas{' '}
                  <code>[preseed:analyze]</code>. En InsForge, revisa logs de la función <code>analyze</code> y el
                  encabezado <code>x-analyze-request-id</code> de la respuesta.
                </p>
              </div>
            ) : null}
            {status ? <div className="hint">{status}</div> : null}
          </div>
        </section>
      ) : null}

      <section className="panel">
        <div className="panelHeader">
          <strong>Histórico ({usingRemote ? 'InsForge' : 'local'})</strong>
          <span className="hint">{existing.length} evaluación(es)</span>
        </div>
        <div className="panelBody">
          {existing.length === 0 ? (
            <div className="hint">Nada todavía. Crea una arriba.</div>
          ) : (
            <div className="pillRow">
              {existing.slice(0, 16).map((e) => (
                <button
                  key={e.id}
                  className="btn btnGhost"
                  onClick={() => {
                    setActive(e.id)
                    setStatus(null)
                    setAnalyzeError(null)
                    setStep(1)
                    setShowNewEvalForm(false)
                    setNombre('')
                  }}
                  style={{
                    borderColor: e.id === activeId ? 'rgba(183, 255, 90, 0.35)' : undefined,
                  }}
                >
                  {e.nombre}
                </button>
              ))}
            </div>
          )}
          <div className="hint" style={{ marginTop: 10 }}>
            Al cambiar de activa, el flujo vuelve al paso 1 para que puedas subir/ajustar documentos.
          </div>
        </div>
      </section>
    </>
  )
}

