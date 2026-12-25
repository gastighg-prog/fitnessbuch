import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useCreateGroup, useMyGroups } from '../../lib/queries/groups'
import { useSession } from '../auth/useSession'
import { de } from '../../i18n/de'
import { PageHeader } from '../../ui/PageHeader'
import { ClubView } from './ClubView'

export function GroupsPage() {
  const { user } = useSession()
  const groups = useMyGroups()
  const create = useCreateGroup()
  const [name, setName] = useState('')
  // Auswahl in der Adresse, damit der Weg zurück aus dem Kalender im richtigen Club landet
  const [params, setParams] = useSearchParams()
  const select = (id: string) => setParams({ g: id }, { replace: true })
  const group = groups.data?.find((g) => g.id === params.get('g')) ?? groups.data?.[0]

  function submit(e: FormEvent) {
    e.preventDefault()
    create.mutate(name.trim(), { onSuccess: (id) => { setName(''); select(id); window.scrollTo?.({ top: 0 }) } })
  }

  return (
    <main className="page">
      <PageHeader title={de.nav.groups} plus />
      {!groups.data && <p className={groups.isError ? 'error' : 'muted'}>{groups.isError ? de.common.error : de.common.loading}</p>}
      {groups.data?.length === 0 && <p className="muted">{de.groups.none}</p>}
      {groups.data && groups.data.length > 1 && (
        <select aria-label={de.groups.title} value={group?.id} onChange={(e) => select(e.target.value)} className="group-select">
          {groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      )}
      {group && user && <ClubView group={group} userId={user.id} />}
      <form className="card" onSubmit={submit}>
        <h2 className="card-title">{de.club.found}</h2>
        <label htmlFor="gname">{de.groups.newName}</label>
        <input id="gname" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <p><button type="submit" disabled={!name.trim() || create.isPending}>{de.groups.create}</button></p>
        {create.isError && <p className="error" role="alert">{de.common.error}</p>}
      </form>
    </main>
  )
}
