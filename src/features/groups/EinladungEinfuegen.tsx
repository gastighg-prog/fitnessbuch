import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Blatt } from '../../ui/Blatt'
import { de } from '../../i18n/de'

/** Schlüssel aus einem Einladungslink, auch wenn noch Text drumherum steht */
export const einladungAus = (text: string): string | null => /\/einladung\/([\w-]+)/.exec(text)?.[1] ?? null

/**
 * Auf dem iPhone öffnet ein Einladungslink immer den Browser, nie die App vom Home-Bildschirm.
 * Deshalb lässt er sich hier einfügen: am liebsten direkt aus der Zwischenablage, sonst von Hand.
 */
export function EinladungEinfuegen() {
  const navigate = useNavigate(), [offen, setOffen] = useState(false), [text, setText] = useState(''), [falsch, setFalsch] = useState(false)
  const nimm = (x: string) => { const t = einladungAus(x); if (t) void navigate(`/einladung/${t}`); return !!t }
  async function tippe() {
    const kopiert = await navigator.clipboard?.readText?.().catch(() => '')
    if (!nimm(kopiert ?? '')) { setFalsch(false); setOffen(true) }
  }
  return (
    <>
      <button type="button" className="textk" onClick={() => void tippe()}>{de.invite.habe}</button>
      <Blatt offen={offen} onZu={() => setOffen(false)} titel={de.invite.einfuegen} hoch>
        <form onSubmit={(e: FormEvent) => { e.preventDefault(); setFalsch(!nimm(text)) }}>
          <h2>{de.invite.einfuegen}</h2><p className="unter">{de.invite.einfuegenText}</p>
          <label className="beschriftung" htmlFor="einladung">{de.invite.link}</label>
          <input className="feld" id="einladung" inputMode="url" autoComplete="off" autoCapitalize="none" spellCheck={false} value={text} onChange={(e) => { setText(e.target.value); setFalsch(false) }} />
          {falsch && <p className="error" role="alert">{de.invite.keinLink}</p>}
          <button type="submit" className="haupt" disabled={!text.trim()}>{de.invite.beitreten}</button>
        </form>
      </Blatt>
    </>
  )
}
