import type { Joker, LocalDate } from './types.ts'
import { addDays, monthOf } from './week.ts'

export function canUseJoker(userJokers: Joker[], forDate: LocalDate, limit: number): boolean {
  const m = monthOf(forDate)
  return userJokers.filter((j) => monthOf(j.forDate) === m).length < limit
}

export function jokerDateAllowed(forDate: LocalDate, today: LocalDate): boolean {
  return forDate === today || forDate === addDays(today, 1)
}
