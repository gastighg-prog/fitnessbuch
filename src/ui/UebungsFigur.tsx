import { useEffect, useRef } from 'react'
import { ausschnitt, BEWEGUNG, figurBild, MNAME, UEBUNG } from '../../shared/training/bewegung.ts'
import { ruhig } from '../lib/thema'
import { de } from '../i18n/de'
import { uebungen, wort } from '../i18n/sprache'

/** "Dips oder Liegestütze" zeigt die erste */
export const ersteUebung = (name: string) => name.split(' oder ')[0]
export const hatFigur = (name: string) => ersteUebung(name) in UEBUNG

/** Schritte und häufiger Fehler in der Sprache der App */
function anleitung(n: string): { s: string[]; f: string } {
  const x = uebungen[n]?.split('|')
  return x ? { s: x.slice(0, -1), f: x.at(-1)! } : UEBUNG[n]
}

const weich = (t: number) => t * t * (3 - 2 * t)

/** Bewegtes Bild einer Übung: runter langsam, hoch zügig, kurze Pause an den Enden. */
export function UebungsFigur({ name }: { name: string }) {
  const n = ersteUebung(name), u = UEBUNG[n], g = useRef<SVGGElement>(null)
  useEffect(() => {
    const el = g.current
    if (!el || !u) return
    if (ruhig()) { el.innerHTML = `<g opacity=".28">${figurBild(n, 0)}</g>${figurBild(n, 1)}`; return }
    const halt = BEWEGUNG[u.b].halt, pause = /Pause/.test(n), ms = halt ? 3600 : /Negative/.test(n) ? 5200 : pause ? 4600 : 3000
    let f = 0, t0 = 0
    const lauf = (t: number) => {
      t0 ||= t
      // unsichtbar (anderer Bereich, zugedeckt) wird nicht gezeichnet
      if (el.getClientRects().length) {
        const x = ((t - t0) % ms) / ms, ende = pause ? 0.76 : 0.54
        const y = halt ? (1 - Math.cos(x * 2 * Math.PI)) / 2 : x < 0.06 ? 0 : x < 0.46 ? weich((x - 0.06) / 0.4) : x < ende ? 1 : weich(Math.max(0, 1 - (x - ende) / (pause ? 0.24 : 0.42)))
        el.innerHTML = figurBild(n, y)
      }
      f = requestAnimationFrame(lauf)
    }
    el.innerHTML = figurBild(n, 0)
    f = requestAnimationFrame(lauf)
    return () => cancelAnimationFrame(f)
  }, [n, u])
  if (!u) return null
  return (
    <div className="ueb-bild" role="img" aria-label={`${wort(n)}: ${anleitung(n).s.join('. ')}.`}>
      <svg viewBox={ausschnitt(n).join(' ')} preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path className="grund2" d="M-900 173H1100" /><g className="kp" ref={g} /></svg>
    </div>
  )
}

export function UebungsKarte({ name }: { name: string }) {
  const n = ersteUebung(name), u = UEBUNG[n]
  if (!u) return null
  const { s, f } = anleitung(n)
  return (
    <div className="uk">
      <UebungsFigur name={n} />
      <h3>{wort(n)}</h3>
      <p className="uk-m">{u.m.map((m, i) => <span key={m} className={i ? undefined : 'stark'}>{wort(MNAME[m])}</span>)}</p>
      <ol>{s.map((x) => <li key={x}>{x}</li>)}</ol>
      <p className="uk-f"><b>{de.plan.haeufigerFehler}</b> {f}</p>
    </div>
  )
}
