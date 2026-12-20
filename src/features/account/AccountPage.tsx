import { Link, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useSession } from '../auth/useSession'
import { PushSettings } from '../push/PushSettings'
import { de } from '../../i18n/de'

export function AccountPage() {
  const { profile } = useSession()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  // Lokal abmelden (klappt auch offline) und die gespeicherten Daten des Kontos vom Gerät löschen
  async function signOut() {
    await supabase.auth.signOut({ scope: 'local' })
    queryClient.clear()
    localStorage.removeItem('fitnessbuch.cache')
    navigate('/login')
  }

  return (
    <main className="page">
      <header className="page-header"><h1>{de.account.title}</h1></header>
      <section className="card">
        <strong className="truncate" style={{ display: 'block', fontSize: '1.15rem' }}>{profile?.display_name}</strong>
      </section>
      <h2 className="section-title">{de.account.notifications}</h2>
      <PushSettings />
      {profile?.is_admin && <Link to="/admin" className="card row-link">{de.account.admin}</Link>}
      <button className="secondary" style={{ width: '100%' }} onClick={signOut}>{de.account.signOut}</button>
    </main>
  )
}
