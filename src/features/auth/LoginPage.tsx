import { useState, type FormEvent } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { supabase } from '../../lib/supabase'
import { useSession } from './useSession'
import { de } from '../../i18n/de'

export function LoginPage() {
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { user } = useSession()
  const location = useLocation()

  async function send(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    setBusy(false)
    if (error) setError(de.common.error)
    else setSent(true)
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token: code, type: 'email' })
    setBusy(false)
    if (error) setError(de.login.wrongCode)
  }

  if (user) {
    const from = (location.state as { from?: string } | null)?.from ?? '/'
    return <Navigate to={from} replace />
  }

  return (
    <main className="page">
      <h1>{de.appName}</h1>
      {!sent ? (
        <form onSubmit={send} className="card">
          <label htmlFor="email">{de.login.email}</label>
          <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <p><button type="submit" disabled={busy}>{de.login.sendCode}</button></p>
        </form>
      ) : (
        <form onSubmit={verify} className="card">
          <p className="muted">{de.login.codeSent}</p>
          <label htmlFor="code">{de.login.code}</label>
          <input
            id="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          />
          <p>
            <button type="submit" disabled={busy || code.length !== 6}>{de.login.verify}</button>{' '}
            <button type="button" className="secondary" onClick={() => { setSent(false); setCode('') }}>{de.login.otherEmail}</button>
          </p>
        </form>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </main>
  )
}
