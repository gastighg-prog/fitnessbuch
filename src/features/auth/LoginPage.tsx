import { useMemo, useRef } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useAppleAn } from '../../lib/anbieter'
import { isStandalone } from '../../lib/platform'
import { ToastEbene } from '../../ui/toast'
import { useTastatur } from '../../ui/tastatur'
import { Ablauf, type Konto } from './Ablauf'
import { ladeAntworten } from './antworten'
import { useSession } from './useSession'
import { de } from '../../i18n/de'

function errorText(err: { code?: string; message?: string }): string {
  if (err.code === 'invalid_credentials') return de.login.wrongPassword
  if (err.code === 'user_already_exists') return de.login.exists
  return err.message ? `${de.common.error} (${err.message})` : de.common.error
}

const FRAGEN: ('name' | 'bday' | 'plan')[] = ['name', 'bday', 'plan']

/** Neue Leute beantworten erst ein paar Fragen und legen dann das Konto an; alle anderen tippen oben auf Anmelden. */
export function LoginPage() {
  const { user } = useSession(), location = useLocation(), phone = useRef<HTMLDivElement>(null), apple = useAppleAn()
  const from = (location.state as { from?: string } | null)?.from ?? '/'
  useTastatur(phone)

  const konto = useMemo<Konto>(() => ({
    apple,
    async mitAnbieter(provider) {
      if (isStandalone()) {
        // Auf dem iPhone würde eine normale Weiterleitung die Home-Bildschirm-App verlassen.
        // Deshalb öffnen wir sofort (noch im Tipp) ein Fenster innerhalb der App und laden die Anmeldung dort.
        const popup = window.open('', '_blank')
        const { data, error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin + '/auth/fertig', skipBrowserRedirect: true } })
        if (error || !data?.url) { popup?.close(); return errorText(error ?? {}) }
        if (popup) popup.location.href = data.url
        else window.location.href = data.url
        return null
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
  }), [from, apple])

  if (user) return <Navigate to={from} replace />
  return (
    <div className="phone" ref={phone}>
      <Ablauf start={ladeAntworten()} fragen={FRAGEN} konto={konto} fertigText="" onFertig={async () => {}} />
      <ToastEbene />
    </div>
  )
}
