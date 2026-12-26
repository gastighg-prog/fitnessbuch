import { useEffect, useRef } from 'react'
import { dauerText } from '../../shared/training/planer.ts'
import { ruhig } from '../lib/thema'

export interface RadArt {
  min: number; max: number; step?: number; px: number; halb?: number
  marken: Record<number, string>; name: string
  zahl: (v: number) => string | number; wort: (v: number) => string; text: (v: number) => string
}

const neu = <T extends keyof HTMLElementTagNameMap>(t: T, c = '', x?: string): HTMLElementTagNameMap[T] => {
  const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e
}

/** Skala als Rad unter fester Nadel: ziehen, schubsen, antippen oder Pfeiltasten. setze(wert, ruht) meldet jeden Schritt und am Ende den Stillstand. */
function regler(box: HTMLElement, { min, max, step = 1, px, halb, marken, zahl, wort, text, name }: RadArt, wert: number, setze: (v: number, ruht: boolean) => void) {
  const ruhe = ruhig(), ende = (max - min) / step, grenze = (k: number) => Math.max(0, Math.min(ende, k))
  const f = neu('input'), z = neu('div', 'zahl'), w = neu('div', 'wort'), rad = neu('div', 'rad'), nadel = neu('div', 'nadel')
  Object.assign(f, { type: 'range', min: String(min), max: String(max), step: String(step), value: String(wert) }); f.setAttribute('aria-label', name)
  for (const e of [z, w, rad]) e.setAttribute('aria-hidden', 'true')
  const teile = Array.from({ length: ende + 1 }, (_, k): [number, HTMLElement] => { const v = min + k * step; return [k, neu('i', v in marken ? 'gross' : halb && v % halb === 0 ? 'halb' : '')] })
  const namen = Object.entries(marken).map(([v, t]): [number, HTMLElement] => [(+v - min) / step, neu('span', '', t)])
  rad.append(...teile.map((t) => t[1]), ...namen.map((t) => t[1])); box.replaceChildren(f, z, w, rad, nadel)
  let ort = (wert - min) / step, tempo = 0, ziel: number | null = null, k = -1, lief = 0
  let zug: { x: number; t: number; weit: number; lief: boolean } | null = null
  // Ziffern rollen einzeln, die alte läuft unscharf hinaus
  const ziffern = (s: string, hoch: boolean) => {
    while (z.children.length < s.length) z.prepend(neu('span', 'stelle'))
    while (z.children.length > s.length) z.firstChild!.remove();
    [...s].forEach((c, i) => {
      const e = z.children[i], alt = e.lastElementChild; if (alt?.textContent === c) return
      while (e.children.length > 1) e.firstChild!.remove()
      const b = neu('b', '', c); e.append(b)
      if (!alt || ruhe || !alt.animate) return alt?.remove()
      const weg = { transform: `translateY(${hoch ? -60 : 60}%)`, filter: 'blur(7px)', opacity: 0 }, her = { ...weg, transform: `translateY(${hoch ? 60 : -60}%)` }
      alt.animate([{}, weg], { duration: 190, easing: 'ease-out', fill: 'forwards' }).onfinish = () => alt.remove()
      b.animate([her, {}], { duration: 280, easing: 'cubic-bezier(.23,1,.32,1)' })
    })
  }
  const deck = (e: HTMLElement) => (e.className === 'gross' ? 1 : e.className === 'halb' ? 0.6 : 0.42)
  const male = () => {
    const r = rad.clientWidth / 2
    if (r) for (const [q, e] of [...teile, ...namen]) {
      const a = ((q - ort) * px) / r, c = Math.cos(a), da = Math.abs(a) < 1.5
      e.style.opacity = String(da ? c ** 1.4 * (e.tagName === 'I' ? deck(e) : 1) : 0)
      if (da) e.style.transform = `translateX(${r * Math.sin(a)}px) scaleX(${Math.max(c, 0.3)})`
    }
    const n = Math.round(grenze(ort)); if (n === k) return
    const v = min + n * step, erst = k < 0
    ziffern(String(zahl(v)), n > k); k = n; w.textContent = wort(v); f.value = String(v); f.setAttribute('aria-valuetext', text(v))
    for (const [q, e] of namen) e.className = q === n ? 'hier' : ''
    if (!erst) { navigator.vibrate?.(4); setze(v, false) }
  }
  // Feder zum Ziel, der Schwung vom Loslassen bleibt erhalten
  const lauf = (t: number) => {
    if (ziel == null || !box.contains(rad)) { lief = 0; return }
    const d = Math.min((t - lief) / 1000, 0.032); lief = t; tempo += ((ziel - ort) * 95 - tempo * 19.5) * d; ort += tempo * d
    if (ruhe || (Math.abs(ziel - ort) < 0.004 && Math.abs(tempo) < 0.05)) { ort = ziel; ziel = null; tempo = 0; lief = 0; male(); setze(min + k * step, true); return }
    male(); requestAnimationFrame(lauf)
  }
  const hin = (n: number) => { ziel = grenze(Math.round(n)); if (!lief) { lief = performance.now(); requestAnimationFrame(lauf) } }
  f.oninput = () => hin((+f.value - min) / step)
  box.onpointerdown = (e) => { if (e.button) return; box.setPointerCapture(e.pointerId); zug = { x: e.clientX, t: e.timeStamp, weit: 0, lief: Math.abs(tempo) > 2 }; ziel = null; tempo = 0 }
  box.onpointermove = (e) => {
    if (!zug) return
    const d = (e.clientX - zug.x) / px, dt = Math.max(e.timeStamp - zug.t, 1) / 1000; zug.weit += Math.abs(d * px)
    ort -= ort < 0 || ort > ende ? d * 0.3 : d; tempo = 0.65 * tempo - (0.35 * d) / dt; Object.assign(zug, { x: e.clientX, t: e.timeStamp }); male()
  }
  box.onpointerup = (e) => {
    if (!zug) return
    const q = zug, r = rad.getBoundingClientRect(); zug = null; if (e.timeStamp - q.t > 80) tempo = 0
    if (q.weit < 5 && !q.lief) { const a = ((e.clientX - r.left) / r.width) * 2 - 1; tempo = 0; hin(ort + (Math.asin(Math.max(-1, Math.min(1, a))) * r.width) / 2 / px); return }
    tempo = Math.max(-120, Math.min(120, tempo)); hin(ort + tempo * 0.12)
  }
  box.onpointercancel = () => { if (zug) { zug = null; tempo = 0; hin(ort) } }
  const beob = typeof ResizeObserver === 'function' ? new ResizeObserver(male) : null
  beob?.observe(rad); male()
  return () => { beob?.disconnect(); ziel = null; box.replaceChildren() }
}

/** art muss außerhalb der Komponente stehen oder gemerkt sein, sonst baut sich das Rad neu auf. */
export function Rad({ art, wert, onWert, onRuhe, id }: { art: RadArt; wert: number; onWert?: (v: number) => void; onRuhe?: (v: number) => void; id?: string }) {
  const box = useRef<HTMLDivElement>(null), start = useRef(wert), melde = useRef({ onWert, onRuhe }), zuletzt = useRef(wert)
  melde.current = { onWert, onRuhe }
  if (wert !== zuletzt.current) { zuletzt.current = wert; start.current = wert }
  // Kommt der Wert von außen (nicht vom Drehen), wird das Rad neu gestellt
  const gestellt = useRef<number | null>(null), schluessel = gestellt.current === wert ? 'selbst' : `von außen ${wert}`
  const alt = useRef(schluessel), neuStellen = useRef(0)
  if (schluessel !== 'selbst' && schluessel !== alt.current) { alt.current = schluessel; neuStellen.current++ }
  const n = neuStellen.current
  useEffect(() => regler(box.current!, art, start.current, (v, ruht) => { gestellt.current = v; alt.current = `von außen ${v}`; melde.current.onWert?.(v); if (ruht) melde.current.onRuhe?.(v) }), [art, n])
  return <div className="regler" id={id} ref={box} />
}

export const ZEIT_RAD: RadArt = {
  min: 30, max: 180, step: 5, px: 12, halb: 15, marken: { 30: '30 Min.', 60: '1 Std.', 90: '1½', 120: '2 Std.', 150: '2½', 180: '3 Std.' }, name: 'Zeit pro Training',
  zahl: (v) => (v < 60 ? v : `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`), wort: (v) => (v < 60 ? 'Minuten' : v > 60 ? 'Stunden' : 'Stunde'), text: dauerText,
}
