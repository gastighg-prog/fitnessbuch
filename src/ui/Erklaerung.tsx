import { useState } from 'react'
import { erklaerung, type Erklaerung as Text } from '../i18n/datenschutz'
import { regeln } from '../i18n/regeln'
import { de } from '../i18n/de'
import { Blatt } from './Blatt'

/** Langer Text mit Überschriften: Datenschutzerklärung oder Nutzungsregeln */
export function Erklaerung({ text }: { text: Text }) {
  return (
    <article className="erkl">
      <h2>{text.titel}</h2><p className="unter">{text.stand}</p>
      {text.teile.map((x) => <section key={x.titel}><h3>{x.titel}</h3>{x.text.map((p) => <p key={p}>{p}</p>)}</section>)}
    </article>
  )
}

/** Öffnet den Text als Blatt, damit in der Anmeldung keine Antwort verloren geht. */
function BlattKnopf({ text, knopf }: { text: Text; knopf: string }) {
  const [offen, setOffen] = useState(false)
  return (
    <>
      <button type="button" className="textk" onClick={() => setOffen(true)}>{knopf}</button>
      <Blatt offen={offen} onZu={() => setOffen(false)} titel={text.titel} hoch>
        <Erklaerung text={text} />
        <button type="button" className="leise zart" onClick={() => setOffen(false)}>{de.book.close}</button>
      </Blatt>
    </>
  )
}
export const ErklaerungKnopf = () => <BlattKnopf text={erklaerung} knopf={de.settings.erklaerung} />
export const RegelnKnopf = () => <BlattKnopf text={regeln} knopf={de.settings.regeln} />

/** Unter /datenschutz und /regeln für alle zu lesen, auch ohne Account */
export function ErklaerungSeite({ text }: { text: Text }) {
  return <main className="phone"><div className="voll einf on"><Erklaerung text={text} /></div></main>
}
