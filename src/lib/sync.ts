import { useEffect, useRef, useState } from 'react'
import { flush, pending } from './outbox'
import { gemerkterNutzer } from './sitzung'
import { sendPost } from './queries/posts'
import { supabase } from './supabase'

export const DROPPED_KEY = 'fitnessbuch.dropped'
/** Fotos von jemandem, der sich auf diesem Handy abgemeldet hat, warten auf ihn; '' = gerade niemand angemeldet */
const ich = () => gemerkterNutzer()?.id ?? ''
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

/** Wartende Posts senden; dauerhaft abgelehnte werden gemeldet und gemerkt. */
export async function sendPending(): Promise<void> {
  await flush(sendPost, (p, e) => {
    localStorage.setItem(DROPPED_KEY, e.message)
    void Promise.resolve(supabase.from('error_log').insert({ message: `Post verworfen: ${e.message}`, url: location.href, user_agent: navigator.userAgent, stack: p.clientId })).catch(() => {})
  }, ich)
  notify()
}

// Nach einem Fehlschlag wartet Supabase eine Minute, bis es die Sitzung wieder erneuert. Ist das Netz zurück oder die App
// wieder offen, soll es sofort gehen. Das Feld ist intern: gibt es das einmal nicht mehr, dauert es nur wieder länger.
const sitzungGleichNochmal = () => { (supabase.auth as unknown as { lastRefreshFailure: unknown }).lastRefreshFailure = null }

export function startSync(): void {
  const run = () => { sitzungGleichNochmal(); void sendPending() }
  window.addEventListener('online', run)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run() })
  setInterval(async () => { if ((await pending(ich())).length) run() }, 60_000)
  run()
}

/** Wartende Posts; beim normalen Hochladen meldet es sich nicht, erst nach zehn Sekunden oder ohne Netz. */
export function useOutboxStatus() {
  const [count, setCount] = useState(0), seit = useRef(0)
  const [dropped, setDropped] = useState<string | null>(localStorage.getItem(DROPPED_KEY))
  useEffect(() => {
    const refresh = async () => {
      const n = (await pending(ich())).length
      if (!n) seit.current = 0
      else seit.current ||= Date.now()
      setCount(!navigator.onLine || Date.now() - seit.current > 10_000 ? n : 0)
      setDropped(localStorage.getItem(DROPPED_KEY))
    }
    listeners.add(refresh)
    void refresh()
    const t = setInterval(refresh, 5000)
    return () => { listeners.delete(refresh); clearInterval(t) }
  }, [])
  const dismiss = () => { localStorage.removeItem(DROPPED_KEY); setDropped(null) }
  return { count, dropped, dismiss }
}
