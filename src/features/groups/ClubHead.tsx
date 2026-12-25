import { useState, type FormEvent } from 'react'
import { createInvite, shareLink, useUpdateGroup, type Group } from '../../lib/queries/groups'
import { Crest, CREST_COLORS, CREST_ICONS, type CrestColor, type CrestIcon } from './Crest'
import { de } from '../../i18n/de'

function EditClub({ group, onClose }: { group: Group; onClose: () => void }) {
  const update = useUpdateGroup()
  const [name, setName] = useState(group.name)
  const [color, setColor] = useState(group.crestColor)
  const [icon, setIcon] = useState(group.crestIcon)

  function submit(e: FormEvent) {
    e.preventDefault()
    update.mutate({ id: group.id, name: name.trim(), crestColor: color, crestIcon: icon }, { onSuccess: onClose })
  }

  return (
    <form className="card" onSubmit={submit}>
      <label htmlFor="club-name">{de.club.name}</label>
      <input id="club-name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
      <fieldset className="choices">
        <legend>{de.club.color}</legend>
        {(Object.keys(CREST_COLORS) as CrestColor[]).map((c) => (
          <label key={c} className="choice">
            <input type="radio" name="crest-color" className="visually-hidden" aria-label={de.club.colors[c]} checked={color === c} onChange={() => setColor(c)} />
            <Crest color={c} icon={icon} size={36} />
          </label>
        ))}
      </fieldset>
      <fieldset className="choices">
        <legend>{de.club.icon}</legend>
        {(Object.keys(CREST_ICONS) as CrestIcon[]).map((i) => (
          <label key={i} className="choice">
            <input type="radio" name="crest-icon" className="visually-hidden" aria-label={de.club.icons[i]} checked={icon === i} onChange={() => setIcon(i)} />
            <Crest color={color} icon={i} size={36} />
          </label>
        ))}
      </fieldset>
      <div className="btn-row">
        <button type="button" className="secondary" onClick={onClose}>{de.common.cancel}</button>
        <button type="submit" disabled={!name.trim() || update.isPending}>{de.common.save}</button>
      </div>
      {update.isError && <p className="error" role="alert">{de.common.error}</p>}
    </form>
  )
}

export function ClubHead({ group, memberCount, userId }: { group: Group; memberCount: number | undefined; userId: string }) {
  const [editing, setEditing] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  async function invite() {
    setNote(null)
    try {
      if ((await shareLink(await createInvite(group.id, userId))) === 'copied') setNote(de.invite.copied)
    } catch (e) {
      // Teilen-Menü geschlossen ist kein Fehler
      if ((e as Error).name !== 'AbortError') setNote(de.common.error)
    }
  }

  if (editing) return <EditClub group={group} onClose={() => setEditing(false)} />
  const crest = <Crest color={group.crestColor} icon={group.crestIcon} size={64} />
  return (
    <section className="card">
      <div className="profile-head">
        {group.createdBy === userId
          ? <button className="crest-btn" aria-label={de.club.edit} onClick={() => setEditing(true)}>{crest}</button>
          : crest}
        <div style={{ minWidth: 0 }}>
          <h2 className="truncate club-name">{group.name}</h2>
          {memberCount !== undefined && <p className="muted club-count">{de.club.memberCount(memberCount)}</p>}
        </div>
      </div>
      <button className="club-invite" onClick={invite}>{de.groups.invite}</button>
      {note && <p className="muted" role="status">{note}</p>}
    </section>
  )
}
