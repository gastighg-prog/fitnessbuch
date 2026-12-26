import { OHNE_STANGE, STATT } from './anpassen.ts'
import { AUSWAHL, STANDARD } from './planer.ts'

/** Alle bekannten Übungen mit ihrer Bewegung. */
export const KATALOG = new Map<string, string>()
const dazu = (name: string, m: string) => { if (!KATALOG.has(name)) KATALOG.set(name, m) }
for (const q of ['studio', 'cali'] as const) {
  for (const [m, v] of Object.entries(STANDARD[q])) for (const n of [v].flat()) dazu(n, m)
  for (const [n, m] of Object.entries(AUSWAHL[q])) dazu(n, m)
}
for (const [m, n] of Object.entries(OHNE_STANGE)) dazu(n, m)
for (const [m, l] of Object.entries(STATT)) for (const n of l) dazu(n, m)
