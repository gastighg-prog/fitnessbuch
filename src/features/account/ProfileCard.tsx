import { useState, type ChangeEvent, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { saveAvatar, saveName } from '../../lib/queries/profile'
import { useSession } from '../auth/useSession'
import { Avatar } from '../../ui/Avatar'
import { de } from '../../i18n/de'

export function ProfileCard() {
  const { user, profile, refreshProfile } = useSession()
  const qc = useQueryClient()
  const [name, setName] = useState<string | null>(null) // null = nicht in Bearbeitung
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  if (!user || !profile) return null

  async function save(change: () => Promise<void>) {
    setBusy(true)
    setError(false)
    try {
      await change()
      await refreshProfile()
      // Name und Bild stehen auch in den Mitgliederlisten
      await Promise.all([qc.invalidateQueries({ queryKey: ['members'] }), qc.invalidateQueries({ queryKey: ['allMembers'] })])
      return true
    } catch {
      setError(true)
      return false
    } finally {
      setBusy(false)
    }
  }

  async function submitName(e: FormEvent) {
    e.preventDefault()
    if (await save(() => saveName(user!.id, name!))) setName(null)
  }

  async function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target
    const file = input.files?.[0]
    if (!file) return
    await save(() => saveAvatar(user!.id, file, profile!.avatar_path))
    input.value = '' // sonst löst dasselbe Bild kein zweites Mal aus
  }

  return (
    <section className="card">
      <div className="profile-head">
        <Avatar path={profile.avatar_path} name={profile.display_name ?? ''} size={72} />
        <strong className="truncate profile-name">{profile.display_name}</strong>
      </div>
      {name === null ? (
        <div className="btn-row">
          <label className="file-btn" aria-disabled={busy}>
            {busy ? de.common.loading : de.account.changePhoto}
            <input type="file" accept="image/*" className="visually-hidden" disabled={busy} onChange={pickPhoto} />
          </label>
          <button className="secondary" disabled={busy} onClick={() => { setError(false); setName(profile.display_name ?? '') }}>{de.account.changeName}</button>
        </div>
      ) : (
        <form onSubmit={submitName}>
          <label htmlFor="account-name">{de.profile.name}</label>
          <input id="account-name" autoFocus required maxLength={40} value={name} onChange={(e) => setName(e.target.value)} />
          <div className="btn-row">
            <button type="button" className="secondary" disabled={busy} onClick={() => { setError(false); setName(null) }}>{de.common.cancel}</button>
            <button type="submit" disabled={busy || !name.trim()}>{de.common.save}</button>
          </div>
        </form>
      )}
      {error && <p className="error" role="alert">{de.common.error}</p>}
    </section>
  )
}
