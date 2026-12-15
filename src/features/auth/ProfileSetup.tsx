import { useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import { de } from '../../i18n/de'
import { useSession } from './useSession'

export function ProfileSetup() {
  const { user, refreshProfile } = useSession()
  const meta = (user?.user_metadata ?? {}) as { full_name?: string; name?: string }
  const [name, setName] = useState(meta.full_name ?? meta.name ?? '')
  const [error, setError] = useState(false)

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!user) return
    const { error } = await supabase.from('profiles').update({ display_name: name.trim() }).eq('id', user.id)
    if (error) setError(true)
    else await refreshProfile()
  }

  return (
    <main className="page">
      <form className="card" onSubmit={save}>
        <h2>{de.profile.title}</h2>
        <label htmlFor="name">{de.profile.name}</label>
        <input id="name" required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
        <p><button type="submit" disabled={!name.trim()}>{de.common.save}</button></p>
        {error && <p className="error">{de.common.error}</p>}
      </form>
    </main>
  )
}
