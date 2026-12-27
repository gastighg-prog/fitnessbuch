import { useState } from 'react'
import { erklaerung } from '../i18n/datenschutz'
import { de } from '../i18n/de'
import { Blatt } from './Blatt'

/** Die ganze Datenschutzerklärung */
export function Erklaerung() {
  return (
    <article className="erkl">
      <h2>{erklaerung.titel}</h2><p className="unter">{erklaerung.stand}</p>
      {erklaerung.teile.map((x) => <section key={x.titel}><h3>{x.titel}</h3>{x.text.map((p) => <p key={p}>{p}</p>)}</section>)}
    </article>
  )
}

/** Öffnet sie als Blatt, damit in der Anmeldung keine Antwort verloren geht. */
export function ErklaerungKnopf() {
  const [offen, setOffen] = useState(false)
  return (
    <>
      <button type="button" className="textk" onClick={() => setOffen(true)}>{de.settings.erklaerung}</button>
      <Blatt offen={offen} onZu={() => setOffen(false)} titel={erklaerung.titel} hoch>
        <Erklaerung />
        <button type="button" className="leise zart" onClick={() => setOffen(false)}>{de.book.close}</button>
      </Blatt>
    </>
  )
}

/** Unter /datenschutz für alle zu lesen, auch ohne Account */
export function ErklaerungSeite() {
  return <main className="phone"><div className="voll einf on"><Erklaerung /></div></main>
}
