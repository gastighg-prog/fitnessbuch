import { ruhig } from '../lib/thema'

export const KURVE = 'cubic-bezier(.32,.72,0,1)'

/** Tempo in px je ms, geglättet; wer vor dem Loslassen kurz stehen bleibt, hat keins mehr. */
function messer(wo: number, wann: number) {
  let v = 0
  return {
    weiter(w: number, t: number) { v = 0.55 * v + (0.45 * (w - wo)) / Math.max(1, t - wann); wo = w; wann = t },
    los: (t: number) => (t - wann > 90 ? 0 : v),
  }
}

/** Blatt von unten am Finger: runterziehen schließt es, nach oben gibt es nur zäh nach. Erst wenn der Inhalt ganz oben steht, sonst wird gescrollt. */
export function ziehZu(bogen: HTMLElement, grund: HTMLElement, zu: () => void): () => void {
  let g: { x: number; y: number; m: ReturnType<typeof messer>; d: number; an: boolean } | null = null
  const frei = () => { for (const e of [bogen, grund]) { e.style.transition = ''; e.style.transform = ''; e.style.opacity = '' } }
  const anfang = (e: TouchEvent) => {
    g = null
    if (e.touches.length > 1 || bogen.scrollTop > 0 || (e.target as Element).closest('.regler,.griff,.halten,input,textarea,select')) return
    const p = e.touches[0]
    g = { x: p.clientX, y: p.clientY, m: messer(p.clientY, e.timeStamp), d: 0, an: false }
  }
  const mitte = (e: TouchEvent) => {
    if (!g) return
    const p = e.touches[0], dx = p.clientX - g.x, dy = p.clientY - g.y
    if (!g.an) {
      if (Math.hypot(dx, dy) < 6) return
      if (Math.abs(dy) <= Math.abs(dx) || (dy < 0 && bogen.scrollHeight > bogen.clientHeight + 1)) { g = null; return }
      g.an = true; g.y = p.clientY
      bogen.style.transition = grund.style.transition = 'none'
      return e.preventDefault()
    }
    e.preventDefault()
    g.m.weiter(p.clientY, e.timeStamp)
    g.d = dy < 0 ? dy * 0.12 : dy
    bogen.style.transform = `translateY(${g.d}px)`
    grund.style.opacity = String(0.5 * (1 - Math.max(0, g.d) / bogen.offsetHeight))
  }
  const ende = (e: TouchEvent) => {
    const q = g; g = null
    if (!q?.an) return
    const v = q.m.los(e.timeStamp)
    if (e.type === 'touchend' && (v > 0.5 || (q.d > Math.min(160, bogen.offsetHeight * 0.35) && v > -0.2))) zu()
    // im nächsten Bild loslassen: von hier aus gleitet es zu oder zurück
    requestAnimationFrame(frei)
  }
  const ab = new AbortController(), o = { signal: ab.signal }
  bogen.addEventListener('touchstart', anfang, { ...o, passive: true })
  bogen.addEventListener('touchmove', mitte, { ...o, passive: false })
  bogen.addEventListener('touchend', ende, o)
  bogen.addEventListener('touchcancel', ende, o)
  return () => ab.abort()
}

const KNOPF = 120 // Breite von „Entfernen“ mit Abstand

/** Zeile nach links wischen, darunter liegt „Entfernen“. Ein Stück: der Knopf bleibt stehen. Weit oder mit Schwung: gleich weg. */
export function wischZeile(e: React.PointerEvent<HTMLElement>, offen: boolean, setze: (offen: boolean) => void, weg: () => void) {
  if (e.button || (e.target as Element).closest('.griff')) return
  const z = e.currentTarget, huelle = z.parentElement!, x0 = e.clientX, y0 = e.clientY, start = offen ? -KNOPF : 0, m = messer(x0, e.timeStamp), ab = new AbortController(), o = { signal: ab.signal }
  let an = false, d = start
  z.addEventListener('pointermove', (w: PointerEvent) => {
    const dx = w.clientX - x0, dy = w.clientY - y0
    if (!an) {
      if (Math.hypot(dx, dy) < 9) return
      if (Math.abs(dx) < Math.abs(dy) * 1.25) return ab.abort()
      an = true
      z.setPointerCapture(w.pointerId)
      z.style.transition = 'none'; huelle.classList.add('wischt')
    }
    m.weiter(w.clientX, w.timeStamp)
    d = start + dx
    if (d > 0) d *= 0.15
    z.style.transform = `translateX(${d}px)`
  }, o)
  const ende = (w: PointerEvent) => {
    ab.abort()
    if (!an) return
    // der Klick, der jetzt noch kommt, gehört zum Wischen
    const kein = (c: Event) => { c.stopPropagation(); c.preventDefault() }
    z.addEventListener('click', kein, { capture: true }); setTimeout(() => z.removeEventListener('click', kein, { capture: true }), 60)
    const v = m.los(w.timeStamp), ganz = w.type === 'pointerup' && d < 0 && (-d > z.offsetWidth * 0.6 || (v < -1.1 && -d > KNOPF * 0.6)), auf = !ganz && w.type === 'pointerup' && d < 0 && (v < -0.3 || (-d > KNOPF * 0.5 && v < 0.3))
    z.style.transition = ''
    z.style.transform = ganz ? 'translateX(-100%)' : auf ? `translateX(${-KNOPF}px)` : ''
    huelle.classList.toggle('wischt', auf || ganz)
    if (!ganz) return setze(auf)
    weg()
    if (!huelle.inert) { z.style.transform = ''; huelle.classList.remove('wischt') } // die letzte Zeile bleibt
  }
  z.addEventListener('pointerup', ende, o)
  z.addEventListener('pointercancel', ende, o)
}

/** Zeile zuklappen, bevor sie verschwindet, oder aufklappen, wenn sie zurückkommt. */
export async function klappe(e: Element | null | undefined, auf: boolean) {
  if (!(e instanceof HTMLElement) || !e.animate || ruhig()) return
  const zu = { height: '0px', opacity: 0 }, offen = { height: `${e.offsetHeight}px`, opacity: 1 }
  e.style.overflow = 'hidden'
  await e.animate(auf ? [zu, offen] : [offen, zu], { duration: auf ? 280 : 220, easing: KURVE, fill: auf ? 'none' : 'forwards' }).finished.catch(() => {})
  if (auf) e.style.overflow = ''
}
