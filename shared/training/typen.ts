/** Eine Übung im Training. g ist die Muskelgruppe ('' = Dehnen, Ausdauer), m die Bewegung. */
export interface Uebung { name: string; saetze: number; wdh: string; g: string; m?: string; tipp?: string }

export type Art = 'kraft' | 'extra' | 'locker'

/** Inhalt eines Trainings, so wie er in plan_sessions.details steht. bloecke mit zwei Übungen laufen im Wechsel. */
export interface Inhalt {
  art: Art
  namen: string[]
  min: number
  dauer: number
  /** eingestellte Zeit; min ist, was dabei herauskommt */
  zeit?: number
  warm?: number
  zahl?: number
  bloecke: Uebung[][]
  /** Übungen von Hand geändert */
  eigen?: boolean
}

/** Ein Training der Woche. d: 0 = Montag … 6 = Sonntag */
export interface Training extends Inhalt { d: number; name: string }

export type Ort = 'studio' | 'cali' | 'beides' | 'ohne'
export type Stufe = 'neu' | 'etwas' | 'viel'

export interface PlanWunsch { mode: Ort; fav: string[]; extra: string[]; days: number[]; min: number; stufe?: Stufe }
