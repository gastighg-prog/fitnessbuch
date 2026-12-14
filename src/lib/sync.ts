import { useEffect, useState } from 'react'
import { flush, pending } from './outbox'
import { sendPost } from './queries/posts'
import { supabase } from './supabase'

const DROPPED_KEY = 'fitnessbuch.dropped'
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())

/** Wartende Posts senden; dauerhaft abgelehnte werden gemeldet und gemerkt. */
export async function sendPending(): Promise<void> {
  await flush(sendPost, (p, e) => {
    localStorage.setItem(DROPPED_KEY, e.message)
    void Promise.resolve(supabase.from('error_log').insert({ message: `Post verworfen: ${e.message}`, url: location.href, user_agent: navigator.userAgent, stack: p.clientId })).catch(() => {})
  })
  notify()
}

export function startSync(): void {
  const run = () => void sendPending()
  window.addEventListener('online', run)
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run() })
  setInterval(async () => { if ((await pending()).length) run() }, 60_000)
  run()
}

export function useOutboxStatus() {
  const [count, setCount] = useState(0)
  const [dropped, setDropped] = useState<string | null>(localStorage.getItem(DROPPED_KEY))
  useEffect(() => {
    const refresh = async () => {
      setCount((await pending()).length)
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
