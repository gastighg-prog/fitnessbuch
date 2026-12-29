import { useState, type ReactNode } from 'react'
import { useRsvp } from '../../lib/queries/events'
import type { Member } from '../../lib/queries/groups'
import { upcomingEvents, type ClubEvent } from '../../../shared/domain/club.ts'
import { TIME_ZONE } from '../../../shared/domain/types.ts'
import { Avatar } from '../../ui/Avatar'
import { Knopf } from '../../ui/Knopf'
import { toast } from '../../ui/toast'
import { de } from '../../i18n/de'

const teil = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString(de.common.gebiet, { timeZone: TIME_ZONE, ...o }).replace('.', '')

/** Ein Termin als Startnummer mit Abriss; `onEdit` gibt es nur für den Ersteller. */
export function EventCard({ event, members, userId, onEdit, mehr }: { event: ClubEvent; members: Member[]; userId: string; onEdit?: () => void; mehr?: ReactNode }) {
  const rsvp = useRsvp(event.groupId, userId)
  const joined = event.going.includes(userId)
  const going = members.filter((m) => event.going.includes(m.userId))
  const open = upcomingEvents([event], new Date()).length > 0
  const [auf, setAuf] = useState(false), namen = going.map((m) => m.displayName).join(', ')
  return (
    <article className="termin">
      <div className="tag">{teil(event.startsAt, { weekday: 'short' })}<b>{teil(event.startsAt, { day: 'numeric' })}</b>{teil(event.startsAt, { month: 'short' })}</div>
      <div className="was">
        <h3>{event.title}</h3>
        <p>{[de.common.uhr(teil(event.startsAt, { hour: '2-digit', minute: '2-digit' })), event.location].filter(Boolean).join(', ')}</p>
        {event.note && <p className="notiz">{event.note}</p>}
        <div className="dabei">
          {/* antippen fächert die Köpfe auf und zeigt die Namen */}
          <button className={`wer${auf ? ' auf' : ''}`} aria-label={de.events.going(namen, going.length)} aria-expanded={auf} disabled={!going.length} onClick={() => setAuf(!auf)}>
            {going.slice(0, 5).map((m) => <Avatar key={m.userId} path={m.avatarPath} name={m.displayName} size={30} />)}{going.length > 5 && <span className="plus">+{going.length - 5}</span>}
          </button>
          {open && (
            <Knopf className={`leise${joined ? ' ja' : ''}`} aria-pressed={joined}
              tun={() => rsvp.mutateAsync({ eventId: event.id, going: !joined }).then(() => (joined ? undefined : true), () => { toast(de.common.error); return false })}>{joined ? de.events.joined : de.events.join}</Knopf>
          )}
        </div>
        <div className={`werliste${auf ? ' auf' : ''}`} aria-hidden="true"><p>{namen}</p></div>
      </div>
      {onEdit ? <button className="mehr" onClick={onEdit}>{de.events.edit}</button> : mehr}
    </article>
  )
}
