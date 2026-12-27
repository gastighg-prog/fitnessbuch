import { dauerText } from '../../../shared/training/planer.ts'
import type { Einheit } from '../../../shared/training/plan.ts'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

/** "1 Std. 15 Min." in der Sprache der App */
export const dauer = (min: number): string => wort(dauerText(min))

/** "ca. 45 Min., 6 Übungen" */
export const kurz = (t: Einheit): string => (!t.min ? de.ziel.heute : t.art === 'kraft' && t.zahl ? de.plan.caMitUebungen(dauer(t.min), t.zahl) : dauer(t.min))
