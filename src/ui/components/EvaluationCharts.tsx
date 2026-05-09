import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Evaluation } from '../lib/storage'
import { scoresFromEvaluation } from '../lib/scoring'

const GRID = 'rgba(255, 255, 255, 0.08)'
const AXIS = 'rgba(255, 255, 255, 0.45)'

function colorForScore(s: number) {
  if (s >= 8) return '#40f99b'
  if (s >= 6.5) return '#b7ff5a'
  if (s >= 5) return '#72d0ff'
  if (s >= 4) return 'rgba(255, 193, 99, 0.9)'
  return 'rgba(255, 77, 109, 0.85)'
}

type Props = {
  evaluation: Evaluation | null | undefined
}

export function EvaluationCharts({ evaluation }: Props) {
  const scoreData = useMemo(() => scoresFromEvaluation(evaluation), [evaluation])
  const blockerData = useMemo(() => scoreData.filter((d) => d.blockers > 0), [scoreData])

  if (!evaluation) {
    return <div className="hint">Selecciona una evaluación para ver las gráficas.</div>
  }

  if (scoreData.length === 0) {
    return (
      <div className="hint">
        No hay líneas tipo <code>Score: X /10</code> en los outputs guardados. Ejecuta un análisis en «Nueva evaluación» o
        importa los <code>.md</code> de los agentes.
      </div>
    )
  }

  const hScores = Math.min(420, Math.max(200, 48 + scoreData.length * 40))
  const hBlock = blockerData.length
    ? Math.min(360, Math.max(160, 48 + blockerData.length * 44))
    : 0

  return (
    <div className="evaluationCharts">
      <div className="evaluationChartsBlock">
        <div className="evaluationChartsTitle">Scores por bloque (0–10)</div>
        <p className="evaluationChartsSub">
          Cada barra sale del texto del agente (primera puntuación <code>/10</code> detectada).
        </p>
        <div className="evaluationChartsPlot" style={{ height: hScores }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={scoreData}
              margin={{ left: 4, right: 20, top: 8, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
              <XAxis
                type="number"
                domain={[0, 10]}
                stroke={AXIS}
                tick={{ fill: AXIS, fontSize: 11 }}
                tickCount={6}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={108}
                stroke={AXIS}
                tick={{ fill: 'rgba(255, 255, 255, 0.78)', fontSize: 12 }}
              />
              <Tooltip
                cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                contentStyle={{
                  background: '#13152a',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  borderRadius: 10,
                  color: 'rgba(255, 255, 255, 0.92)',
                  fontSize: 13,
                }}
                formatter={(v: number | string) => [`${Number(v).toFixed(1)} /10`, 'Score']}
              />
              <Bar dataKey="score" radius={[0, 6, 6, 0]} maxBarSize={28}>
                {scoreData.map((entry) => (
                  <Cell key={entry.key} fill={colorForScore(entry.score)} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {blockerData.length > 0 ? (
        <div className="evaluationChartsBlock">
          <div className="evaluationChartsTitle">Bloqueadores detectados (por sección)</div>
          <p className="evaluationChartsSub">
            Recuento heurístico de líneas con «deal-breaker» o «bloqueador» en cada output.
          </p>
          <div className="evaluationChartsPlot" style={{ height: hBlock }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={blockerData}
                margin={{ left: 4, right: 20, top: 8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} horizontal={false} />
                <XAxis
                  type="number"
                  domain={[0, 'dataMax + 1']}
                  allowDecimals={false}
                  stroke={AXIS}
                  tick={{ fill: AXIS, fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="label"
                  width={108}
                  stroke={AXIS}
                  tick={{ fill: 'rgba(255, 255, 255, 0.78)', fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={{
                    background: '#13152a',
                    border: '1px solid rgba(255, 255, 255, 0.12)',
                    borderRadius: 10,
                    color: 'rgba(255, 255, 255, 0.92)',
                    fontSize: 13,
                  }}
                  formatter={(v: number | string) => [String(v), 'Ítems']}
                />
                <Bar dataKey="blockers" fill="rgba(255, 77, 109, 0.72)" radius={[0, 6, 6, 0]} maxBarSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}
    </div>
  )
}
