import type { SessionSlot } from './types.ts'

export interface MemberWeek {
  userId: string
  slots: SessionSlot[]
}

export type WeekResult = 'geschafft' | 'gerissen' | 'leer'

/** Nur für abgeschlossene Wochen aufrufen. */
export function weekResult(members: MemberWeek[]): WeekResult {
  const all = members.flatMap((m) => m.slots)
  if (all.length === 0) return 'leer'
  return all.some((s) => s.state === 'luecke' || s.state === 'verpasst' || s.state === 'offen')
    ? 'gerissen'
    : 'geschafft'
}

/** results: neueste Woche zuerst */
export function currentStreak(results: WeekResult[]): number {
  let n = 0
  for (const r of results) {
    if (r === 'gerissen') break
    if (r === 'geschafft') n++
  }
  return n
}
