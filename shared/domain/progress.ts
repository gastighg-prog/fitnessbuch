import type { LocalDate, Post, SessionSlot } from './types.ts'
import { addDays, monthRange } from './week.ts'

/** Erledigte von geplanten Einheiten; Joker zählen nicht als geplant. */
export function weekProgress(slots: SessionSlot[]): { done: number; planned: number } {
  return {
    done: slots.filter((s) => s.state === 'erledigt' || s.state === 'ausgewichen').length,
    planned: slots.filter((s) => s.state !== 'joker').length,
  }
}

/** Ein Punkt je Tag des Monats von `today`: trainiert, wenn der Nutzer an dem Tag gepostet hat. */
export function monthDots(posts: Post[], userId: string, today: LocalDate): { date: LocalDate; trained: boolean; isToday: boolean }[] {
  const trained = new Set(posts.filter((p) => p.userId === userId).map((p) => p.takenOn))
  const [first, last] = monthRange(today)
  const dots = []
  for (let d = first; d <= last; d = addDays(d, 1)) dots.push({ date: d, trained: trained.has(d), isToday: d === today })
  return dots
}
