import type { Session, User } from '@supabase/supabase-js'
import { melde } from './netz'

export const SUPABASE_URL: string = import.meta.env.VITE_SUPABASE_URL ?? 'http://127.0.0.1:54321'
export const SUPABASE_KEY: string = import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'missing-key'
/** Hier merkt sich Supabase die Anmeldung; derselbe Name wie von selbst, sonst wären alle abgemeldet. */
export const SITZUNG = `sb-${new URL(SUPABASE_URL).hostname.split('.')[0]}-auth-token`

/**
 * Wer auf diesem Gerät angemeldet ist, auch wenn die Sitzung ohne Netz gerade nicht erneuert werden kann:
 * Supabase meldet dann "keine Sitzung", löscht sie aber erst, wenn sie wirklich ungültig ist.
 */
export function gemerkterNutzer(): User | null {
  try {
    const s = JSON.parse(localStorage.getItem(SITZUNG) ?? 'null') as Session | null
    return s?.refresh_token && s.user?.id ? s.user : null
  } catch { return null }
}

/**
 * Solange jemand angemeldet ist, geht keine Anfrage ohne Namen raus. Kommt das Netz zurück, bevor die Sitzung erneuert ist,
 * gäbe es sonst leere Antworten, und die sehen aus wie ein neues Konto ohne Plan.
 */
export const holeMitNamen: typeof fetch = (input, init) => {
  const wer = new Headers(init?.headers).get('Authorization'), adresse = input instanceof Request ? input.url : String(input)
  if ((!wer || wer === `Bearer ${SUPABASE_KEY}`) && !adresse.includes('/auth/v1/') && gemerkterNutzer()) return Promise.reject(new TypeError('Failed to fetch'))
  // Hängt das Netz, ohne abzubrechen, käme sonst nie eine Antwort: Fotos dürfen länger dauern, alles andere nicht
  const ende = AbortSignal.timeout?.(adresse.includes('/storage/v1/object/photos/') ? 90_000 : 20_000)
  return fetch(input, { ...init, signal: init?.signal ?? ende }).then(
    (r) => { melde(r.status < 500); return r },
    (e: Error) => { if (e.name !== 'AbortError') melde(false); throw e },
  )
}
