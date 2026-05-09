export type AnalysisMode = {
  id: string
  category: 'use-case' | 'agent'
  /** Texto exacto mostrado en botón (preseed-lab). */
  label: string
  /** Ruta en biblioteca sincronizada. */
  ref: string
  desc: string
}

/** Orden: 5 use-cases + 12 agentes (ids coinciden con `analysisId` en la edge function). */
export const ANALYSIS_MODES: readonly AnalysisMode[] = [
  {
    id: 'full',
    category: 'use-case',
    label: 'Use-case · 01 full analysis',
    ref: 'use-cases/01-full-analysis.md',
    desc: 'Todos los agentes especializados y síntesis global (visión 360).',
  },
  {
    id: 'quick',
    category: 'use-case',
    label: 'Use-case · 02 quick readiness check',
    ref: 'use-cases/02-quick-readiness-check.md',
    desc: 'Checklist de readiness pre-seed + score global.',
  },
  {
    id: 'pitch',
    category: 'use-case',
    label: 'Use-case · 03 pitch deck review',
    ref: 'use-cases/03-pitch-deck-review.md',
    desc: 'Pitch deck + lente VC + simulación Q&A.',
  },
  {
    id: 'market',
    category: 'use-case',
    label: 'Use-case · 04 market deep dive',
    ref: 'use-cases/04-market-deep-dive.md',
    desc: 'Analista de mercado + checklist + global.',
  },
  {
    id: 'meeting',
    category: 'use-case',
    label: 'Use-case · 05 investor meeting prep',
    ref: 'use-cases/05-investor-meeting-prep.md',
    desc: 'Simulador Q&A + checklist + global.',
  },
  {
    id: 'agent_checklist',
    category: 'agent',
    label: 'Agent · checklist evaluator',
    ref: 'VC-agent/agents/checklist-evaluator.md',
    desc: 'Solo checklist de readiness + síntesis global.',
  },
  {
    id: 'agent_competitive_intelligence',
    category: 'agent',
    label: 'Agent · competitive intelligence',
    ref: 'VC-agent/agents/competitive-intelligence.md',
    desc: 'Panorama competitivo + global.',
  },
  {
    id: 'agent_financial_analyst',
    category: 'agent',
    label: 'Agent · financial analyst',
    ref: 'VC-agent/agents/financial-analyst.md',
    desc: 'Unit economics, burn, runway + global.',
  },
  {
    id: 'agent_founder_validator',
    category: 'agent',
    label: 'Agent · founder validator',
    ref: 'VC-agent/agents/founder-validator.md',
    desc: 'Equipo y credibilidad + global.',
  },
  {
    id: 'agent_global_scorer',
    category: 'agent',
    label: 'Agent · global scorer',
    ref: 'VC-agent/agents/global-scorer.md',
    desc: 'Solo veredicto global a partir de los documentos (un bloque).',
  },
  {
    id: 'agent_growth_expert',
    category: 'agent',
    label: 'Agent · growth expert',
    ref: 'VC-agent/agents/growth-expert.md',
    desc: 'GTM y crecimiento + global.',
  },
  {
    id: 'agent_market_analyst',
    category: 'agent',
    label: 'Agent · market analyst',
    ref: 'VC-agent/agents/market-analyst.md',
    desc: 'Mercado y competencia + global.',
  },
  {
    id: 'agent_market_validator',
    category: 'agent',
    label: 'Agent · market validator',
    ref: 'VC-agent/agents/market-validator.md',
    desc: 'Validación de claims de mercado + global.',
  },
  {
    id: 'agent_pitch_deck_analyst',
    category: 'agent',
    label: 'Agent · pitch deck analyst',
    ref: 'VC-agent/agents/pitch-deck-analyst.md',
    desc: 'Narrativa y estructura del deck + global.',
  },
  {
    id: 'agent_vc_partner',
    category: 'agent',
    label: 'Agent · vc partner',
    ref: 'VC-agent/agents/vc-partner.md',
    desc: 'Decisión tipo VC + global.',
  },
  {
    id: 'agent_vc_qa_simulator',
    category: 'agent',
    label: 'Agent · vc qa simulator',
    ref: 'VC-agent/agents/vc-qa-simulator.md',
    desc: 'Preguntas estilo VC + global.',
  },
] as const

export const DEFAULT_ANALYSIS_ID = 'quick'

export function findAnalysisMode(id: string): AnalysisMode | undefined {
  return ANALYSIS_MODES.find((m) => m.id === id)
}
