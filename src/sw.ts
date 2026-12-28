/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from 'workbox-precaching'
import { NavigationRoute, registerRoute } from 'workbox-routing'

declare const self: ServiceWorkerGlobalScope

cleanupOutdatedCaches()
precacheAndRoute(self.__WB_MANIFEST)
// jede Unterseite ist dieselbe App, auch ohne Netz
registerRoute(new NavigationRoute(createHandlerBoundToURL('/index.html')))
self.addEventListener('install', () => { void self.skipWaiting() })
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

self.addEventListener('push', (event) => {
  const data = (() => { try { return event.data?.json() } catch { return null } })() ?? { title: 'Proof', body: event.data?.text() ?? '' }
  event.waitUntil(self.registration.showNotification(data.title, { body: data.body, icon: '/icons/proof-192.png', badge: '/icons/zeichen-96.png', data: { url: data.url ?? '/' } }))
  // heute ist noch ein Training offen: rote 1 am App-Symbol, die App nimmt sie wieder weg
  if (data.offen) event.waitUntil(navigator.setAppBadge?.(1)?.catch(() => {}))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const url = (event.notification.data as { url?: string })?.url ?? '/'
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const existing = all.find((c) => 'focus' in c)
    // offene App: hinspringen ohne neu zu laden (Rahmen.tsx hört zu)
    if (existing) { await (existing as WindowClient).focus(); existing.postMessage({ geh: url }); return }
    await self.clients.openWindow(url)
  })())
})
