import type { Meine } from '../../lib/meine'
import { de } from '../../i18n/de'

export type CoachStart = 'verpasst' | 'lust'

/** Grund, sich von selbst zu melden: verpasste Trainings oder eine Serie, die gleich reißt. */
export function anlass(m: Pick<Meine, 'tage' | 'heute' | 'jetzt' | 'sonder'>): { text: string; start: CoachStart } | null {
  if (m.sonder || m.jetzt.stand === 'fertig' || m.tage.some((t) => t.date >= m.heute && t.stand === 'joker')) return null
  const weg = m.tage.filter((t) => t.stand === 'verpasst').length, offen = m.tage.filter((t) => t.stand === 'offen').length
  if (weg > 1) return { text: de.coach.verpasst(weg), start: 'verpasst' }
  if (m.jetzt.stand === 'offen' && offen > 1 && offen >= 7 - m.jetzt.d) return { text: de.coach.serieReisst, start: 'lust' }
  return null
}
