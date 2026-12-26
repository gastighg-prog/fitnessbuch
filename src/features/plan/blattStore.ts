import { useSyncExternalStore } from 'react'
import type { Einheit } from '../../../shared/training/plan.ts'

/** Welches Blatt über allem liegt: neues Training, Training ändern oder Technik einer Übung. */
export type BlattZiel = { art: 'neu'; d?: number } | { art: 'aendern'; t: Einheit } | { art: 'technik'; name: string } | null
let ziel: BlattZiel = null
const hoerer = new Set<() => void>()
export function zeigBlatt(z: BlattZiel) { ziel = z; hoerer.forEach((h) => h()) }
export const useBlatt = () => useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h) } }, () => ziel)
