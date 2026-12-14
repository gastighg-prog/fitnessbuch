import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useSession } from './useSession'
import { de } from '../../i18n/de'

const MIN_PASSWORD = 8

export function LoginPage() {
  const [mode, setMode] = useState<'signIn' | 'register'>('signIn')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { user } = useSession()
  const location = useLocation()

  if (user) {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    return <Navigate to={from} replace />
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const creds = { email: email.trim(), password }
    if (mode === 'signIn') {
      const { error } = await supabase.auth.signInWithPassword(creds)
      if (error) setError(error.code === 'invalid_credentials' ? de.login.wrongPassword : de.common.error)
    } else {
      const { data, error } = await supabase.auth.signUp(creds)
      if (error) setError(error.code === 'user_already_exists' ? de.login.exists : de.common.error)
      else if (!data.session) setError(de.login.confirmNeeded)
    }
    setBusy(false)
  }

  const register = mode === 'register'
  return (
    <main className="page">
      <h1>{de.appName}</h1>
      <form onSubmit={submit} className="card">
        <label htmlFor="email">{de.login.email}</label>
        <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label htmlFor="password">{de.login.password}</label>
        <input id="password" type="password" autoComplete={register ? 'new-password' : 'current-password'} required
          value={password} onChange={(e) => setPassword(e.target.value)} />
        {register && <small className="muted">{de.login.passwordHint}</small>}
        <p>
          <button type="submit" disabled={busy || (register && password.length < MIN_PASSWORD)}>
            {register ? de.login.register : de.login.signIn}
          </button>
        </p>
        <button type="button" className="secondary" onClick={() => { setMode(register ? 'signIn' : 'register'); setError(null) }}>
          {register ? de.login.toSignIn : de.login.toRegister}
        </button>
        {!register && <p className="muted"><small>{de.login.forgot}</small></p>}
      </form>
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}
