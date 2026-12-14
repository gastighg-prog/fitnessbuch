import type { LocalDate, PlanSession, Sport, Weekday } from './types.ts'
import { addDays } from './week.ts'

export interface SessionDraft {
  id?: string
  weekday: Weekday
  sport: Sport
  name: string
  partnerIds: string[]
}

export interface TemplateSession { weekday: Weekday; sport: Sport; name: string }

export interface PlanDiff {
  close: { id: string; validTo: LocalDate }[]
  insert: (Omit<SessionDraft, 'id'> & { validFrom: LocalDate })[]
}

export function templateToDrafts(sessions: TemplateSession[]): SessionDraft[] {
  return sessions.map((s) => ({ weekday: s.weekday, sport: s.sport, name: s.name, partnerIds: [] }))
}

function same(a: PlanSession, b: SessionDraft): boolean {
  return (
    a.weekday === b.weekday &&
    a.sport === b.sport &&
    a.name === b.name &&
    [...a.partnerIds].sort().join() === [...b.partnerIds].sort().join()
  )
}

/** current: aktuell gültige Einheiten; next: gewünschter Plan ab heute. */
export function diffPlan(current: PlanSession[], next: SessionDraft[], today: LocalDate): PlanDiff {
  const yesterday = addDays(today, -1)
  const close: PlanDiff['close'] = []
  const insert: PlanDiff['insert'] = []
  const kept = new Set<string>()
  for (const draft of next) {
    const existing = draft.id ? current.find((c) => c.id === draft.id) : undefined
    if (existing && same(existing, draft)) {
      kept.add(existing.id)
      continue
    }
    const { id: _id, ...rest } = draft
    insert.push({ ...rest, validFrom: today })
  }
  for (const c of current) {
    if (!kept.has(c.id)) close.push({ id: c.id, validTo: yesterday })
  }
  return { close, insert }
}
