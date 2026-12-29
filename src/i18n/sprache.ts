import { erklaerung, type Erklaerung } from './datenschutz'
import { de, type Texte } from './de'
import { regeln } from './regeln'
import { SPRACHEN, type Sprache } from './mitteilungen'

export interface Sprachpaket {
  texte: Texte
  erklaerung: Erklaerung
  regeln: Erklaerung
  /** je Übung: drei Schritte und der häufige Fehler, getrennt durch | */
  uebungen: Record<string, string>
}
const PAKETE: Record<Exclude<Sprache, 'de'>, () => Promise<Sprachpaket>> = { en: () => import('./en'), es: () => import('./es'), fr: () => import('./fr'), pt: () => import('./pt') }

const KEY = 'proof.sprache'
const bekannt = (x: string | null): x is Sprache => !!x && Object.hasOwn(SPRACHEN, x)

/** Selbst gewählt, sonst wie das Handy. Wer keine der fünf Sprachen eingestellt hat, bekommt Englisch. */
export function gewaehlt(): Sprache {
  const fest = localStorage.getItem(KEY)
  return bekannt(fest) ? fest : navigator.languages.map((x) => x.slice(0, 2).toLowerCase()).find(bekannt) ?? 'en'
}

/** In dieser Sprache läuft die App gerade. */
export let sprache: Sprache = 'de'
/** Name eines Trainings, einer Übung oder eine Dauer ("45 Min.") in dieser Sprache; gespeichert wird immer Deutsch. */
export let wort = (s: string): string => s
export let uebungen: Record<string, string> = {}

/** Muss fertig sein, bevor der Rest der App geladen wird: viele Dateien lesen ihre Texte gleich beim Laden. */
export async function starteSprache(s: Sprache = gewaehlt()): Promise<void> {
  if (s !== 'de') {
    const [paket, { inSprache }] = await Promise.all([PAKETE[s](), import('./woerter')])
    Object.assign(de, paket.texte)
    Object.assign(erklaerung, paket.erklaerung)
    Object.assign(regeln, paket.regeln)
    uebungen = paket.uebungen
    wort = (x) => inSprache(x, s)
    sprache = s
  }
  document.documentElement.lang = s
}

/** Neue Sprache ab dem nächsten Laden, und das passiert sofort. */
export function wechsleSprache(s: Sprache): void {
  localStorage.setItem(KEY, s)
  location.reload()
}

const gross = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
/** Wochentag, Monat oder Datum am Anfang einer Zeile: viele Sprachen schreiben sie sonst klein. */
export const datum = (d: Date | string, o: Intl.DateTimeFormatOptions): string =>
  gross((typeof d === 'string' ? new Date(d.length > 10 ? d : `${d}T12:00:00`) : d).toLocaleDateString(de.common.gebiet, o))
