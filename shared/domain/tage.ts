import { fuerTag } from '../training/event.ts'
import { alsEinheit, type Einheit } from '../training/plan.ts'
import { pastWeekResults } from './group.ts'
import { weekProgress } from './progress.ts'
import { weekSlots } from './status.ts'
import { currentStreak } from './streak.ts'
import type { Joker, LocalDate, PlanSession, Post, SessionSlot } from './types.ts'
import { addDays, weekDays, weekStart, weekdayOf } from './week.ts'

export type Stand = 'offen' | 'fertig' | 'joker' | 'verpasst' | 'pause'

/** Ein Tag der laufenden Woche, so wie Home, Plan und Coach ihn zeigen. */
export interface Tag {
  /** 0 = Montag … 6 = Sonntag */
  d: number
  date: LocalDate
  stand: Stand
  /** Training an dem Tag. An vergangenen Tagen ohne Foto das der nächsten Woche, denn nur das kann man noch ändern. */
  t?: Einheit
  /** Tag, an dem t gilt: diese oder nächste Woche */
  am: LocalDate
  slot?: SessionSlot
  /** Foto, das an dem Tag gemacht wurde */
  post?: Post
}

const STAND: Record<SessionSlot['state'], Stand> = { offen: 'offen', erledigt: 'fertig', ausgewichen: 'fertig', joker: 'joker', verpasst: 'verpasst', luecke: 'verpasst' }

export function gilt(s: PlanSession, date: LocalDate): boolean {
  return s.weekday === weekdayOf(date) && s.validFrom <= date && (s.validTo === null || s.validTo >= date)
}

/** Alle sieben Tage dieser Woche. Mehrere Trainings an einem Tag: das erste, das noch offen ist. */
export function wochentage(plans: PlanSession[], posts: Post[], jokers: Joker[], userId: string, today: LocalDate): Tag[] {
  const start = weekStart(today)
  const slots = weekSlots(plans, posts, jokers, userId, start, today, '0000-01-01')
  return weekDays(start).map((date, d) => {
    const hier = slots.filter((s) => s.date === date)
    const slot = hier.find((s) => s.state === 'offen') ?? hier[0]
    const fotos = posts.filter((p) => p.userId === userId && p.takenOn === date)
    const post = fotos.find((p) => p.id === slot?.post?.id) ?? fotos[0]
    const stand: Stand = slot ? STAND[slot.state] : post ? 'fertig' : 'pause'
    const vorbei = date < today && !post && stand !== 'joker'
    const am = vorbei ? addDays(date, 7) : date
    const s = vorbei ? plans.find((x) => x.userId === userId && gilt(x, am)) : slot?.session
    return { d, date, stand, am, slot, post, t: s && fuerTag(alsEinheit(s), am) }
  })
}

/** Fortschritt dieser Woche und Wochen in Folge; eine schon volle Woche zählt mit. */
export function serie(plans: PlanSession[], posts: Post[], jokers: Joker[], userId: string, today: LocalDate) {
  const own = posts.filter((p) => p.userId === userId)
  const start = plans.filter((s) => s.userId === userId).map((s) => s.validFrom).sort()[0]
  const { done, planned } = weekProgress(weekSlots(plans, own, jokers, userId, weekStart(today), today, '0000-01-01'))
  const voll = planned > 0 && done >= planned
  const wochen = start ? currentStreak(pastWeekResults([{ userId, joinedOn: start }], plans, own, jokers, today)) : 0
  return { done, planned, voll, wochen: wochen + (voll ? 1 : 0) }
}
