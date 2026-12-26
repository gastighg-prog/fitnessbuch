import { ruhig } from '../lib/thema'

/* ---------- Wischen ----------
   Quer zwischen den vier Bereichen, und nach rechts zurück aus Einstellungen, Coach und Foto.
   Was selbst quer scrollt (Tage, Club-Karten), behält den Finger, bis es am Ende ist. */
export const BEREICHE = [
  { id: 'home', pfad: '/' }, { id: 'plan', pfad: '/plan' }, { id: 'club', pfad: '/gruppen' }, { id: 'konto', pfad: '/account' },
] as const
export type Bereich = (typeof BEREICHE)[number]['id']

export interface Zug { zieh: (dx: number, dy: number) => void; los: (dx: number, tempo: number, dy: number) => void }
interface Seite { el: HTMLElement; zu: (() => void) | null }

const seiten: Seite[] = []
/** Ganze Seite über den Bereichen anmelden; zu = null heißt: nicht wegwischen (Training, Kamera). */
export function meldeSeite(el: HTMLElement, zu: (() => void) | null): () => void {
  const s = { el, zu }
  seiten.push(s)
  return () => { const i = seiten.indexOf(s); if (i >= 0) seiten.splice(i, 1) }
}
let foto: (() => Zug) | null = null
export const meldeFoto = (z: (() => Zug) | null) => { foto = z }

const KURVE = 'cubic-bezier(.32,.72,0,1)', WEG: KeyframeAnimationOptions = { easing: KURVE, fill: 'forwards' }
const dauer = (rest: number, v: number) => (ruhig() ? 1 : Math.max(160, Math.min(360, rest / Math.max(Math.abs(v), 0.9))))
export const tippe = (b: Element | null | undefined) => { if (!b) return; b.classList.remove('tipp'); void (b as HTMLElement).offsetWidth; b.classList.add('tipp') }

const lauf = new WeakMap<HTMLElement, number>()
export const halt = (b: HTMLElement) => cancelAnimationFrame(lauf.get(b) ?? 0)
/** Band der Tage anfahren; v ist das Tempo beim Loslassen. */
export function gleite(b: HTMLElement, d: number, v = 0) {
  const ziel = Math.max(0, Math.min(6, d)) * b.clientWidth, von = b.scrollLeft, weg = ziel - von
  const ms = ruhig() ? 0 : v ? dauer(Math.abs(weg), v) : 380, t0 = performance.now()
  halt(b)
  const f = (t: number) => {
    const x = ms ? Math.max(0, Math.min(1, (t - t0) / ms)) : 1
    b.scrollLeft = von + weg * (1 - (1 - x) ** 4)
    if (x < 1) lauf.set(b, requestAnimationFrame(f))
  }
  f(t0)
}

/** Hängt die Wischgesten an die Fläche; geheZu wechselt den Bereich. */
export function starteWischen(phone: HTMLElement, geheZu: (b: Bereich) => void): () => void {
  const $ = (id: string) => phone.querySelector<HTMLElement>('#' + id)
  let g: { x: number; y: number; lx: number; t: number; v: number; d: number; dy: number; x0: number; y0: number; art: Zug | null; maus: boolean; z: Element; aus?: boolean } | null = null
  let schluss: (() => void) | null = null, keinKlick = false
  const aktiv = () => BEREICHE.find((b) => $(b.id)?.classList.contains('on'))?.id ?? 'home'
  const knopf = (b: Bereich) => phone.querySelector<HTMLElement>(`.nav>[data-v=${b}]`)
  const mark = () => phone.querySelector<HTMLElement>('.nav .mark')!
  const ruhe = () => { void phone.offsetWidth; requestAnimationFrame(() => { if (!schluss && !g?.art) phone.classList.remove('zieht') }) }
  const wartet = (an: Animation) => { const s = schluss; an.finished.then(() => { if (schluss === s) s?.() }, () => {}) }

  function reihe(dx: number): Zug {
    const von = aktiv(), i = BEREICHE.findIndex((b) => b.id === von), W = phone.clientWidth, r = dx < 0 ? 1 : -1, n = BEREICHE[i + r]?.id
    const a = $(von)!, b = n ? $(n) : null, m0 = (knopf(von)?.offsetLeft ?? 7) - 7, m1 = n ? (knopf(n)?.offsetLeft ?? 7) - 7 : m0
    const setz = (x: number) => {
      a.style.transform = `translateX(${x}px)`
      if (b) b.style.transform = `translateX(${x + r * W}px)`
      mark().style.transform = `translateX(${m0 + (m1 - m0) * Math.min(1, Math.abs(x) / W)}px)`
    }
    phone.classList.add('zieht')
    if (b) { b.style.visibility = 'visible'; b.style.opacity = '1' }
    phone.querySelector('.nav')?.classList.remove('klein')
    // über den Rand hinaus nur zäh, zurück über den Start hinweg gar nicht
    const x = (d: number) => (!b ? d * 0.22 : r > 0 ? Math.max(-W, Math.min(0, d)) : Math.min(W, Math.max(0, d)))
    return {
      zieh: (d) => setz(x(d)),
      los(d, v) {
        const q = x(d), weiter = !!b && (Math.abs(q) > W * 0.36 || v * -r > 0.35), ziel = weiter ? -r * W : 0, o = { ...WEG, duration: dauer(Math.abs(ziel - q), v) }
        const an = [a.animate([{ transform: `translateX(${q}px)` }, { transform: `translateX(${ziel}px)` }], o)]
        if (b) an.push(b.animate([{ transform: `translateX(${q + r * W}px)` }, { transform: `translateX(${ziel + r * W}px)` }], o))
        an.push(mark().animate([{ transform: mark().style.transform }, { transform: `translateX(${weiter ? m1 : m0}px)` }], o))
        schluss = () => {
          schluss = null
          if (weiter && n) {
            // sofort umschalten; React zieht mit demselben Ergebnis nach
            for (const s of BEREICHE) $(s.id)?.classList.toggle('on', s.id === n)
            geheZu(n); tippe(knopf(n))
          }
          mark().style.transform = `translateX(${weiter ? m1 : m0}px)`
          for (const e of [a, b]) if (e) { e.style.transform = ''; e.style.visibility = ''; e.style.opacity = '' }
          for (const y of an) y.cancel()
          ruhe()
        }
        wartet(an[0])
      },
    }
  }

  function zurueck(s: Seite & { zu: () => void }): Zug {
    const W = phone.clientWidth, e = s.el, vor = seiten[seiten.indexOf(s) - 1], hinten = vor?.el ?? $(aktiv())
    const setz = (x: number) => {
      e.style.transform = `translateX(${x}px)`
      if (hinten) { hinten.style.transform = `translateX(${(x / W - 1) * W * 0.24}px)`; hinten.style.filter = `brightness(${0.6 + (0.4 * x) / W})` }
    }
    phone.classList.add('zieht')
    return {
      zieh: (d) => setz(Math.max(0, d)),
      los(d, v) {
        const q = Math.max(0, d), weiter = q > W * 0.33 || v > 0.35, ziel = weiter ? W : 0, o = { ...WEG, duration: dauer(Math.abs(ziel - q), v) }
        const an = [e.animate([{ transform: `translateX(${q}px)` }, { transform: `translateX(${ziel}px)` }], o)]
        if (hinten) {
          an.push(hinten.animate([{ transform: hinten.style.transform || 'none', filter: hinten.style.filter || 'none' },
            weiter ? { transform: 'none', filter: 'none' } : { transform: `translateX(${-0.24 * W}px)`, filter: 'brightness(.6)' }], o))
        }
        schluss = () => {
          schluss = null
          if (weiter) { e.classList.remove('on'); s.zu() }
          e.style.transform = ''
          if (hinten) { hinten.style.transform = ''; hinten.style.filter = '' }
          for (const y of an) y.cancel()
          ruhe()
        }
        wartet(an[0])
      },
    }
  }

  function wahl(dx: number, dy: number, t: Element): Zug | null {
    const quer = Math.abs(dx) > Math.abs(dy) * 1.25
    if (foto) return t.closest('button') ? null : foto()
    if (!quer || phone.querySelector('.blatt.on,.navm.on')) return null
    const oben = seiten.at(-1)
    if (oben) return oben.zu && dx > 0 ? zurueck(oben as Seite & { zu: () => void }) : null
    const hier = $(aktiv())!, band = t.closest<HTMLElement>('#buBand')
    if (band) {
      const W = band.clientWidth, tag = Math.round(band.scrollLeft / W)
      if (dx < 0 ? tag < 6 : tag > 0) {
        halt(band)
        const x0 = band.scrollLeft
        return { zieh: (d) => { band.scrollLeft = x0 - d }, los: (d, v) => gleite(band, Math.max(tag - 1, Math.min(tag + 1, Math.round((x0 - d - v * 160) / W))), v) }
      }
    }
    for (let p: Element | null = t; p && p !== hier; p = p.parentElement) {
      if (p.scrollWidth > p.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(p).overflowX) && (dx < 0 ? p.scrollLeft + p.clientWidth < p.scrollWidth - 4 : p.scrollLeft > 4)) {
        if (!g?.maus) return null
        const s = p as HTMLElement, x0 = s.scrollLeft
        s.style.scrollSnapType = 'none'
        return { zieh: (d) => { s.scrollLeft = x0 - d }, los: (d, v) => { s.scrollTo({ left: x0 - d - v * 160, behavior: 'smooth' }); setTimeout(() => { s.style.scrollSnapType = '' }, 450) } }
      }
    }
    return reihe(dx)
  }

  function anfang(e: TouchEvent | PointerEvent) {
    const touch = 'touches' in e
    if (touch ? e.touches.length > 1 : e.button || e.pointerType !== 'mouse') { g = null; return }
    const z = e.target as Element
    if (z.closest('.regler,.griff,.finst,input,textarea,select,.nav,.bogen')) return
    schluss?.()
    const p = touch ? e.touches[0] : e
    g = { x: p.clientX, y: p.clientY, lx: p.clientX, t: e.timeStamp, v: 0, d: 0, dy: 0, x0: 0, y0: 0, art: null, maus: !touch, z }
  }
  function mitte(e: TouchEvent | PointerEvent) {
    if (!g || g.aus) return
    const p = 'touches' in e ? e.touches[0] : e, d = p.clientX - g.x, dy = p.clientY - g.y
    if (!g.art) {
      if (Math.hypot(d, dy) < 9) return
      g.art = wahl(d, dy, g.z)
      if (!g.art) { g.aus = true; return }
      g.x0 = d; g.y0 = dy
    }
    if (e.cancelable) e.preventDefault()
    const dt = Math.max(1, e.timeStamp - g.t)
    g.v = 0.55 * g.v + (0.45 * (p.clientX - g.lx)) / dt
    g.lx = p.clientX; g.t = e.timeStamp; g.d = d - g.x0; g.dy = dy - g.y0
    g.art.zieh(g.d, g.dy)
  }
  function ende(e: Event) {
    if (!g) return
    const q = g; g = null
    if (!q.art) return
    q.art.los(q.d, e.timeStamp - q.t > 90 ? 0 : q.v, q.dy)
    keinKlick = true; setTimeout(() => { keinKlick = false }, 60)
  }
  const ab = new AbortController(), o = { signal: ab.signal }
  phone.addEventListener('touchstart', anfang, { ...o, passive: true })
  phone.addEventListener('touchmove', mitte, { ...o, passive: false })
  phone.addEventListener('touchend', ende, o)
  phone.addEventListener('touchcancel', ende, o)
  phone.addEventListener('pointerdown', anfang, o)
  window.addEventListener('pointermove', (e: PointerEvent) => { if (e.pointerType === 'mouse') mitte(e) }, o)
  window.addEventListener('pointerup', (e: PointerEvent) => { if (e.pointerType === 'mouse') ende(e) }, o)
  phone.addEventListener('dragstart', (e) => e.preventDefault(), o)
  phone.addEventListener('click', (e) => { if (keinKlick) { e.stopPropagation(); e.preventDefault() } }, { ...o, capture: true })
  // lang gedrücktes Icon: der Klick danach zählt nicht
  phone.addEventListener('langgedrueckt', () => { keinKlick = true; window.addEventListener('pointerup', () => setTimeout(() => { keinKlick = false }, 60), { once: true }) }, o)
  return () => ab.abort()
}
