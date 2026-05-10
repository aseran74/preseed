import { z } from 'zod'

const DocKeySchema = z.enum([
  'pitch_deck',
  'financials',
  'memo',
  'team',
  'competitors',
])

export type DocKey = z.infer<typeof DocKeySchema>

const DocsSchema = z
  .object({
    pitch_deck: z.string().optional(),
    financials: z.string().optional(),
    memo: z.string().optional(),
    team: z.string().optional(),
    competitors: z.string().optional(),
  })
  .partial()

const OutputKeySchema = z.enum([
  'checklist',
  'global_score',
  'pitch_deck_analyst',
  'market_analyst',
  'financial_analyst',
  'vc_partner',
  'growth_expert',
  'founder_validator',
  'competitive_intelligence',
  'market_validator',
  'vc_qa_simulator',
])

export type OutputKey = z.infer<typeof OutputKeySchema>

const ProfileSchema = z.enum(['friendly', 'brutal', 'operator'])
export type Profile = z.infer<typeof ProfileSchema>

/** Nombres de archivo origen por clave de documento; sincronizable con InsForge (columna metadata). */
const EvaluationMetadataSchema = z
  .object({
    docFileNames: z.record(z.string(), z.string()).optional(),
  })
  .partial()
  .default({})

const OutputsSchema = z
  .object({
    checklist: z.string().optional(),
    global_score: z.string().optional(),
    pitch_deck_analyst: z.string().optional(),
    market_analyst: z.string().optional(),
    financial_analyst: z.string().optional(),
    vc_partner: z.string().optional(),
    growth_expert: z.string().optional(),
    founder_validator: z.string().optional(),
    competitive_intelligence: z.string().optional(),
    market_validator: z.string().optional(),
    vc_qa_simulator: z.string().optional(),
  })
  .partial()

export const EvaluationSchema = z.object({
  id: z.string(),
  nombre: z.string().min(1),
  createdAt: z.number(),
  profile: ProfileSchema.catch('friendly'),
  docs: DocsSchema,
  outputs: OutputsSchema,
  metadata: EvaluationMetadataSchema,
})

export type Evaluation = z.infer<typeof EvaluationSchema>

const EvaluationsSchema = z.array(EvaluationSchema)

const LS_KEY = 'preseed-ui:evaluations:v1'
const LS_ACTIVE = 'preseed-ui:activeEvaluationId:v1'

function safeParse<T>(schema: z.ZodType<T>, raw: unknown): T | null {
  const out = schema.safeParse(raw)
  return out.success ? out.data : null
}

export function loadEvaluations(): Evaluation[] {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (!raw) return []
    const parsed = safeParse(EvaluationsSchema, JSON.parse(raw))
    return parsed ?? []
  } catch {
    return []
  }
}

export function saveEvaluations(evals: Evaluation[]) {
  localStorage.setItem(LS_KEY, JSON.stringify(evals))
}

export function createEvaluation(nombre: string): Evaluation {
  return {
    id: crypto.randomUUID(),
    nombre,
    createdAt: Date.now(),
    profile: 'friendly',
    docs: {},
    outputs: {},
    metadata: {},
  }
}

export function getActiveEvaluationId(): string | null {
  return localStorage.getItem(LS_ACTIVE)
}

export function setActiveEvaluationId(id: string) {
  localStorage.setItem(LS_ACTIVE, id)
}

export function findEvaluation(evals: Evaluation[], id: string | null) {
  if (!id) return null
  return evals.find((e) => e.id === id) ?? null
}

