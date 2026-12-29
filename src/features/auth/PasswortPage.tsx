import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { gemerkterNutzer } from '../../lib/sitzung'
import { supabase } from '../../lib/supabase'
import { Figur } from '../../ui/Figur'
import { Knopf, wackle } from '../../ui/Knopf'
import { useTastatur } from '../../ui/tastatur'
import { isIosBrowser } from '../push/InstallHint'
import { isStandalone } from '../../lib/platform'
import { raeumeAuf } from '../settings/abmelden'
import { errorText, fehltAmPasswort } from './fehler'
import { EyeIcon } from './icons'
import { de } from '../../i18n/de'

/**
 * Kommt man mit dem Code aus der Mail hierher, ist man schon bestätigt (LoginPage). Sonst Ziel des Links aus derselben Mail
 * (supabase/templates/passwort.html) und aus dem Admin-Bereich: /passwort#<Schlüssel>. Erst der Knopf löst den Schlüssel ein,
 * sonst wäre er schon verbraucht, wenn WhatsApp oder das Postfach für die Vorschau nachsieht.
 */
export function PasswortPage() {
  const { hash, state } = useLocation(), bestaetigt = state as { mail: string; from: string } | null, schluessel = hash.slice(1), darf = !!schluessel || !!bestaetigt, navigate = useNavigate(), qc = useQueryClient(), phone = useRef<HTMLDivElement>(null)
  const [passwort, setPasswort] = useState(''), [zeigen, setZeigen] = useState(false), [busy, setBusy] = useState(false)
  const [fehler, setFehler] = useState(darf ? '' : de.passwort.abgelaufen), [fertig, setFertig] = useState(false), mail = useRef<string | null>(bestaetigt?.mail ?? null)
  useTastatur(phone)
  useEffect(() => { if (fehler && !busy) wackle(phone.current?.querySelector('.mitauge')) }, [fehler, busy])

  async function speichere(e: FormEvent) {
    e.preventDefault()
    setBusy(true); setFehler('')
    try {
      // ein Schlüssel gilt nur einmal: scheitert erst das Speichern, geht es beim nächsten Tippen dort weiter
      if (mail.current === null) {
        const vorher = gemerkterNutzer()?.id
        const { data, error } = await supabase.auth.verifyOtp({ type: 'recovery', token_hash: schluessel })
        if (error || !data.user) { setFehler(error?.name === 'AuthRetryableFetchError' ? errorText(error) : de.passwort.abgelaufen); return }
        if (vorher && vorher !== data.user.id) { qc.clear(); raeumeAuf() }
        mail.current = data.user.email ?? ''
      }
      const { error } = await supabase.auth.updateUser({ password: passwort })
      if (error && error.code !== 'same_password') { setFehler(errorText(error)); return }
      setFertig(true)
    } finally { setBusy(false) }
  }

  return (
    <div className="phone mitte neupass" ref={phone}>
      <Figur groesse={140} laune={fertig ? 'froh' : ''} />
      {fertig ? (
        <>
          <div role="status"><h1>{de.passwort.fertig}</h1><p>{de.passwort.anmelden(mail.current ?? '')}</p>{isIosBrowser(navigator.userAgent, isStandalone()) && <p>{de.passwort.symbol}</p>}</div>
          <button className="haupt" onClick={() => void navigate(bestaetigt?.from ?? '/', { replace: true })}>{de.anmeldung.oeffnen}</button>
        </>
      ) : (
        <form onSubmit={(e) => void speichere(e)}>
          <h1>{de.passwort.titel}</h1>
          <label className="beschriftung" htmlFor="nPass">{de.login.passwordHint}</label>
          <div className="mitauge">
            <input className="feld" id="nPass" type={zeigen ? 'text' : 'password'} autoComplete="new-password" minLength={8} required disabled={!darf} value={passwort} onChange={(e) => setPasswort(e.target.value)} />
            <button type="button" aria-label={zeigen ? de.login.hidePassword : de.login.showPassword} onClick={() => setZeigen(!zeigen)}><EyeIcon off={zeigen} /></button>
          </div>
          {fehler && <p className="error" role="alert">{fehler}</p>}
          {darf && <Knopf type="submit" className="haupt" laeuft={busy} fehlt={!!fehltAmPasswort(passwort) && de.passwort.nochZeichen(fehltAmPasswort(passwort))}>{de.common.save}</Knopf>}
        </form>
      )}
    </div>
  )
}
