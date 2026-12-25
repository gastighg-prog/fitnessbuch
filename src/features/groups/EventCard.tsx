import { useRsvp } from '../../lib/queries/events'
import type { Member } from '../../lib/queries/groups'
import { upcomingEvents, type ClubEvent } from '../../../shared/domain/club.ts'
import { TIME_ZONE } from '../../../shared/domain/types.ts'
import { Avatar } from '../../ui/Avatar'
import { de } from '../../i18n/de'

function when(iso: string): string {
  const d = new Date(iso)
  const day = d.toLocaleDateString('de-DE', { timeZone: TIME_ZONE, weekday: 'short', day: 'numeric', month: 'long' })
  return `${day}, ${d.toLocaleTimeString('de-DE', { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' })} Uhr`
}

/** Ein Termin mit Zusagen; `onEdit` gibt es nur für den Ersteller. */
export function EventCard({ event, members, userId, heading, onEdit }: {
  event: ClubEvent; members: Member[]; userId: string; heading?: string; onEdit?: () => void
}) {
  const rsvp = useRsvp(event.groupId, userId)
  const joined = event.going.includes(userId)
  const going = members.filter((m) => event.going.includes(m.userId))
  const open = upcomingEvents([event], new Date()).length > 0

  return (
    <section className="card">
      {heading ? <h2 className="card-title">{heading}</h2> : <p className="muted event-kind">{de.events.kinds[event.kind]}</p>}
      <strong className="event-title">{event.title}</strong>
      <p className="event-meta">{when(event.startsAt)}{event.location && <><br />{event.location}</>}</p>
      {event.note && <p className="muted event-meta">{event.note}</p>}
      <div className="event-going">
        {going.length > 0 && <span className="avatars">{going.map((m) => <Avatar key={m.userId} path={m.avatarPath} name={m.displayName} size={28} />)}</span>}
        <span className="muted" title={going.map((m) => m.displayName).join(', ')}>{de.events.going(going.length)}</span>
      </div>
      {(open || onEdit) && (
        <div className="btn-row">
          {open && (
            <button className={joined ? 'secondary' : undefined} disabled={rsvp.isPending} onClick={() => rsvp.mutate({ eventId: event.id, going: !joined })}>
              {joined ? de.events.leave : de.events.join}
            </button>
          )}
          {onEdit && <button className="secondary" onClick={onEdit}>{de.events.edit}</button>}
        </div>
      )}
      {rsvp.isError && <p className="error" role="alert">{de.common.error}</p>}
    </section>
  )
}
