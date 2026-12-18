import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useSession } from './useSession'
import { de } from '../../i18n/de'
import { isStandalone } from '../../lib/platform'
import { AppleIcon, EyeIcon, GoogleIcon, LockIcon, LogoIcon, MailIcon } from './icons'

const MIN_PASSWORD = 8

type Mode = 'signIn' | 'register'
type Provider = 'google' | 'apple'

function errorText(err: { code?: string; message?: string }): string {
  if (err.code === 'invalid_credentials') return de.login.wrongPassword
  if (err.code === 'user_already_exists') return de.login.exists
  return err.message ? `${de.common.error} (${err.message})` : de.common.error
}

export function LoginPage() {
  const [mode, setMode] = useState<Mode>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [emailOpen, setEmailOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { user } = useSession()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user) return <Navigate to={from} replace />

  function switchTo(next: Mode) {
    setMode(next)
    setError(null)
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const creds = { email: email.trim(), password }
    if (mode === 'signIn') {
      const { error } = await supabase.auth.signInWithPassword(creds)
      if (error) setError(errorText(error))
    } else {
      const { data, error } = await supabase.auth.signUp(creds)
      if (error) setError(errorText(error))
      else if (!data.session) setError(de.login.confirmNeeded)
    }
    setBusy(false)
  }

  async function withProvider(provider: Provider) {
    setError(null)
    if (isStandalone()) {
      // Auf dem iPhone würde eine normale Weiterleitung die Home-Bildschirm-App verlassen.
      // Deshalb öffnen wir sofort (noch im Tipp) ein Fenster innerhalb der App und laden die Anmeldung dort.
      const popup = window.open('', '_blank')
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin + '/auth/fertig', skipBrowserRedirect: true },
      })
      if (error || !data?.url) {
        popup?.close()
        setError(errorText(error ?? {}))
        return
      }
      if (popup) popup.location.href = data.url
      else window.location.href = data.url
      return
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin + from } })
    if (error) setError(errorText(error))
  }

  const register = mode === 'register'
  return (
    <main className="auth">
      <div className="auth-brand">
        <LogoIcon />
        <h1 translate="no">{de.appName}</h1>
        <p>{de.login.tagline}</p>
      </div>

      {emailOpen ? (
        <div className="auth-card">
          <button type="button" className="auth-back" onClick={() => { setEmailOpen(false); setError(null) }}><span aria-hidden="true">‹ </span>{de.login.back}</button>
          <div role="tablist" className="auth-tabs">
            <button type="button" role="tab" aria-selected={!register} onClick={() => switchTo('signIn')}>{de.login.signInTab}</button>
            <button type="button" role="tab" aria-selected={register} onClick={() => switchTo('register')}>{de.login.registerTab}</button>
          </div>

          <form onSubmit={submit}>
            <label htmlFor="email">{de.login.email}</label>
            <div className="auth-field">
              <MailIcon />
              <input id="email" type="email" autoComplete="email" spellCheck={false} autoCapitalize="none" required placeholder={de.login.emailPlaceholder}
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>

            <label htmlFor="password">{de.login.password}</label>
            <div className="auth-field">
              <LockIcon />
              <input id="password" type={showPassword ? 'text' : 'password'} required
                autoComplete={register ? 'new-password' : 'current-password'}
                value={password} onChange={(e) => setPassword(e.target.value)} />
              <button type="button" className="auth-eye" aria-label={showPassword ? de.login.hidePassword : de.login.showPassword}
                onClick={() => setShowPassword((v) => !v)}>
                <EyeIcon off={showPassword} />
              </button>
            </div>
            {register
              ? <small className="auth-hint">{de.login.passwordHint}</small>
              : <small className="auth-hint auth-hint-right">{de.login.forgot}</small>}

            <button type="submit" className="auth-primary" disabled={busy || (register && password.length < MIN_PASSWORD)}>
              {register ? de.login.register : de.login.signIn}
            </button>
          </form>

          {error && <p className="auth-error" role="alert">{error}</p>}

          <p className="auth-switch">
            {register ? de.login.haveAccount : de.login.noAccount}{' '}
            <button type="button" className="auth-link" onClick={() => switchTo(register ? 'signIn' : 'register')}>
              {register ? de.login.signInTab : de.login.registerTab}
            </button>
          </p>
        </div>
      ) : (
        <div className="auth-sheet">
          <button type="button" className="auth-provider auth-provider-light" onClick={() => withProvider('apple')}>
            <AppleIcon /> {de.login.continueWith('Apple')}
          </button>
          <button type="button" className="auth-provider" onClick={() => withProvider('google')}>
            <GoogleIcon /> {de.login.continueWith('Google')}
          </button>
          <button type="button" className="auth-provider" onClick={() => { setEmailOpen(true); setError(null) }}>
            <MailIcon /> {de.login.withEmail}
          </button>
          {error && <p className="auth-error" role="alert">{error}</p>}
        </div>
      )}
    </main>
  )
}
