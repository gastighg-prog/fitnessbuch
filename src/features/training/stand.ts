import type { Einheit } from '../../../shared/training/plan.ts'
import { ablauf, type Satz, type Schritt } from '../../../shared/training/ablauf.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { istUebung } from '../../../shared/training/leichter.ts'
import type { Uebung } from '../../../shared/training/typen.ts'
import { today } from '../../lib/today'

/** Das laufende Training. Liegt auf dem Gerät, damit ein gesperrtes Handy oder ein Neustart nichts verliert. */
export interface Lauf {
  id: string
  datum: LocalDate
  t: Einheit
  /** wie das Training vor einem Tausch aussah: ohne Netz steht es so noch im Plan */
  vorher?: Einheit
  l: Schritt[]
  i: number
  ab: number
  werte: Record<string, { kg: number; wdh: number }>
  /** je Schritt der gemachte Satz; null = Dehnen, Ausdauer */
  log: (Satz | null)[]
  was: 'kg' | 'wdh'
  /** Ende der laufenden Pause */
  pause?: { bis: number; ganz: number }
}

const KEY = 'proof.training'
export function ladeLauf(): Lauf | null {
  try {
    const l = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Lauf | null
    return l?.datum === today() ? l : null
  } catch { return null }
}
export function speichereLauf(l: Lauf | null): void {
  if (l) localStorage.setItem(KEY, JSON.stringify(l))
  else localStorage.removeItem(KEY)
}
export const laeuftGerade = (): boolean => (ladeLauf()?.i ?? 0) > 0

// nur was zählt: aus der Datenbank kommen die Felder in anderer Reihenfolge zurück
const inhalt = (t: Einheit) => JSON.stringify([t.name, t.bloecke.map((b) => b.map((z) => [z.name, z.saetze, z.wdh]))])

/** Andere Übung im laufenden Training. Gemachte Sätze bleiben, der Satz geht mit der neuen weiter. */
export function tausche(l: Lauf, name: string, neu: Uebung): Lauf {
  const um = (z: Uebung) => (istUebung(z, name) ? { ...neu, saetze: z.saetze } : z)
  return { ...l, vorher: l.vorher ?? l.t, t: { ...l.t, bloecke: l.t.bloecke.map((b) => b.map(um)) }, l: l.l.map((x) => ({ ...x, z: um(x.z) })) }
}

/** Angefangenes Training fortsetzen; ein geänderter Plan fängt neu an. */
export function starteLauf(t: Einheit): Lauf {
  const da = ladeLauf()
  if (da && [da.t, da.vorher].some((x) => x && inhalt(x) === inhalt(t))) return da
  return { id: crypto.randomUUID(), datum: today(), t, l: ablauf(t), i: 0, ab: Date.now(), werte: {}, log: [], was: 'kg' }
}
