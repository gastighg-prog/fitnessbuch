import { useMemo, useRef } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAppleAn } from '../../lib/anbieter'
import { isStandalone } from '../../lib/platform'
import { gemerkterNutzer } from '../../lib/sitzung'
import { ToastEbene, toast } from '../../ui/toast'
import { useTastatur } from '../../ui/tastatur'
import { Ablauf, type Konto } from './Ablauf'
import { ladeAntworten } from './antworten'
import { errorText } from './fehler'
import { isIosBrowser } from '../push/InstallHint'
import { useSession } from './useSession'
import { de } from '../../i18n/de'

const FRAGEN: ('name' | 'bday' | 'plan')[] = ['name', 'bday', 'plan']

/** Wartet, bis das Fenster mit Google oder Apple wieder zu ist. Nicht jedes Handy meldet das, spätestens das nächste Tippen verrät es. */
const wiederDa = () => new Promise<void>((fertig) => {
  const ab = new AbortController(), da = () => { if (document.visibilityState !== 'visible') return; ab.abort(); setTimeout(fertig, 1500) }
  for (const e of ['focus', 'pageshow', 'pointerdown']) window.addEventListener(e, da, { signal: ab.signal })
  document.addEventListener('visibilitychange', da, { signal: ab.signal })
})

const neuerCode = async (email: string) => {
  const { error } = await supabase.auth.resend({ type: 'signup', email })
  return error ? errorText(error) : null
}

/** Neue Leute beantworten erst ein paar Fragen und legen dann das Konto an; alle anderen tippen oben auf Anmelden. */
export function LoginPage() {
  const { user } = useSession(), location = useLocation(), phone = useRef<HTMLDivElement>(null), neuesFuer = useRef(''), apple = useAppleAn()
  const { from = '/', abbruch = false } = (location.state ?? {}) as { from?: string; abbruch?: boolean }
  useTastatur(phone)

  const konto = useMemo<Konto>(() => ({
    apple,
    fehler: abbruch ? de.login.abgebrochen : undefined,
    // Browser und Home-Bildschirm teilen sich auf dem iPhone keine Anmeldung: erst installieren, dann anmelden
    holen: isIosBrowser(navigator.userAgent, isStandalone()),
    einladung: from.startsWith('/einladung/') ? window.location.origin + from : undefined,
    async mitAnbieter(provider) {
      if (isStandalone()) {
        // Auf dem iPhone würde eine normale Weiterleitung die Home-Bildschirm-App verlassen.
        // Deshalb öffnen wir sofort (noch im Tipp) ein Fenster innerhalb der App und laden die Anmeldung dort.
        const popup = window.open('', '_blank')
        const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin + '/auth/fertig', skipBrowserRedirect: true } })
        if (error || !data?.url) { popup?.close(); return errorText(error ?? {}) }
        if (!popup) { window.location.href = data.url; return null }
        popup.location.href = data.url
        await wiederDa()
        if (gemerkterNutzer()) return null
        return isIosBrowser(navigator.userAgent, false) ? de.login.nurImBrowser : de.login.abgebrochen
      }
      const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin + from } })
      return error ? errorText(error) : null
    },
    async mitMail(art, email, password) {
      if (art === 'anmelden') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error?.code === 'email_not_confirmed') return { text: (await neuerCode(email)) ?? '', code: true }
        return error ? { text: errorText(error) } : null
      }
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) return { text: errorText(error), gibtEs: error.code === 'user_already_exists' }
      if (data.session) return null
      // Gibt es die Adresse schon, sagt Supabase das nur über die leere Liste und schickt keine Mail
      return data.user?.identities?.length === 0 ? { text: de.login.fehler.user_already_exists, gibtEs: true } : { text: '', code: true }
    },
    async mitCode(email, token, password, neuesPasswort) {
      if (neuesPasswort) {
        // vorher merken: sobald der Code stimmt, ist man angemeldet und diese Seite schon weg
        neuesFuer.current = email
        const { error } = await supabase.auth.verifyOtp({ type: 'recovery', email, token })
        if (error) neuesFuer.current = ''
        return error ? errorText(error) : null
      }
      const { error } = await supabase.auth.verifyOtp({ type: 'email', email, token })
      if (error) return errorText(error)
      // Bei einer zweiten Registrierung behält Supabase das erste Passwort, vielleicht von jemand anderem. Gelten soll das von eben.
      // shortcut: nach einem Neustart der App ist es nicht mehr da, dann bleibt das erste; bei Missbrauch hier neu danach fragen
      if (password) {
        const { error: e } = await supabase.auth.updateUser({ password })
        if (e && e.code !== 'same_password') toast(errorText(e))
      }
      return null
    },
    neuerCode,
    async vergessen(email) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/passwort` })
      return error ? errorText(error) : null
    },
  }), [from, apple, abbruch])

  if (user) return neuesFuer.current ? <Navigate to="/passwort" state={{ mail: neuesFuer.current, from }} replace /> : <Navigate to={from} replace />
  return (
    <div className="phone" id="phone" ref={phone}>
      <Ablauf start={ladeAntworten()} fragen={FRAGEN} konto={konto} fertigText="" onFertig={async () => {}} />
      <ToastEbene />
    </div>
  )
}
