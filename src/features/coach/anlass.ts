import { anlass as rechne } from '../../../shared/domain/anlass.ts'
import type { Meine } from '../../lib/meine'
import { de } from '../../i18n/de'

export type CoachStart = 'verpasst' | 'lust'

/** Sprechblase auf Home, mit dem Gespräch, das dahinter anfängt. */
export function anlass(m: Pick<Meine, 'tage' | 'heute' | 'sonder'>): { text: string; start: CoachStart } | null {
  const a = rechne(m.tage, m.heute, !!m.sonder)
  if (!a) return null
  return a.art === 'verpasst' ? { text: de.coach.verpasst(a.n), start: 'verpasst' } : { text: de.coach.serieReisst, start: 'lust' }
}
