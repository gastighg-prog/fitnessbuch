import { useSyncExternalStore } from 'react'

/** '' = alles gut, sonst zeigt die App den letzten Stand und sagt, warum */
export type Netz = '' | 'offline' | 'server'
let fehlschlaege = 0
const hoerer = new Set<() => void>(), ruf = () => hoerer.forEach((h) => h())

/** Nach jeder Anfrage: Hat der Server geantwortet? Ein einzelner Aussetzer zählt noch nicht. */
export function melde(ok: boolean): void {
  const vorher = netz()
  fehlschlaege = ok ? 0 : fehlschlaege + 1
  if (netz() !== vorher) ruf()
}
export const netz = (): Netz => (!navigator.onLine ? 'offline' : fehlschlaege > 1 ? 'server' : '')

export const useNetz = (): Netz => useSyncExternalStore((h) => {
  // zurück im Netz fängt die Zählung neu an
  const wieder = () => { fehlschlaege = 0; h() }
  hoerer.add(h); addEventListener('online', wieder); addEventListener('offline', h)
  return () => { hoerer.delete(h); removeEventListener('online', wieder); removeEventListener('offline', h) }
}, netz)
