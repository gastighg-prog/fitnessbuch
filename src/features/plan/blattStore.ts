import { useSyncExternalStore } from 'react'
import type { Einheit } from '../../../shared/training/plan.ts'
import type { Uebung } from '../../../shared/training/typen.ts'

/** Welches Blatt über allem liegt: neues Training, Training ändern, Technik einer Übung oder was leichter ist. Mitten im Training sagt `tausche` dem Trainings-Modus Bescheid. */
export type BlattZiel = { art: 'neu'; d?: number } | { art: 'aendern'; t: Einheit } | { art: 'technik' | 'leichter'; name: string; tausche?: (alt: string, neu: Uebung) => void } | null
let ziel: BlattZiel = null
const hoerer = new Set<() => void>()
export function zeigBlatt(z: BlattZiel) { ziel = z; hoerer.forEach((h) => h()) }
export const useBlatt = () => useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h) } }, () => ziel)
