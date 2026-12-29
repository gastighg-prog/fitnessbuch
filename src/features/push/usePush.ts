import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

/** Beim Abmelden: Dieses Handy bekommt keine Mitteilungen mehr. Ohne Netz höchstens zwei Sekunden, dann räumt der Server beim nächsten Mal auf. */
export async function schalteAus(): Promise<void> {
  const aus = async () => {
    const sub = await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription()
    if (!sub) return
    await Promise.allSettled([supabase.from('push_subscriptions').delete().eq('endpoint', sub.endpoint), sub.unsubscribe()])
  }
  await Promise.race([aus().catch(() => {}), new Promise((r) => setTimeout(r, 2000))])
}

type Status = 'unsupported' | 'denied' | 'off' | 'on'

/** Öffentlicher Schlüssel des Servers; er steht in den App-Einstellungen, sobald die Mitteilungen eingerichtet sind. */
async function schluessel(): Promise<string> {
  const { data } = await supabase.from('app_settings').select('value').eq('key', 'vapid_public_key').maybeSingle()
  return typeof data?.value === 'string' ? data.value : ''
}

export function usePush(userId: string | undefined) {
  const supported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  const [status, setStatus] = useState<Status>(supported ? 'off' : 'unsupported')
  const [posts, setPostsLokal] = useState(true)
  // erst wenn das feststeht, darf die App von sich aus fragen; ohne Netz bleibt es offen
  const [geprueft, setGeprueft] = useState(false)

  useEffect(() => {
    if (!supported) return
    if (Notification.permission === 'denied') { setStatus('denied'); return }
    void navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then(async (sub) => {
      if (!sub) return setGeprueft(true)
      const { data, error } = await supabase.from('push_subscriptions').select('notify_posts').eq('endpoint', sub.endpoint).maybeSingle()
      // am Handy an, auf dem Server aber unbekannt (anderes Konto): neu einschalten lassen
      if (data) { setStatus('on'); setPostsLokal(data.notify_posts) }
      setGeprueft(!error)
    }).catch(() => {})
  }, [supported])

  const subscribe = useCallback(async (): Promise<boolean> => {
    if (!supported || !userId) return false
    // erst fragen: das iPhone erlaubt die Frage nur direkt nach dem Tippen
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') { if (perm === 'denied') setStatus('denied'); return false }
    try {
      const key = await schluessel()
      if (!key) return false
      const reg = await navigator.serviceWorker.ready
      const alt = await reg.pushManager.getSubscription()
      if (alt) await alt.unsubscribe()
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) as BufferSource })
      const json = sub.toJSON()
      const { error } = await supabase.from('push_subscriptions').upsert(
        { user_id: userId, endpoint: sub.endpoint, p256dh: json.keys!.p256dh, auth: json.keys!.auth },
        { onConflict: 'endpoint' },
      )
      if (error) return false
      setStatus('on')
      return true
    } catch { return false }
  }, [supported, userId])

  const setPosts = useCallback(async (on: boolean) => {
    setPostsLokal(on)
    if (userId) await supabase.from('push_subscriptions').update({ notify_posts: on }).eq('user_id', userId)
  }, [userId])

  return { status, geprueft, subscribe, posts, setPosts }
}

export async function nudge(toUserId: string): Promise<'ok' | 'already' | 'error'> {
  const { error } = await supabase.functions.invoke('mitteilungen', { body: { art: 'anstupsen', toUserId } })
  if (!error) return 'ok'
  const status = (error as { context?: { status?: number } }).context?.status
  return status === 429 ? 'already' : 'error'
}
