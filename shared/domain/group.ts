import type { Joker, LocalDate, PlanSession, Post } from './types.ts'
import { weekSlots } from './status.ts'
import { currentStreak, weekResult, type MemberWeek, type WeekResult } from './streak.ts'
import { addDays, weekStart } from './week.ts'

export interface GroupMember { userId: string; joinedOn: LocalDate }

export function groupWeek(
  members: GroupMember[], plans: PlanSession[], posts: Post[], jokers: Joker[], start: LocalDate, today: LocalDate,
): MemberWeek[] {
  return members.map((m) => ({
    userId: m.userId,
    slots: weekSlots(plans, posts, jokers, m.userId, start, today, m.joinedOn),
  }))
}

export const MAX_STREAK_WEEKS = 104

/** Ergebnisse aller abgeschlossenen Wochen seit dem frühesten Beitritt, neueste zuerst. */
export function pastWeekResults(
  members: GroupMember[], plans: PlanSession[], posts: Post[], jokers: Joker[], today: LocalDate, maxWeeks = Infinity,
): WeekResult[] {
  if (members.length === 0) return []
  const first = weekStart(members.map((m) => m.joinedOn).sort()[0])
  const results: WeekResult[] = []
  let ws = addDays(weekStart(today), -7)
  for (let i = 0; i < maxWeeks && ws >= first; i++, ws = addDays(ws, -7)) {
    results.push(weekResult(groupWeek(members, plans, posts, jokers, ws, today)))
  }
  return results
}

/** Aktuelle Serie der Gruppe (max. 104 Wochen). */
export function groupStreak(
  members: GroupMember[], plans: PlanSession[], posts: Post[], jokers: Joker[], today: LocalDate,
): number {
  return currentStreak(pastWeekResults(members, plans, posts, jokers, today, MAX_STREAK_WEEKS))
}
