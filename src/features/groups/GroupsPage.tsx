import { useState, type FormEvent } from 'react'
import { createInvite, shareLink, useCreateGroup, useGroupMembers, useMyGroups, type Group } from '../../lib/queries/groups'
import { useSession } from '../auth/useSession'
import { de } from '../../i18n/de'
import { PushSettings } from '../push/PushSettings'

function GroupCard({ group }: { group: Group }) {
  const { user } = useSession()
  const members = useGroupMembers(group.id)
  const [note, setNote] = useState<string | null>(null)

  async function invite() {
    if (!user) return
    try {
      const url = await createInvite(group.id, user.id)
      const r = await shareLink(url)
      if (r === 'copied') setNote(de.invite.copied)
    } catch {
      setNote(de.common.error)
    }
  }

  return (
    <section className="card">
      <h3>{group.name}</h3>
      <p className="muted">
        {de.groups.members}: {members.data?.map((m) => m.displayName).join(', ') ?? '…'}
      </p>
      <button onClick={invite}>{de.groups.invite}</button>
      {note && <span className="muted"> {note}</span>}
    </section>
  )
}

export function GroupsPage() {
  const groups = useMyGroups()
  const create = useCreateGroup()
  const [name, setName] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    create.mutate(name.trim(), { onSuccess: () => setName('') })
  }

  return (
    <main className="page">
      <h1>{de.groups.title}</h1>
      <PushSettings />
      {groups.data?.length === 0 && <p className="muted">{de.groups.none}</p>}
      {groups.data?.map((g) => <GroupCard key={g.id} group={g} />)}
      <form className="card" onSubmit={submit}>
        <label htmlFor="gname">{de.groups.newName}</label>
        <input id="gname" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
        <p><button type="submit" disabled={!name.trim() || create.isPending}>{de.groups.create}</button></p>
      </form>
    </main>
  )
}
