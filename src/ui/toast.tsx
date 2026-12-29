import { useSyncExternalStore } from 'react'

interface Stand { text: string; knopf?: string; tun?: () => void; an: boolean }
let stand: Stand = { text: '', an: false }
let uhr = 0
const hoerer = new Set<() => void>()
const setze = (s: Stand) => { stand = s; hoerer.forEach((h) => h()) }

/** Kurze Meldung oben; mit Knopf (z. B. Rückgängig) bleibt sie länger stehen, ein langer Text auch. */
export function toast(text: string, knopf?: string, tun?: () => void) {
  setze({ text, knopf, tun, an: true })
  clearTimeout(uhr)
  uhr = window.setTimeout(() => setze({ ...stand, an: false }), knopf ? 5000 : Math.max(2600, text.length * 45))
}

export function ToastEbene() {
  const s = useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h) } }, () => stand)
  return (
    <div className={`toast${s.an ? ' on' : ''}`} role="status">
      {s.text}
      {s.knopf && <button onClick={() => { setze({ ...s, an: false }); s.tun?.() }}>{s.knopf}</button>}
    </div>
  )
}
