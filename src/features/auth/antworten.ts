import { buildPlan, EXTRAS, stufeVon } from '../../../shared/training/planer.ts'
import type { Einheit } from '../../../shared/training/plan.ts'
import type { Ort } from '../../../shared/training/typen.ts'
import { STANDARD_VORLIEBEN, type Vorlieben } from '../../lib/queries/vorlieben'

/** Antworten aus der Anmeldung. Liegen auf dem Gerät, bis das Konto da ist: nach Google oder Apple lädt die Seite neu. */
export interface Antworten {
  name: string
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
export const LEER: Antworten = { name: '', mode: '', fav: [], own: [], extra: [], ownX: [], days: [], min: 60, seit: 'neu', monate: 3, jahre: 2, alt: false }

const KEY = 'proof.antworten'
export function ladeAntworten(): Antworten {
  try { return { ...LEER, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Antworten>) } } catch { return LEER }
}
export const merkeAntworten = (a: Antworten) => localStorage.setItem(KEY, JSON.stringify(a))
export const vergissAntworten = () => localStorage.removeItem(KEY)

export function ausVorlieben(v: Vorlieben, name: string): Antworten {
  const eigene = v.extra.filter((x) => !EXTRAS.includes(x))
  return { ...LEER, name, alt: true, mode: v.mode, fav: v.fav, extra: v.extra, ownX: eigene, days: v.days, min: v.min, seit: v.stufe === 'neu' ? 'neu' : v.stufe === 'viel' ? 'jahre' : 'monate', monate: 6, jahre: 3 }
}
export function alsVorlieben(a: Antworten): Vorlieben {
  return { ...STANDARD_VORLIEBEN, mode: a.mode || 'beides', fav: a.fav, extra: a.extra, days: [...a.days].sort((x, y) => x - y), min: a.min, stufe: stufeVon(a), sport: a.ownX }
}
export function planAus(v: Vorlieben, alt: Einheit[] = []): Einheit[] {
  return buildPlan(v).map((t) => ({ ...t, zeit: t.art === 'kraft' ? v.min : t.min, mit: alt.find((x) => x.d === t.d)?.mit ?? [] }))
}

/** Tag, Monat, Jahr: Proof ist ab 13 */
export function alterPruefen([d, m, y]: string[], heute = new Date()): 'leer' | 'falsch' | 'jung' | 'ok' {
  if (!d || !m || y.length < 4) return 'leer'
  const t = new Date(+y, +m - 1, +d)
  if (t.getFullYear() !== +y || t.getMonth() !== +m - 1 || t.getDate() !== +d || t > heute || +y < 1900) return 'falsch'
  return new Date(+y + 13, +m - 1, +d) > heute ? 'jung' : 'ok'
}
