import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { loescheTermin, useSaveEvent } from '../../lib/queries/events'
import { berlinToIso, isoToBerlin, type ClubEvent, type EventKind } from '../../../shared/domain/club.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { Linie } from '../../ui/icons'
import { Knopf } from '../../ui/Knopf'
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
  const qc = useQueryClient()
  const [kind, setKind] = useState<EventKind>(event?.kind ?? 'training')
  const [title, setTitle] = useState(event?.title ?? '')
  const [when, setWhen] = useState(event ? isoToBerlin(event.startsAt) : `${day}T18:00`)
  const [location, setLocation] = useState(event?.location ?? '')
  const [note, setNote] = useState(event?.note ?? '')
  const busy = save.isPending
  const heading = event ? de.events.edit : de.events.add

  function submit(e: FormEvent) {
    e.preventDefault()
    save.mutate(
      { id: event?.id, kind, title: title.trim(), startsAt: berlinToIso(when), location: location.trim() || null, note: note.trim() || null },
      { onSuccess: () => onClose(when.slice(0, 10)) },
    )
  }

  return (
    <form className="eingabe" aria-label={heading} onSubmit={submit}>
      <h2 className="gross2">{heading}</h2>
      <div className="grup reihen">
        <label><span>{de.events.title}</span><input required maxLength={60} enterKeyHint="next" placeholder={de.events.titelBeispiel} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        {/* wie bei der Sprache: unsichtbar darüber liegt das echte Auswahlfeld, damit das Handy sein eigenes Menü zeigt */}
        <label className="sprachwahl">
          <span aria-hidden="true">{de.events.kind}</span><em aria-hidden="true">{de.events.kinds[kind]}<Linie n="weiter" /></em>
          <select aria-label={de.events.kind} value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
            {(Object.keys(de.events.kinds) as EventKind[]).map((k) => <option key={k} value={k}>{de.events.kinds[k]}</option>)}
          </select>
        </label>
        <label className="wann"><span>{de.events.when}</span><input type="datetime-local" required min={event ? undefined : `${today}T00:00`} value={when} onChange={(e) => setWhen(e.target.value)} /></label>
        <label><span>{de.events.location}</span><input maxLength={80} enterKeyHint="next" placeholder={de.events.ortBeispiel} value={location} onChange={(e) => setLocation(e.target.value)} /></label>
        <label className="lang"><span>{de.events.note}</span><textarea rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      </div>
      <div className="zweier">
        <button type="button" className="leise zart" disabled={busy} onClick={() => onClose()}>{de.common.cancel}</button>
        <Knopf type="submit" className="haupt" laeuft={busy} fehlt={!title.trim() ? de.events.titelFehlt : !when && de.events.zeitFehlt}>{de.common.save}</Knopf>
      </div>
      {event && <button type="button" className="textk gefahr" disabled={busy} onClick={() => { loescheTermin(qc, event); onClose() }}>{de.events.remove}</button>}
      {save.isError && <p className="error" role="alert">{de.common.error}</p>}
    </form>
  )
}
