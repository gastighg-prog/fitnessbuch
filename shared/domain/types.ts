import type { Inhalt } from '../training/typen.ts'

/** Berliner Kalendertag im Format YYYY-MM-DD */
export type LocalDate = string
/** Mo = 1 … So = 7 */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

export const TIME_ZONE = 'Europe/Berlin'

export type Sport = 'kraft' | 'laufen' | 'schwimmen' | 'rad' | 'sonstiges'

export interface PlanSession {
  id: string
  userId: string
  weekday: Weekday
  sport: Sport
  name: string
  partnerIds: string[]
  validFrom: LocalDate
  validTo: LocalDate | null
  /** Übungen und Zeiten; fehlt bei alten Einheiten */
  details?: Partial<Inhalt>
}

/** planSessionId null = Extra-Training */
export interface Post {
  id: string
  userId: string
  takenOn: LocalDate
  planSessionId: string | null
  forDate: LocalDate | null
  createdAt: string
  backPath?: string
  frontPath?: string | null
  caption?: string | null
}

export interface Joker {
  id: string
  userId: string
  planSessionId: string
  forDate: LocalDate
  reason: 'krank' | 'pause'
}

export type SessionState = 'offen' | 'erledigt' | 'ausgewichen' | 'joker' | 'verpasst' | 'luecke'

export interface SessionSlot {
  session: PlanSession
  date: LocalDate
  state: SessionState
  post?: Post
  joker?: Joker
}
