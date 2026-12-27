import { useState, type ReactNode } from 'react'
import { REZEPT, tageBis, EVENT_NAMEN, pruefe } from '../../../shared/training/event.ts'
import type { EventArt, Fokus, ZielArt } from '../../../shared/training/typen.ts'
import { addDays } from '../../../shared/domain/week.ts'
import { today } from '../../lib/today'
import { Rad, type RadArt } from '../../ui/Rad'
import { dauer } from '../plan/texte'
import { eventAus, type Antworten } from './antworten'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

const t = de.ziel
interface Props { a: Antworten; aendere: (teil: Partial<Antworten>) => void }

const linie = (kinder: ReactNode) => <svg viewBox="0 0 32 32" aria-hidden="true">{kinder}</svg>
/** Jedes Ziel mit eigenem Zeichen: Hantel, Kugelhantel, Puls, Zielfahne */
const ZEICHEN: Record<ZielArt, ReactNode> = {
  muskeln: linie(<path d="M4 16h2M26 16h2M11 16h10M8.5 9.5v13M23.5 9.5v13M6 12.5v7M26 12.5v7" />),
  kraft: linie(<><path d="M11.4 13.2 10.2 9A4.2 4.2 0 0 1 14.2 3.7h3.6A4.2 4.2 0 0 1 21.8 9l-1.2 4.2" /><circle cx="16" cy="19.8" r="8.4" /></>),
  fit: linie(<path d="M3.5 17h5.2l3-8.5 5.4 15 3.4-10 2 3.5h6" />),
  event: linie(<><path d="M8 28V4.5" /><path d="M8 5.5h16.5l-4 5.8 4 5.7H8z" /></>),
}
const ZIELE: ZielArt[] = ['muskeln', 'kraft', 'fit', 'event']

export function ZielWahl({ a, aendere }: Props) {
  return (
    <div className="ziele">
      {ZIELE.map((z) => (
        <button key={z} aria-pressed={a.ziel === z} onClick={() => aendere({ ziel: z, ...(a.mode === 'ohne' && (z === 'muskeln' || z === 'kraft') ? { mode: '' as const } : {}) })}>
          {ZEICHEN[z]}<strong>{t.arten[z][0]}</strong><small>{t.arten[z][1]}</small>
        </button>
      ))}
    </div>
  )
}

const GRUPPEN: [string, EventArt[]][] = [[t.gruppen.laufen, ['lauf5', 'lauf10', 'halb', 'marathon']], [t.gruppen.tri, ['tri', 'tri70', 'tri140']], [t.gruppen.kraft, ['hyrox', 'hindernis']], [t.gruppen.anderes, ['sport', 'eigen']]]
export const SPORTARTEN = ['Fußball', 'Basketball', 'Handball', 'Volleyball', 'Tennis', 'Kampfsport']

/** jahre: Alter am heutigen Tag, wenn die Person es gerade angegeben hat */
export function EventWahl({ a, aendere, jahre }: Props & { jahre: number | null }) {
  const zuJung = (x: EventArt) => jahre !== null && jahre < (REZEPT[x].ab ?? 0)
  const ab = a.event && REZEPT[a.event].ab
  return (
    <div className="eventwahl">
      {GRUPPEN.map(([name, l]) => (
        <div key={name} role="group" aria-label={name}>
          <span>{name}</span>
          <div className="chips">
            {l.map((x) => <button key={x} className="chip" aria-pressed={a.event === x} disabled={zuJung(x)} onClick={() => aendere({ event: x, ...(x === 'sport' || x === 'eigen' ? {} : { sportart: '' }) })}>{t.events[x]}{zuJung(x) && <small>{t.abAlter(REZEPT[x].ab!)}</small>}</button>)}
          </div>
        </div>
      ))}
      {ab && jahre === null && <p className="sub">{t.meistAb(ab)}</p>}
    </div>
  )
}

/** Bei einem Turnier die Sportart, bei einem eigenen Event, worum es geht. */
export function EventGenauer({ a, aendere }: Props) {
  const [eigen, setEigen] = useState(!!a.sportart && !SPORTARTEN.includes(a.sportart))
  if (a.event === 'eigen') return <div className="orte">{(['ausdauer', 'kraft', 'beides'] as Fokus[]).map((f) => <button key={f} aria-pressed={a.fokus === f} onClick={() => aendere({ fokus: f })}><span><strong>{t.fokus[f][0]}</strong><small>{t.fokus[f][1]}</small></span><i /></button>)}</div>
  return (
    <div className="chips">
      {SPORTARTEN.map((s) => <button key={s} className="chip" aria-pressed={a.sportart === s} onClick={() => { setEigen(false); aendere({ sportart: s }) }}>{wort(s)}</button>)}
      {eigen ? <input className="own" autoFocus maxLength={24} aria-label={de.plan.deineSportart} placeholder={de.plan.deineSportart} value={a.sportart} onChange={(e) => aendere({ sportart: e.target.value })} />
        : <button className="chip" onClick={() => { setEigen(true); aendere({ sportart: '' }) }}>{de.anmeldung.eigene}</button>}
    </div>
  )
}

export function EventWann({ a, aendere }: Props) {
  const heute = today(), e = eventAus(a), n = e && tageBis(e, heute)
  return (
    <>
      <div><label htmlFor="eName">{t.wieHeisst}</label><input id="eName" maxLength={40} autoComplete="off" enterKeyHint="next" placeholder={a.event ? wort(EVENT_NAMEN[a.event]) : ''} value={a.eventName} onChange={(x) => aendere({ eventName: x.target.value })} /></div>
      <div><label htmlFor="eAm">{t.datum}</label><input id="eAm" type="date" required min={addDays(heute, 1)} max={addDays(heute, 730)} value={a.am} onChange={(x) => aendere({ am: x.target.value })} /></div>
      <p className={`sub${e && pruefe(e).zeit === 'kurz' ? ' bad' : ''}`} role="status">{e && n ? `${t.nochTage(n)} ${t.urteil[pruefe(e).zeit]}` : t.datumText}</p>
    </>
  )
}

const KANN: RadArt = {
  min: 0, max: 180, step: 5, px: 13, halb: 15, marken: { 0: '0', 30: dauer(30), 60: dauer(60), 90: '1½', 120: dauer(120), 150: '2½', 180: dauer(180) }, name: t.kannName,
  zahl: (v) => (v < 60 ? v : `${Math.floor(v / 60)}:${String(v % 60).padStart(2, '0')}`), wort: (v) => (v < 60 ? de.plan.minuten : v > 60 ? de.plan.stunden : de.plan.stunde), text: (v) => (v ? dauer(v) : t.nochNicht),
}
export function EventKann({ a, aendere }: Props) {
  const e = eventAus(a)
  return (
    <>
      <div className="mitrad" style={{ marginTop: 18 }}><Rad art={KANN} wert={a.kann} onWert={(kann) => aendere({ kann })} /></div>
      <p className={`sub${e && pruefe(e).zeit === 'kurz' ? ' bad' : ''}`} role="status">{a.kann < 25 ? t.kannWenig : e ? t.urteil[pruefe(e).zeit] : ''}</p>
    </>
  )
}
