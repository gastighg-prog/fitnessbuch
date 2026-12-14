import type { Joker, LocalDate, PlanSession, Post, SessionSlot, SessionState } from './types.ts'
import { isSameWeek, weekDays, weekdayOf } from './week.ts'

export function sessionsForWeek(
  plan: PlanSession[],
  userId: string,
  start: LocalDate,
  memberSince: LocalDate,
): { session: PlanSession; date: LocalDate }[] {
  const out: { session: PlanSession; date: LocalDate }[] = []
  for (const date of weekDays(start)) {
    if (date < memberSince) continue
    const wd = weekdayOf(date)
    for (const session of plan) {
      if (session.userId !== userId || session.weekday !== wd) continue
      if (session.validFrom > date) continue
      if (session.validTo !== null && session.validTo < date) continue
      out.push({ session, date })
    }
  }
  return out
}

export function weekSlots(
  plan: PlanSession[],
  posts: Post[],
  jokers: Joker[],
  userId: string,
  start: LocalDate,
  today: LocalDate,
  memberSince: LocalDate,
): SessionSlot[] {
  return sessionsForWeek(plan, userId, start, memberSince).map(({ session, date }) => {
    const post = posts.find(
      (p) => p.userId === userId && p.planSessionId === session.id && p.forDate === date,
    )
    if (post) {
      return { session, date, post, state: post.takenOn === date ? 'erledigt' : 'ausgewichen' }
    }
    const joker = jokers.find(
      (j) => j.userId === userId && j.planSessionId === session.id && j.forDate === date,
    )
    if (joker) return { session, date, joker, state: 'joker' }
    let state: SessionState
    if (date >= today) state = 'offen'
    else if (isSameWeek(date, today)) state = 'verpasst'
    else state = 'luecke'
    return { session, date, state }
  })
}

/** Auswahl beim Posten: heutige Einheiten zuerst, dann übrige offene/verpasste nach Datum. */
export function openSlotsForPosting(slots: SessionSlot[], today: LocalDate): SessionSlot[] {
  return slots
    .filter((s) => s.state === 'offen' || s.state === 'verpasst')
    .sort((a, b) => {
      const at = a.date === today ? 0 : 1
      const bt = b.date === today ? 0 : 1
      return at - bt || a.date.localeCompare(b.date)
    })
}
