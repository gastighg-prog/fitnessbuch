import { pastWeekResults } from './group.ts'
import type { Joker, LocalDate, PlanSession, Post } from './types.ts'
import { monthOf } from './week.ts'

/** Eigene Zahlen für den Account; die Serie zählt ab dem ersten eigenen Plan und unabhängig von Gruppen. */
export function ownStats(posts: Post[], plans: PlanSession[], jokers: Joker[], userId: string, today: LocalDate) {
  const own = posts.filter((p) => p.userId === userId)
  const start = plans.filter((s) => s.userId === userId).map((s) => s.validFrom).sort()[0]
  let run = 0
  let longestStreak = 0
  if (start) {
    for (const r of pastWeekResults([{ userId, joinedOn: start }], plans, own, jokers, today)) {
      if (r === 'gerissen') run = 0
      if (r === 'geschafft') longestStreak = Math.max(longestStreak, ++run)
    }
  }
  return { total: own.length, thisMonth: own.filter((p) => monthOf(p.takenOn) === monthOf(today)).length, longestStreak }
}
