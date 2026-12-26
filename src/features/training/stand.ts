import type { Einheit } from '../../../shared/training/plan.ts'
import { ablauf, type Satz, type Schritt } from '../../../shared/training/ablauf.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { today } from '../../lib/today'

/** Das laufende Training. Liegt auf dem Gerät, damit ein gesperrtes Handy oder ein Neustart nichts verliert. */
export interface Lauf {
  id: string
  datum: LocalDate
  t: Einheit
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

const gleich = (a: Einheit, b: Einheit) => a.name === b.name && JSON.stringify(a.bloecke) === JSON.stringify(b.bloecke)

/** Angefangenes Training fortsetzen; ein geänderter Plan fängt neu an. */
export function starteLauf(t: Einheit): Lauf {
  const da = ladeLauf()
  if (da && gleich(da.t, t)) return da
  return { id: crypto.randomUUID(), datum: today(), t, l: ablauf(t), i: 0, ab: Date.now(), werte: {}, log: [], was: 'kg' }
}
