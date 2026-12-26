import { useSyncExternalStore } from 'react'

/** Aussehen: Hell, Dunkel oder wie das Handy. Bleibt auf dem Gerät. */
export type Licht = 'auto' | 'hell' | 'dunkel'
const KEY = 'proof.licht'
const hoerer = new Set<() => void>()
const system = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches

export const ruhig = () => typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
export function licht(): Licht {
  const v = localStorage.getItem(KEY)
  return v === 'hell' || v === 'dunkel' ? v : 'auto'
}
export const istDunkel = () => { const l = licht(); return l === 'auto' ? system() : l === 'dunkel' }

function anwenden() {
  document.documentElement.classList.toggle('dunkel', istDunkel())
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', istDunkel() ? '#101114' : '#ffffff')
  hoerer.forEach((h) => h())
}
export function setzeLicht(l: Licht) { localStorage.setItem(KEY, l); anwenden() }

let artNr = 0
/** Wechsel mit Übergang; jedes Mal eine andere Art (siehe app.css, "Wechsel ohne den Regler"). */
export function wechsleLicht(l: Licht, walze?: () => string) {
  const d = l === 'auto' ? system() : l === 'dunkel'
  if (d === istDunkel() || !document.startViewTransition || ruhig()) return setzeLicht(l)
  const h = document.documentElement, b = (document.querySelector('.phone') ?? h).getBoundingClientRect()
  const arten = innerWidth <= 480 && walze ? ['horizont', 'walze', 'lamellen'] : ['horizont', 'lamellen']
  const art = arten[artNr++ % arten.length], k = d ? 'wirdDunkel' : 'wirdHell'
  // Kreis mit Mitte knapp unter dem Handy: sein Rand ist der Horizont
  const tief = b.height * 0.18
  h.style.setProperty('--vx', `${b.left + b.width / 2}px`)
  h.style.setProperty('--vu', `${b.bottom + tief}px`)
  h.style.setProperty('--vd', `${Math.ceil((2 * Math.hypot(b.width / 2, b.height + tief)) / 0.76)}px`)
  h.classList.add(k, art)
  let w: HTMLElement | null = null
  void document.startViewTransition(() => {
    if (art === 'walze' && walze) { w = document.createElement('div'); w.id = 'walze'; w.className = 'on'; w.innerHTML = walze(); document.body.append(w) }
    setzeLicht(l)
  }).finished.finally(() => { h.classList.remove(k, art); w?.remove() })
}

export function starteThema() {
  anwenden()
  window.matchMedia?.('(prefers-color-scheme: dark)').addEventListener('change', () => { if (licht() === 'auto') anwenden() })
}
const abo = (h: () => void) => { hoerer.add(h); return () => { hoerer.delete(h) } }
export const useLicht = () => useSyncExternalStore(abo, licht)
export const useDunkel = () => useSyncExternalStore(abo, istDunkel)
