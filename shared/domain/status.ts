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

function validOn(s: PlanSession, date: LocalDate): boolean {
  return s.validFrom <= date && (s.validTo === null || s.validTo >= date)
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
  const byId = new Map(plan.map((p) => [p.id, p]))
  const planned = sessionsForWeek(plan, userId, start, memberSince)
  const usedPosts = new Set<string>()
  const usedJokers = new Set<string>()

  // Ein Post/Joker für eine Einheit, die später geändert wurde (alte Version gilt an dem Tag nicht mehr),
  // zählt für die neue Einheit am selben Wochentag.
  const superseded = (sessionId: string | null, date: LocalDate) => {
    const old = sessionId ? byId.get(sessionId) : undefined
    return !!old && old.userId === userId && !validOn(old, date)
  }

  const findPost = (session: PlanSession, date: LocalDate, exact: boolean) =>
    posts.find(
      (p) =>
        !usedPosts.has(p.id) && p.userId === userId && p.forDate === date &&
        (exact ? p.planSessionId === session.id : superseded(p.planSessionId, date) && byId.get(p.planSessionId!)!.weekday === session.weekday),
    )
  const findJoker = (session: PlanSession, date: LocalDate, exact: boolean) =>
    jokers.find(
      (j) =>
        !usedJokers.has(j.id) && j.userId === userId && j.forDate === date &&
        (exact ? j.planSessionId === session.id : superseded(j.planSessionId, date) && byId.get(j.planSessionId)!.weekday === session.weekday),
    )

  const result: (SessionSlot | null)[] = planned.map(() => null)
  for (const exact of [true, false]) {
    planned.forEach(({ session, date }, i) => {
      if (result[i]) return
      const post = findPost(session, date, exact)
      if (post) {
        usedPosts.add(post.id)
        result[i] = { session, date, post, state: post.takenOn === date ? 'erledigt' : 'ausgewichen' }
        return
      }
      const joker = findJoker(session, date, exact)
      if (joker) {
        usedJokers.add(joker.id)
        result[i] = { session, date, joker, state: 'joker' }
      }
    })
  }
  return planned.map(({ session, date }, i) => {
    const done = result[i]
    if (done) return done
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
