import { useMemo, useRef } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAppleAn } from '../../lib/anbieter'
import { isStandalone } from '../../lib/platform'
import { gemerkterNutzer } from '../../lib/sitzung'
import { ToastEbene } from '../../ui/toast'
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

/** Neue Leute beantworten erst ein paar Fragen und legen dann das Konto an; alle anderen tippen oben auf Anmelden. */
export function LoginPage() {
  const { user } = useSession(), location = useLocation(), phone = useRef<HTMLDivElement>(null), apple = useAppleAn()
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
        return error ? { text: errorText(error) } : null
      }
      const { data, error } = await supabase.auth.signUp({ email, password })
      if (error) return { text: errorText(error), gibtEs: error.code === 'user_already_exists' }
      return data.session ? null : { text: de.login.confirmNeeded }
    },
  }), [from, apple, abbruch])

  if (user) return <Navigate to={from} replace />
  return (
    <div className="phone" ref={phone}>
      <Ablauf start={ladeAntworten()} fragen={FRAGEN} konto={konto} fertigText="" onFertig={async () => {}} />
      <ToastEbene />
    </div>
  )
}
