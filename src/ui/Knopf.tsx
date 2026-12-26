import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { de } from '../i18n/de'

/** Kurzes Vibrieren als Antwort. Auf dem iPhone dürfen Web-Apps das nicht, dort bleibt es bei der Bewegung. */
export const spuere = { ok: () => navigator.vibrate?.(14), fehler: () => navigator.vibrate?.([30, 50, 30]) }

/** Kopfschütteln: hier stimmt etwas nicht oder es fehlt noch etwas. */
export function wackle(e: Element | null | undefined) {
  if (!e) return
  e.classList.remove('nudge'); void (e as HTMLElement).offsetWidth; e.classList.add('nudge')
  spuere.fehler()
}

/** erst nach dem Neuzeichnen, sonst nimmt React die Klasse gleich wieder weg */
const wackleGleich = (e: Element | null) => { setTimeout(() => wackle(e), 20) }

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Tut etwas, das dauert. Danach: true = Haken, Text = Haken mit Text, false = Wackeln, sonst wieder ruhig */
  tun?: () => Promise<string | boolean | void>
  /** läuft schon, zum Beispiel weil das Formular gerade speichert */
  laeuft?: boolean
  /** Was noch fehlt. Steht statt der Beschriftung auf dem grauen Knopf; antippen führt zum ersten leeren Feld */
  fehlt?: string | false | null
}

/** Knopf, der auf jedes Tippen antwortet: zieht sich beim Laden zum Kreis zusammen, wird kurz grün und lässt sich nicht zweimal drücken. */
export function Knopf({ tun, laeuft, fehlt, children, onClick, className = '', ...rest }: Props) {
  const [stand, setStand] = useState<'' | 'laeuft' | 'fertig'>(''), [text, setText] = useState(''), selbst = useRef<HTMLButtonElement>(null), uhr = useRef(0)
  useEffect(() => () => clearTimeout(uhr.current), [])
  const dreht = laeuft || stand === 'laeuft'
  // der Kreis ist so breit wie der Knopf hoch
  useLayoutEffect(() => { if (dreht) selbst.current?.style.setProperty('--kh', `${selbst.current.offsetHeight}px`) }, [dreht])

  async function tippe(e: React.MouseEvent<HTMLButtonElement>) {
    if (dreht || stand === 'fertig') return e.preventDefault()
    if (fehlt) {
      e.preventDefault()
      wackle(selbst.current)
      const felder = [...(selbst.current?.form?.querySelectorAll<HTMLInputElement>('input,select,textarea') ?? [])]
      return felder.find((f) => !f.validity.valid || (f.required && !f.value.trim()))?.focus()
    }
    onClick?.(e)
    if (!tun) return
    setStand('laeuft')
    const r = await tun().catch(() => false)
    if (r === false) wackleGleich(selbst.current)
    if (!r) return setStand('')
    setText(typeof r === 'string' ? r : ''); setStand('fertig'); spuere.ok()
    uhr.current = window.setTimeout(() => setStand(''), 1600)
  }

  return (
    <button {...rest} ref={selbst} className={`${className} knopf${dreht ? ' dreht' : stand === 'fertig' ? ` fertig${text && ' mittext'}` : ''}`} aria-disabled={!!fehlt || dreht || undefined} aria-busy={dreht || undefined} onClick={(e) => void tippe(e)}>
      <span className="kn-text">{fehlt || children}</span>
      {dreht && <span className="kn-stand" role="status"><i className="kn-rad" aria-hidden="true" /><span className="visually-hidden">{de.common.loading}</span></span>}
      {!dreht && stand === 'fertig' && <span className="kn-stand" role="status"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength={1} d="m5 12.5 4.5 4.5L19 7.5" /></svg>{text || <span className="visually-hidden">{de.common.fertig}</span>}</span>}
    </button>
  )
}

const HALTEN = 1200

/** Für alles, was sich nicht zurückholen lässt: gedrückt halten, bis der Knopf voll ist. Früher loslassen tut nichts. */
export function HalteKnopf({ tun, laeuft, children, className = '' }: { tun: () => void; laeuft?: boolean; children: ReactNode; className?: string }) {
  const [haelt, setHaelt] = useState(false), uhr = useRef(0), selbst = useRef<HTMLButtonElement>(null)
  useEffect(() => () => clearTimeout(uhr.current), [])
  function los() {
    if (laeuft || haelt) return
    setHaelt(true)
    uhr.current = window.setTimeout(() => { setHaelt(false); spuere.ok(); tun() }, HALTEN)
  }
  function ab() {
    if (!haelt) return
    clearTimeout(uhr.current)
    setHaelt(false)
    wackleGleich(selbst.current)
  }
  return (
    <button type="button" ref={selbst} className={`${className} knopf halten${haelt ? ' haelt' : ''}${laeuft ? ' dreht' : ''}`} aria-busy={laeuft || undefined} style={{ '--halten': `${HALTEN}ms` } as React.CSSProperties}
      onPointerDown={(e) => { if (!e.button) los() }} onPointerUp={ab} onPointerLeave={ab} onPointerCancel={ab} onContextMenu={(e) => e.preventDefault()}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!e.repeat) los() } }} onKeyUp={(e) => { if (e.key === 'Enter' || e.key === ' ') ab() }} onBlur={ab}>
      <span className="kn-text">{haelt ? de.common.weiterHalten : children}</span>
      {laeuft && <span className="kn-stand" role="status"><i className="kn-rad" aria-hidden="true" /><span className="visually-hidden">{de.common.loading}</span></span>}
    </button>
  )
}
