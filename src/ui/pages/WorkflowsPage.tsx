import { useMemo, useState } from 'react'
import { PRESEEDLAB_AGENTS, PRESEEDLAB_USE_CASES } from '../../preseedlab/index'

const mdGlobs = import.meta.glob('../../preseedlab/**/*.{md,txt}', {
  query: '?raw',
  import: 'default',
  eager: true,
})

function titleFromPath(p: string) {
  const base = p.split('/').pop() ?? p
  return base.replace(/\.(md|txt)$/i, '').replaceAll('-', ' ')
}

export function WorkflowsPage() {
  const [selected, setSelected] = useState<string>(
    PRESEEDLAB_USE_CASES[0] ?? PRESEEDLAB_AGENTS[0] ?? '',
  )

  const items = useMemo(() => {
    const agents = PRESEEDLAB_AGENTS.map((p) => ({ kind: 'agent' as const, path: p }))
    const useCases = PRESEEDLAB_USE_CASES.map((p) => ({ kind: 'use-case' as const, path: p }))
    return [...useCases, ...agents]
  }, [])

  const content = useMemo(() => {
    if (!selected) return ''
    const key = `../../preseedlab/${selected}`
    const md = (mdGlobs as Record<string, string>)[key]
    return md ?? ''
  }, [selected])

  return (
    <>
      <div className="topbar">
        <div>
          <h1>Workflows (basado en preseed-lab)</h1>
          <p>
            He copiado dentro de la app los <b>agents</b> y <b>use-cases</b> de tu copia local del repo. Aquí puedes abrirlos,
            copiarlos y pegarlos en Claude Code.
          </p>
        </div>
      </div>

      <section className="panel">
        <div className="panelHeader">
          <strong>Biblioteca</strong>
          <span className="hint">{items.length} archivo(s)</span>
        </div>
        <div className="panelBody">
          <div className="pillRow">
            {items.map((it) => (
              <button
                key={it.path}
                className="btn btnGhost"
                onClick={() => setSelected(it.path)}
                style={{
                  borderColor:
                    it.path === selected ? 'rgba(183, 255, 90, 0.35)' : undefined,
                }}
              >
                {it.kind === 'use-case' ? 'Use-case' : 'Agent'} · {titleFromPath(it.path)}
              </button>
            ))}
          </div>

          <textarea
            className="input"
            style={{ minHeight: 360, resize: 'vertical', fontFamily: 'var(--mono)' }}
            readOnly
            value={content}
          />

          <div className="hint">
            Fuente: repo de referencia [`preseed-lab`](https://github.com/david-diazd/preseed-lab). Para re-sincronizar desde tu copia
            local: <code style={{ fontFamily: 'var(--mono)' }}>npm run sync:preseedlab</code>
          </div>
        </div>
      </section>
    </>
  )
}

