import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

export function urlBase64ToUint8Array(base64: string): Uint8Array {
  const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  const raw = atob(padded)
  return Uint8Array.from(raw, (c) => c.charCodeAt(0))
}

type Status = 'unsupported' | 'denied' | 'off' | 'on'

export function usePush(userId: string | undefined) {
  const supported = typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
  const [status, setStatus] = useState<Status>(supported ? 'off' : 'unsupported')

  useEffect(() => {
    if (!supported) return
    if (Notification.permission === 'denied') { setStatus('denied'); return }
    navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()).then((sub) => setStatus(sub ? 'on' : 'off'))
  }, [supported])

  const subscribe = useCallback(async () => {
    if (!supported || !userId) return
    const perm = await Notification.requestPermission()
    if (perm !== 'granted') { setStatus('denied'); return }
    const reg = await navigator.serviceWorker.ready
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(import.meta.env.VITE_VAPID_PUBLIC_KEY) as BufferSource,
    })
    const json = sub.toJSON()
    const { error } = await supabase.from('push_subscriptions').upsert(
      { user_id: userId, endpoint: sub.endpoint, p256dh: json.keys!.p256dh, auth: json.keys!.auth },
      { onConflict: 'endpoint' },
    )
    if (!error) setStatus('on')
  }, [supported, userId])

  return { status, subscribe }
}

export async function setNotifyPosts(userId: string, on: boolean) {
  await supabase.from('push_subscriptions').update({ notify_posts: on }).eq('user_id', userId)
}

export async function nudge(toUserId: string): Promise<'ok' | 'already' | 'error'> {
  const { error } = await supabase.functions.invoke('nudge', { body: { toUserId } })
  if (!error) return 'ok'
  const status = (error as { context?: { status?: number } }).context?.status
  return status === 429 ? 'already' : 'error'
}
