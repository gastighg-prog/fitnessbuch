import { useEffect, useRef } from 'react'
import { istDunkel, licht, ruhig, setzeLicht, useDunkel, useLicht } from '../../lib/thema'
import { figurHtml } from '../../ui/Figur'
import { Kopf, Voll } from '../../ui/Voll'
import { de } from '../../i18n/de'

export function AussehenSeite() {
  return <Voll name={de.settings.aussehen} ziel="/account/einstellungen" seite="licht"><Sonne /></Voll>
}

const sanft = (p: number, a: number, b: number) => { const t = Math.max(0, Math.min(1, (p - a) / (b - a))); return t * t * (3 - 2 * t) }
const STRAHLEN = Array.from({ length: 12 }, (_, i) => { const x = Math.cos((i * Math.PI) / 6), y = Math.sin((i * Math.PI) / 6), n = i % 2 ? 58.4 : 62; return `M${x * 53} ${y * 53}L${x * n} ${y * n}` }).join('')
const systemDunkel = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme:dark)').matches

/* ---------- Aussehen: die Hantelscheibe rollt vor die Sonne ----------
   p = 0 ist hell (Scheibe rechts), p = 1 ist dunkel (Scheibe verdeckt die Sonne). Alles hängt nur an p, deshalb stimmt jede Zwischenstellung.
   Pro Bild ändern sich nur transform und opacity fertiger Ebenen, sonst ruckelt es auf dem Handy. */
function baue(A: HTMLElement) {
  const q = <T extends Element = HTMLElement>(x: string) => A.querySelector<T>(x)!
  const f = q('.finst'), sch = q('.scheibe'), fig = sch.firstElementChild as HTMLElement, [an, aus] = A.querySelectorAll<HTMLElement>('.lw em span')
  const nacht = q('.nacht'), spin = q<SVGElement>('.spin'), strahlen = q<SVGElement>('.sonne2 svg'), kern = q('.kern'), schein = q('.schein'), krone = q('.krone'), stern = q('.stern'), zeichen = q<SVGElement>('.ziel')
  const gr = sch.offsetWidth || 128
  let p = istDunkel() ? 1 : 0, weg = 1, n = -1, lauf = 0, gezogen = false, ziel = istDunkel(), zug: { x: number; p: number; lx: number; t: number; v: number } | null = null
  const messe = () => { weg = Math.max(1, f.clientWidth - sch.offsetWidth - 2 * sch.offsetLeft) }
  A.style.setProperty('--sx', `${f.offsetLeft + sch.offsetLeft + gr / 2}px`)
  A.style.setProperty('--sy', `${f.offsetTop + f.offsetHeight / 2}px`)
  function male() {
    const funke = Math.max(0, 1 - Math.abs(p - 0.955) / 0.05), da = sanft(p, 0.35, 0.72)
    // die Schriftfarbe kippt einmal, statt bei jedem Bild neu gemischt zu werden
    if (n !== +(p > 0.7)) A.style.setProperty('--n', String((n = +(p > 0.7))))
    nacht.style.opacity = String(Math.max(0.002, sanft(p, 0.48, 0.92))) // nie ganz 0: so ist die Ebene schon gezeichnet, wenn sie gebraucht wird
    sch.style.transform = `translateX(${(1 - p) * weg}px)`
    spin.style.transform = `rotate(${((-p * weg) / (gr / 2)) * 57.3}deg)`
    fig.classList.toggle('schlaf', p > 0.97); fig.classList.toggle('guckt', p > 0.04 && p <= 0.97)
    kern.style.transform = `scale(${1 + 0.42 * sanft(p, 0.55, 0.95)})`; kern.style.opacity = String(1 - sanft(p, 0.97, 1))
    schein.style.opacity = String(1 - 0.75 * sanft(p, 0.6, 0.98)); krone.style.opacity = String(sanft(p, 0.86, 0.99))
    strahlen.style.transform = `scale(${1 - 0.14 * da})`; strahlen.style.opacity = String(1 - da)
    stern.style.opacity = String(funke); stern.style.transform = `translate(${-gr * 0.47}px,${-gr * 0.17}px) scale(${0.4 + funke})`
    zeichen.style.opacity = String(0.75 * sanft(p, 0.82, 0.98))
    for (const [x, v, y] of [[an, 1 - sanft(p, 0.5, 0.72), -10], [aus, sanft(p, 0.72, 0.94), 10]] as const) { x.style.opacity = String(v); x.style.transform = `translateY(${(1 - v) * y}px)` }
  }
  // erst wenn die Scheibe liegt, wechselt der Rest der App
  function fest() {
    lauf = 0
    const d = p > 0.5
    if (p !== +d) { p = +d; male() }
    if (licht() !== 'auto' || d !== systemDunkel()) setzeLicht(d ? 'dunkel' : 'hell')
    else setzeLicht('auto')
  }
  function hin(d: boolean, los = false) {
    cancelAnimationFrame(lauf)
    messe()
    ziel = d
    const von = p, nach = +d, rest = Math.abs(nach - von)
    if (!rest || ruhig()) { p = nach; male(); return fest() }
    // Antippen: anrollen, ausrollen. Loslassen: einfach auslaufen
    const ms = los ? Math.max(260, 900 * rest) : 1350 * Math.max(0.35, rest), t0 = performance.now(), kurve = los ? (t: number) => 1 - (1 - t) ** 3 : (t: number) => t * t * t * (t * (t * 6 - 15) + 10)
    const b = (t: number) => {
      const x = Math.max(0, Math.min(1, (t - t0) / ms)), alt = p
      p = x === 1 ? nach : von + (nach - von) * kurve(x)
      if ((alt - 0.95) * (p - 0.95) < 0) navigator.vibrate?.(14)
      male()
      if (x < 1) lauf = requestAnimationFrame(b)
      else fest()
    }
    lauf = requestAnimationFrame(b)
  }
  f.onpointerdown = (e) => { if (e.button) return; messe(); gezogen = false; zug = { x: e.clientX, p, lx: e.clientX, t: e.timeStamp, v: 0 } }
  f.onpointermove = (e) => {
    if (!zug) return
    if (!gezogen) { if (Math.abs(zug.x - e.clientX) < 5) return; gezogen = true; cancelAnimationFrame(lauf); lauf = 0; zug.p = p; zug.x = e.clientX; f.setPointerCapture(e.pointerId); return }
    const alt = p, dt = Math.max(1, e.timeStamp - zug.t)
    zug.v = 0.6 * zug.v + (0.4 * (zug.lx - e.clientX)) / dt; zug.lx = e.clientX; zug.t = e.timeStamp
    p = Math.max(0, Math.min(1, zug.p + (zug.x - e.clientX) / weg))
    if ((alt - 0.95) * (p - 0.95) < 0) navigator.vibrate?.(14)
    male()
  }
  f.onpointerup = f.onpointercancel = (e) => { if (!zug) return; const z = zug; zug = null; if (!gezogen) return; const v = e.timeStamp - z.t > 90 ? 0 : z.v; hin(Math.abs(v) > 0.45 ? v > 0 : p > 0.5, true) }
  f.onclick = () => { if (gezogen) { gezogen = false; return } hin(lauf ? !ziel : p <= 0.5) }
  f.onkeydown = (e) => { const d = { ArrowLeft: true, ArrowDown: true, ArrowRight: false, ArrowUp: false }[e.key]; if (d !== undefined) { e.preventDefault(); hin(d) } }
  messe(); male()
  return {
    // das Handy selbst oder "Automatisch" hat umgestellt
    folge(d: boolean) { if (!lauf && !zug && +d !== p) hin(d) },
    ende() { zug = null; if (lauf) { cancelAnimationFrame(lauf); p = +ziel; fest() } else if (p % 1) fest() },
  }
}

function Sonne() {
  const box = useRef<HTMLDivElement>(null), regler = useRef<ReturnType<typeof baue> | null>(null), dunkel = useDunkel(), art = useLicht()
  useEffect(() => { const r = baue(box.current!); regler.current = r; return () => r.ende() }, [])
  useEffect(() => regler.current?.folge(dunkel), [dunkel])
  return (
    <div className="aus" ref={box}>
      <div className="himmel" aria-hidden="true"><div className="tag" /><div className="nacht" /></div>
      <Kopf titel={de.settings.aussehen} />
      <p className="lw" aria-hidden="true">{de.settings.licht.wort} <em><span>{de.settings.licht.an}</span><span>{de.settings.licht.aus}</span></em></p>
      <button className="finst" role="switch" aria-label={de.settings.dunklesAussehen} aria-checked={dunkel}>
        <span className="sonne2"><span className="schein" /><svg viewBox="-72 -72 144 144"><path d={STRAHLEN} /></svg><span className="kern" /><span className="krone" /></span>
        <svg className="ziel" viewBox="0 0 24 24"><circle cx="12" cy="12" r="3.4" /><path d="M12 4.6v1.8M12 17.6v1.8M4.6 12h1.8M17.6 12h1.8M6.8 6.8 8 8M16 16l1.2 1.2M17.2 6.8 16 8M8 16l-1.2 1.2" /></svg>
        <span className="scheibe"><span className="fig" dangerouslySetInnerHTML={FIGUR} /></span><span className="stern" />
      </button>
      <button className="wiehandy" role="switch" aria-checked={art === 'auto'} onClick={() => setzeLicht(art === 'auto' ? (dunkel ? 'dunkel' : 'hell') : 'auto')}>
        <span><strong>{de.settings.licht.auto}</strong><small>{de.settings.wieHandy}</small></span><span className="schalt" />
      </button>
    </div>
  )
}
const FIGUR = { __html: figurHtml('sonne') }
