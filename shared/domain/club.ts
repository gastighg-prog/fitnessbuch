import { weekProgress } from './progress.ts'
import type { MemberWeek } from './streak.ts'
import { TIME_ZONE, type Post } from './types.ts'

export type EventKind = 'training' | 'rennen' | 'event'

export interface ClubEvent {
  id: string
  groupId: string
  createdBy: string
  kind: EventKind
  title: string
  startsAt: string
  location: string | null
  note: string | null
  going: string[]
}

/** Rangliste der Woche: alle Trainings zählen, bei Gleichstand der Anteil am eigenen Plan. */
export function ranking(memberWeeks: MemberWeek[], weekPosts: Post[]) {
  const share = (r: { done: number; planned: number }) => (r.planned > 0 ? r.done / r.planned : 0)
  const rows = memberWeeks
    .map((m) => ({ userId: m.userId, trainings: weekPosts.filter((p) => p.userId === m.userId).length, ...weekProgress(m.slots) }))
    .sort((a, b) => b.trainings - a.trainings || share(b) - share(a))
  return rows.map((r) => ({
    ...r,
    place: 1 + rows.findIndex((x) => x.trainings === r.trainings && share(x) === share(r)),
  }))
}

const STILL_ON_MS = 2 * 3600 * 1000 // wer zu spät kommt, soll den Ort noch finden

export function upcomingEvents(events: ClubEvent[], now: Date): ClubEvent[] {
  return events
    .filter((e) => Date.parse(e.startsAt) >= now.getTime() - STILL_ON_MS)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
}

/** Zeitpunkt als Berliner Uhrzeit im Format YYYY-MM-DDTHH:mm (wie `datetime-local`). */
export function isoToBerlin(iso: string): string {
  return new Date(iso).toLocaleString('sv-SE', { timeZone: TIME_ZONE }).slice(0, 16).replace(' ', 'T')
}

/** Berliner Uhrzeit als Zeitpunkt, egal in welcher Zeitzone das Gerät steht. */
export function berlinToIso(local: string): string {
  const asUtc = Date.parse(`${local}:00Z`)
  const offset = Date.parse(`${isoToBerlin(new Date(asUtc).toISOString())}:00Z`) - asUtc
  return new Date(asUtc - offset).toISOString()
}
