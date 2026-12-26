import { useState, type FormEvent } from 'react'
import { useDeleteEvent, useSaveEvent } from '../../lib/queries/events'
import { berlinToIso, isoToBerlin, type ClubEvent, type EventKind } from '../../../shared/domain/club.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

interface Props {
  groupId: string
  userId: string
  today: LocalDate
  day: LocalDate
  event?: ClubEvent
  onClose: (savedDay?: LocalDate) => void
}

/** Termin anlegen oder ändern; Uhrzeiten sind immer Berliner Zeit. */
export function EventForm({ groupId, userId, today, day, event, onClose }: Props) {
  const save = useSaveEvent(groupId, userId)
  const remove = useDeleteEvent(groupId)
  const [kind, setKind] = useState<EventKind>(event?.kind ?? 'training')
  const [title, setTitle] = useState(event?.title ?? '')
  const [when, setWhen] = useState(event ? isoToBerlin(event.startsAt) : `${day}T18:00`)
  const [location, setLocation] = useState(event?.location ?? '')
  const [note, setNote] = useState(event?.note ?? '')
  const busy = save.isPending || remove.isPending
  const heading = event ? de.events.edit : de.events.add

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate(
      { id: event?.id, kind, title: title.trim(), startsAt: berlinToIso(when), location: location.trim() || null, note: note.trim() || null },
      { onSuccess: () => onClose(when.slice(0, 10)) },
    )
  }

  function confirmRemove() {
    if (event && window.confirm(de.events.confirmRemove)) remove.mutate(event.id, { onSuccess: () => onClose() })
  }

  return (
    <form className="karteikarte" aria-label={heading} onSubmit={submit}>
      <h2>{heading}</h2>
      <label htmlFor="ev-kind">{de.events.kind}</label>
      <select className="feld" id="ev-kind" value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
        {(Object.keys(de.events.kinds) as EventKind[]).map((k) => <option key={k} value={k}>{de.events.kinds[k]}</option>)}
      </select>
      <label htmlFor="ev-title">{de.events.title}</label>
      <input className="feld" id="ev-title" required maxLength={60} value={title} onChange={(e) => setTitle(e.target.value)} />
      <label htmlFor="ev-when">{de.events.when}</label>
      <input className="feld" id="ev-when" type="datetime-local" required min={event ? undefined : `${today}T00:00`} value={when} onChange={(e) => setWhen(e.target.value)} />
      <label htmlFor="ev-location">{de.events.location}</label>
      <input className="feld" id="ev-location" maxLength={80} value={location} onChange={(e) => setLocation(e.target.value)} />
      <label htmlFor="ev-note">{de.events.note}</label>
      <textarea className="feld" id="ev-note" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} />
      <div className="zweier">
        <button type="button" className="leise zart" disabled={busy} onClick={() => onClose()}>{de.common.cancel}</button>
        <button type="submit" className="haupt" disabled={busy || !title.trim() || !when}>{de.common.save}</button>
      </div>
      {event && <button type="button" className="textk gefahr" disabled={busy} onClick={confirmRemove}>{de.events.remove}</button>}
      {(save.isError || remove.isError) && <p className="error" role="alert">{de.common.error}</p>}
    </form>
  )
}
