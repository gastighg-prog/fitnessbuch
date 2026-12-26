import type { Tag } from './tage.ts'

export type Anlass = { art: 'verpasst'; n: number } | { art: 'serie' }

/** Grund für den Coach, sich von selbst zu melden: verpasste Trainings oder eine Serie, die gleich reißt. */
export function anlass(tage: Tag[], heute: string, pausiert: boolean): Anlass | null {
  const jetzt = tage.find((t) => t.date === heute)
  if (!jetzt || pausiert || jetzt.stand === 'fertig' || tage.some((t) => t.date >= heute && t.stand === 'joker')) return null
  const n = tage.filter((t) => t.stand === 'verpasst').length, offen = tage.filter((t) => t.stand === 'offen').length
  if (n > 1) return { art: 'verpasst', n }
  return jetzt.stand === 'offen' && offen > 1 && offen >= 7 - jetzt.d ? { art: 'serie' } : null
}
