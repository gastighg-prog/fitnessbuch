import { etappeAm, planFuer, REZEPT, startTag } from '../../../shared/training/event.ts'
import { EXTRAS, stufeVon } from '../../../shared/training/planer.ts'
import type { Einheit } from '../../../shared/training/plan.ts'
import type { EventArt, EventZiel, Fokus, Ort, ZielArt } from '../../../shared/training/typen.ts'
import { today } from '../../lib/today'
import { STANDARD_VORLIEBEN, type Vorlieben } from '../../lib/queries/vorlieben'
import { sprache } from '../../i18n/sprache'

/** Antworten aus der Anmeldung. Liegen auf dem Gerät, bis das Konto da ist: nach Google oder Apple lädt die Seite neu. */
export interface Antworten {
  name: string
  ziel: ZielArt | ''
  event: EventArt | ''
  eventName: string
  /** Tag des Events */
  am: string
  sportart: string
  fokus: Fokus | ''
  /** so viele Minuten am Stück gehen gerade */
  kann: number
  /** seit wann der Plan auf dieses Event läuft; leer = ab heute */
  seit0: string
  mode: Ort | ''
  fav: string[]
  own: string[]
  extra: string[]
  ownX: string[]
  days: number[]
  min: number
  seit: 'neu' | 'monate' | 'jahre'
  monate: number
  jahre: number
  /** Alter geprüft; das Geburtsdatum selbst wird nirgends gespeichert */
  alt: boolean
}
export const LEER: Antworten = { name: '', ziel: '', event: '', eventName: '', am: '', sportart: '', fokus: '', kann: 30, seit0: '', mode: '', fav: [], own: [], extra: [], ownX: [], days: [], min: 60, seit: 'neu', monate: 3, jahre: 2, alt: false }

const KEY = 'proof.antworten'
export function ladeAntworten(): Antworten {
  try { return { ...LEER, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Antworten>) } } catch { return LEER }
}
export const merkeAntworten = (a: Antworten) => localStorage.setItem(KEY, JSON.stringify(a))
export const vergissAntworten = () => localStorage.removeItem(KEY)

const CODE = 'proof.code', STUNDE = 3_600_000
/** `neu`: der Code ist für ein neues Passwort */
interface Wartet { mail: string; am: number; neu?: boolean }
/** Auf welchen Code noch gewartet wird: das iPhone beendet die App gern, während man in den Mails nachsieht. */
export function wartetAufCode(): Wartet | null {
  try {
    const x = JSON.parse(localStorage.getItem(CODE) ?? 'null') as Wartet | null
    return x && Date.now() - x.am < STUNDE ? x : null
  } catch { return null }
}
export const merkeCode = (mail: string, neu = false): Wartet => { const x = { mail, am: Date.now(), neu }; localStorage.setItem(CODE, JSON.stringify(x)); return x }
export const vergissCode = () => localStorage.removeItem(CODE)

/** Fragt der Ablauf, wie lange jemand am Stück laufen kann? */
export const mitAusdauer = (a: Pick<Antworten, 'event' | 'fokus'>) => !!a.event && !!REZEPT[a.event].lang.lauf && !(a.event === 'eigen' && a.fokus === 'kraft')

/** Das Event aus den Antworten, sobald Art und Tag feststehen. */
export function eventAus(a: Antworten): EventZiel | undefined {
  if (a.ziel !== 'event' || !a.event || !a.am) return undefined
  return { art: a.event, name: a.eventName.trim(), am: a.am, seit: a.seit0 || startTag(today()), kann: a.kann, ...(a.event === 'sport' ? { sport: a.sportart.trim() } : {}), ...(a.event === 'eigen' ? { fokus: a.fokus || 'beides' } : {}) }
}

export function ausVorlieben(v: Vorlieben, name: string): Antworten {
  const eigene = v.extra.filter((x) => !EXTRAS.includes(x)), e = v.ziel?.event
  return { ...LEER, name, alt: true, ziel: v.ziel?.art ?? '', ...(e ? { event: e.art, eventName: e.name, am: e.am, sportart: e.sport ?? '', fokus: e.fokus ?? '', kann: e.kann, seit0: e.seit } : {}), mode: v.mode, fav: v.fav, extra: v.extra, ownX: eigene, days: v.days, min: v.min, seit: v.stufe === 'neu' ? 'neu' : v.stufe === 'viel' ? 'jahre' : 'monate', monate: 6, jahre: 3 }
}
export function alsVorlieben(a: Antworten): Vorlieben {
  const event = eventAus(a)
  return { ...STANDARD_VORLIEBEN, mode: a.mode || 'beides', fav: a.fav, extra: a.extra, days: [...a.days].sort((x, y) => x - y), min: a.min, stufe: stufeVon(a), sport: a.ownX, ziel: a.ziel ? { art: a.ziel, event } : undefined, etappe: event && etappeAm(event, today()), ...(sprache !== 'de' && { sprache }) }
}
export function planAus(v: Vorlieben, alt: Einheit[] = []): Einheit[] {
  return planFuer(v, today()).map((t) => ({ ...t, zeit: t.art === 'kraft' && v.ziel?.art !== 'event' ? v.min : t.min, mit: alt.find((x) => x.d === t.d)?.mit ?? [] }))
}

/** Alter in ganzen Jahren, wenn der Geburtstag gerade eingegeben ist */
export function jahreAlt(bday: string[], heute = new Date()): number | null {
  if (alterPruefen(bday, heute) === 'leer' || alterPruefen(bday, heute) === 'falsch') return null
  const [d, m, y] = bday.map(Number)
  return heute.getFullYear() - y - +(new Date(heute.getFullYear(), m - 1, d) > heute)
}

/** Tag, Monat, Jahr: Proof ist ab 13 */
export function alterPruefen([d, m, y]: string[], heute = new Date()): 'leer' | 'falsch' | 'jung' | 'ok' {
  if (!d || !m || y.length < 4) return 'leer'
  const t = new Date(+y, +m - 1, +d)
  if (t.getFullYear() !== +y || t.getMonth() !== +m - 1 || t.getDate() !== +d || t > heute || +y < 1900) return 'falsch'
  return new Date(+y + 13, +m - 1, +d) > heute ? 'jung' : 'ok'
}
