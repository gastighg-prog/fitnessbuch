import { useSyncExternalStore } from 'react'

let feiert = false
const hoerer = new Set<() => void>()
const setze = (v: boolean) => { feiert = v; hoerer.forEach((h) => h()) }
/** Kurz jubeln, nachdem ein Foto gelandet ist. */
export function feiere() { setze(true); setTimeout(() => setze(false), 6000) }
export const useFeiert = () => useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h) } }, () => feiert)
