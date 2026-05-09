import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../../auth/AuthContext'
import {
  createEvaluation as createLocalEvaluation,
  findEvaluation,
  getActiveEvaluationId,
  loadEvaluations,
  saveEvaluations,
  setActiveEvaluationId,
  type Evaluation,
} from './storage'
import { listEvaluations, upsertEvaluation } from './evaluationsRepo'

export function useEvaluationsStore() {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [evals, setEvals] = useState<Evaluation[]>(() => loadEvaluations().sort((a, b) => b.createdAt - a.createdAt))
  const [activeId, setActiveId] = useState<string | null>(() => getActiveEvaluationId())
  const active = useMemo(() => findEvaluation(evals, activeId), [evals, activeId])

  // Cuando hay usuario, usamos InsForge; si no, localStorage.
  useEffect(() => {
    let alive = true
    ;(async () => {
      if (!userId) {
        const local = loadEvaluations().sort((a, b) => b.createdAt - a.createdAt)
        if (!alive) return
        setEvals(local)
        setActiveId(getActiveEvaluationId())
        return
      }

      try {
        const remote = await listEvaluations(userId)
        if (!alive) return
        setEvals(remote)
        // si activeId actual no existe en remoto, dejamos el primero
        const current = getActiveEvaluationId()
        const exists = remote.some((e) => e.id === current)
        const nextActive = exists ? current : remote[0]?.id ?? null
        setActiveId(nextActive)
        if (nextActive) setActiveEvaluationId(nextActive)
      } catch {
        // fallback silencioso a local si algo falla
        const local = loadEvaluations().sort((a, b) => b.createdAt - a.createdAt)
        if (!alive) return
        setEvals(local)
      }
    })()
    return () => {
      alive = false
    }
  }, [userId])

  const setActive = useCallback((id: string) => {
    setActiveId(id)
    setActiveEvaluationId(id)
  }, [])

  const create = useCallback(
    async (nombre: string) => {
      const ev = createLocalEvaluation(nombre)
      if (!userId) {
        const next = [ev, ...loadEvaluations()]
        saveEvaluations(next)
        setEvals(next.sort((a, b) => b.createdAt - a.createdAt))
        setActive(ev.id)
        return ev
      }

      const saved = await upsertEvaluation(userId, ev)
      const next = [saved, ...evals.filter((e) => e.id !== saved.id)]
      setEvals(next.sort((a, b) => b.createdAt - a.createdAt))
      setActive(saved.id)
      return saved
    },
    [evals, setActive, userId],
  )

  const patch = useCallback(
    async (next: Evaluation) => {
      if (!userId) {
        const local = loadEvaluations()
        const nextEvals = local.map((e) => (e.id === next.id ? next : e))
        saveEvaluations(nextEvals)
        setEvals(nextEvals.sort((a, b) => b.createdAt - a.createdAt))
        return next
      }

      const saved = await upsertEvaluation(userId, next)
      const nextEvals = evals.map((e) => (e.id === saved.id ? saved : e))
      setEvals(nextEvals.sort((a, b) => b.createdAt - a.createdAt))
      return saved
    },
    [evals, userId],
  )

  return {
    evals,
    setEvals,
    activeId,
    setActive,
    active,
    create,
    patch,
    usingRemote: Boolean(userId),
  }
}

