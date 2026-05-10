import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { Evaluation } from '../lib/storage'
import { chartStatsFromRows, scoresFromEvaluation } from '../lib/scoring'

const GRID = 'rgba(255, 255, 255, 0.06)'
const AXIS = 'rgba(255, 255, 255, 0.42)'
const TICK = 'rgba(255, 255, 255, 0.72)'

function colorForScore(s: number) {
  if (s >= 8) return '#40f99b'
  if (s >= 6.5) return '#b7ff5a'
  if (s >= 5) return '#72d0ff'
  if (s >= 4) return '#ffc363'
  return '#ff4d6d'
}

type RadarPoint = { subject: string; score: number; fullMark: number }

type Props = {
  evaluation: Evaluation | null | undefined
}

function ScoreBarTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ payload: { label: string; score: number; blockers: number; key: string } }>
}) {
  if (!active || !payload?.[0]) return null
  const d = payload[0].payload
  return (
    <div className="chartTooltip">
      <div className="chartTooltipTitle">{d.label}</div>
      <div className="chartTooltipRow">
        <span>Score</span>
        <strong>{d.score.toFixed(1)} /10</strong>
      </div>
      {d.blockers > 0 ? (
        <div className="chartTooltipRow chartTooltipRow--warn">
          <span>Bloqueadores</span>
          <strong>{d.blockers}</strong>
        </div>
      ) : (
        <div className="chartTooltipMuted">Sin bloqueadores detectados en el texto</div>
      )}
    </div>
  )
}

function RadarTooltip({
  active,
  payload,
}: {
  active?: boolean
  payload?: Array<{ value: number; payload: RadarPoint }>
}) {
  if (!active || !payload?.[0]) return null
  const v = payload[0].value
  const sub = (payload[0].payload as RadarPoint).subject
  return (
    <div className="chartTooltip">
      <div className="chartTooltipTitle">{sub}</div>
      <div className="chartTooltipRow">
        <span>Score</span>
        <strong>{Number(v).toFixed(1)} /10</strong>
      </div>
    </div>
  )
}

export function EvaluationCharts({ evaluation }: Props) {
  const scoreData = useMemo(() => scoresFromEvaluation(evaluation), [evaluation])
  const stats = useMemo(() => chartStatsFromRows(scoreData), [scoreData])
  const radarData = useMemo<RadarPoint[]>(
    () => scoreData.map((d) => ({ subject: d.label, score: d.score, fullMark: 10 })),
    [scoreData],
  )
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

  const hScores = Math.min(480, Math.max(220, 56 + scoreData.length * 42))
  const hRadar = Math.min(440, Math.max(300, 240 + Math.min(scoreData.length, 8) * 8))
  const hBlock = blockerData.length
    ? Math.min(380, Math.max(168, 52 + blockerData.length * 46))
    : 0

  const tooltipStyle = {
    background: 'rgba(16, 17, 32, 0.96)',
    border: '1px solid rgba(255, 255, 255, 0.14)',
    borderRadius: 12,
    boxShadow: '0 16px 40px rgba(0,0,0,0.45)',
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 13,
  }

  return (
    <div className="evaluationCharts">
      {stats ? (
        <div className="chartSummaryGrid">
          <div className="chartSummaryCard chartSummaryCard--accent">
            <span className="chartSummaryLabel">Media global</span>
            <span className="chartSummaryValue">{stats.avg.toFixed(1)}</span>
            <span className="chartSummaryUnit">/ 10</span>
            <span className="chartSummaryHint">{stats.count} dimensiones con score</span>
          </div>
          <div className="chartSummaryCard">
            <span className="chartSummaryLabel">Mejor dimensión</span>
            <span className="chartSummaryValue" style={{ color: colorForScore(stats.best.score) }}>
              {stats.best.score.toFixed(1)}
            </span>
            <span className="chartSummaryMeta">{stats.best.label}</span>
          </div>
          <div className="chartSummaryCard">
            <span className="chartSummaryLabel">A reforzar</span>
            <span className="chartSummaryValue" style={{ color: colorForScore(stats.worst.score) }}>
              {stats.worst.score.toFixed(1)}
            </span>
            <span className="chartSummaryMeta">{stats.worst.label}</span>
          </div>
          <div className="chartSummaryCard">
            <span className="chartSummaryLabel">Bloqueadores (texto)</span>
            <span className="chartSummaryValue">{stats.totalBlockers}</span>
            <span className="chartSummaryHint">menciones en outputs</span>
          </div>
        </div>
      ) : null}

      <div className="chartDualLayout">
        <div className="evaluationChartsBlock chartBlock--radar">
          <div className="evaluationChartsTitle">Perfil multidimensional</div>
          <p className="evaluationChartsSub">
            Vista radar: útil para ver equilibrio entre agentes. El área muestra cómo de alineados están los scores.
          </p>
          <div className="evaluationChartsPlot" style={{ height: hRadar }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="52%" outerRadius="72%" data={radarData}>
                <defs>
                  <linearGradient id="radarFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#b7ff5a" stopOpacity={0.45} />
                    <stop offset="100%" stopColor="#72d0ff" stopOpacity={0.12} />
                  </linearGradient>
                </defs>
                <PolarGrid stroke={GRID} strokeDasharray="4 4" />
                <PolarAngleAxis
                  dataKey="subject"
                  tick={{ fill: TICK, fontSize: 11 }}
                  tickLine={false}
                />
                <PolarRadiusAxis
                  angle={90}
                  domain={[0, 10]}
                  tickCount={5}
                  tick={{ fill: AXIS, fontSize: 10 }}
                  axisLine={false}
                />
                <Radar
                  name="Score"
                  dataKey="score"
                  stroke="#b7ff5a"
                  strokeWidth={2}
                  fill="url(#radarFill)"
                  fillOpacity={1}
                  dot={{ r: 3, fill: '#fff', strokeWidth: 0 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive
                  animationDuration={900}
                />
                <Tooltip content={<RadarTooltip />} />
                <Legend
                  wrapperStyle={{ paddingTop: 8, fontSize: 12, color: TICK }}
                  formatter={() => 'Score /10'}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="evaluationChartsBlock chartBlock--bars">
          <div className="evaluationChartsTitle">Ranking por score</div>
          <p className="evaluationChartsSub">
            Barras horizontales con umbral 5 (riesgo) y 7,5 (sólido). El valor al final de cada barra es el score detectado
            en el markdown.
          </p>
          <div className="evaluationChartsPlot" style={{ height: hScores }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={scoreData}
                margin={{ left: 8, right: 36, top: 12, bottom: 8 }}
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
                  width={118}
                  stroke={AXIS}
                  tick={{ fill: TICK, fontSize: 12 }}
                  axisLine={{ stroke: GRID }}
                />
                <ReferenceLine
                  x={5}
                  stroke="rgba(255, 193, 99, 0.55)"
                  strokeDasharray="4 4"
                  label={{
                    value: '5',
                    fill: 'rgba(255, 193, 99, 0.85)',
                    fontSize: 10,
                    position: 'top',
                  }}
                />
                <ReferenceLine
                  x={7.5}
                  stroke="rgba(183, 255, 90, 0.45)"
                  strokeDasharray="4 4"
                  label={{
                    value: '7.5',
                    fill: 'rgba(183, 255, 90, 0.75)',
                    fontSize: 10,
                    position: 'top',
                  }}
                />
                <Tooltip content={<ScoreBarTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />
                <Bar
                  dataKey="score"
                  radius={[0, 8, 8, 0]}
                  maxBarSize={32}
                  isAnimationActive
                  animationDuration={900}
                >
                  {scoreData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={colorForScore(entry.score)}
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth={1}
                    />
                  ))}
                  <LabelList
                    dataKey="score"
                    position="right"
                    formatter={(v: number) => `${Number(v).toFixed(1)}`}
                    style={{ fill: 'rgba(255,255,255,0.88)', fontSize: 12, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {blockerData.length > 0 ? (
        <div className="evaluationChartsBlock">
          <div className="evaluationChartsTitle">Riesgo: bloqueadores por sección</div>
          <p className="evaluationChartsSub">
            Recuento de líneas con «deal-breaker» o «bloqueador» en cada output (heurístico).
          </p>
          <div className="evaluationChartsPlot" style={{ height: hBlock }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={blockerData}
                margin={{ left: 8, right: 28, top: 8, bottom: 8 }}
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
                  width={118}
                  stroke={AXIS}
                  tick={{ fill: TICK, fontSize: 12 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  contentStyle={tooltipStyle}
                  formatter={(v: number | string) => [String(v), 'Menciones']}
                />
                <Bar
                  dataKey="blockers"
                  radius={[0, 8, 8, 0]}
                  maxBarSize={30}
                  isAnimationActive
                  animationDuration={800}
                >
                  {blockerData.map((entry) => (
                    <Cell
                      key={entry.key}
                      fill={
                        entry.blockers >= 3
                          ? 'rgba(255, 77, 109, 0.88)'
                          : 'rgba(255, 77, 109, 0.55)'
                      }
                      stroke="rgba(255,255,255,0.12)"
                      strokeWidth={1}
                    />
                  ))}
                  <LabelList
                    dataKey="blockers"
                    position="right"
                    style={{ fill: 'rgba(255,255,255,0.9)', fontSize: 12, fontWeight: 700 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      ) : null}
    </div>
  )
}
