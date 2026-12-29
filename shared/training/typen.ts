import type { LocalDate } from '../domain/types.ts'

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
  /** fester Termin wie das Training im Verein: bleibt an seinem Tag, wenn der Plan neu gebaut wird */
  fest?: boolean
  /** Einheit aus einem Event-Plan: daraus lassen sich die Schritte für jede Dauer neu bauen */
  bau?: Bau
  /** Dauer je Woche ab dem Montag `ab`; min gilt, wo nichts steht */
  wochen?: { ab: LocalDate; min: number[] }
  /** der große Tag, auf den dieser Plan hinläuft */
  event?: { am: LocalDate; name: string }
}

/** Ein Training der Woche. d: 0 = Montag … 6 = Sonntag */
export interface Training extends Inhalt { d: number; name: string }

export type Ort = 'studio' | 'cali' | 'beides' | 'ohne'
export type Stufe = 'neu' | 'etwas' | 'viel'

export type ZielArt = 'muskeln' | 'kraft' | 'fit' | 'event'
export type EventArt = 'lauf5' | 'lauf10' | 'halb' | 'marathon' | 'tri' | 'tri70' | 'tri140' | 'hyrox' | 'hindernis' | 'sport' | 'eigen'
export type Fokus = 'ausdauer' | 'kraft' | 'beides'
export interface EventZiel {
  art: EventArt
  /** eigener Name wie "Berlin-Marathon"; leer = Name der Art */
  name: string
  am: LocalDate
  /** ab wann der Plan auf das Event hinläuft */
  seit: LocalDate
  /** so viele Minuten am Stück gehen schon: damit fängt die lange Einheit an */
  kann: number
  /** Sportart bei 'sport' */
  sport?: string
  /** worum es bei 'eigen' geht */
  fokus?: Fokus
}
export interface Ziel { art: ZielArt; event?: EventZiel }

export type BauArt = 'lang' | 'locker' | 'intervall' | 'tempo' | 'radlang' | 'radtempo' | 'radlocker' | 'schwimm' | 'koppel' | 'zirkel' | 'spiel' | 'sprint' | 'kondition'
/** gehen = Laufen und Gehen im Wechsel; cali = ohne Studiogeräte; nr = zweite Fassung in derselben Woche */
export interface Bau { art: BauArt; gehen?: boolean; cali?: boolean; nr?: number; sport?: string; hindernis?: boolean }

/** Sport, den jemand ohnehin schon macht */
export interface Fest { name: string; d: number; min: number }

/** days sind die Tage, die der Plan füllen darf; was in fest steht, kommt dazu */
export interface PlanWunsch { mode: Ort; fav: string[]; extra: string[]; days: number[]; min: number; stufe?: Stufe; ziel?: Ziel; fest?: Fest[] }
