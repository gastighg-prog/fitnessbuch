import { dauerText } from '../../../shared/training/planer.ts'
import type { Einheit } from '../../../shared/training/plan.ts'
import { de } from '../../i18n/de'

/** "ca. 45 Min., 6 Übungen" */
export const kurz = (t: Einheit): string => (!t.min ? de.ziel.heute : t.art === 'kraft' && t.zahl ? de.plan.caMitUebungen(dauerText(t.min), t.zahl) : dauerText(t.min))
