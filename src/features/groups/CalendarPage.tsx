import { useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { useEvents } from '../../lib/queries/events'
import { useGroupMembers } from '../../lib/queries/groups'
import { today as getToday } from '../../lib/today'
import { useSession } from '../auth/useSession'
import { upcomingEvents, type ClubEvent } from '../../../shared/domain/club.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { addDays, monthRange, toLocalDate, weekdayOf } from '../../../shared/domain/week.ts'
import { EventCard } from './EventCard'
import { EventForm } from './EventForm'
import { de } from '../../i18n/de'

const label = (d: LocalDate, options: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString('de-DE', options)

export function CalendarPage() {
  const groupId = useParams().groupId!
  const [params] = useSearchParams()
  const { user } = useSession()
  const today = getToday()
  const events = useEvents(groupId)
  const members = useGroupMembers(groupId)
  const [month, setMonth] = useState(monthRange(today)[0])
  const [day, setDay] = useState<LocalDate | null>(null)
  const [form, setForm] = useState<{ event?: ClubEvent } | null>(params.has('neu') ? {} : null)

  const all = events.data ?? []
  const onDay = (d: LocalDate) => all.filter((e) => toLocalDate(new Date(e.startsAt)) === d)
  const list = day ? onDay(day) : upcomingEvents(all, new Date())
  const [first, last] = monthRange(month)

  function showMonth(d: LocalDate, selected: LocalDate | null = null) {
    setMonth(monthRange(d)[0])
    setDay(selected)
  }

  return (
    <main className="page">
      <Link to={`/gruppen?g=${groupId}`} className="back-link">← {de.nav.groups}</Link>
      <header className="page-header"><h1>{de.club.calendar}</h1></header>

      <section className="card">
        <div className="month-head">
          <button className="icon-btn" aria-label={de.events.previousMonth} onClick={() => showMonth(addDays(first, -1))}>‹</button>
          <h2 className="card-title" aria-live="polite">{label(first, { month: 'long', year: 'numeric' })}</h2>
          <button className="icon-btn" aria-label={de.events.nextMonth} onClick={() => showMonth(addDays(last, 1))}>›</button>
        </div>
        <div className="month-grid">
          {de.plan.weekdaysShort.map((w) => <span key={w} className="muted" aria-hidden="true">{w}</span>)}
          {Array.from({ length: Number(last.slice(8)) }, (_, i) => addDays(first, i)).map((d) => {
            const n = onDay(d).length
            return (
              <button key={d} className={['month-day', n > 0 && 'has-event', d === today && 'today'].filter(Boolean).join(' ')}
                style={d === first ? { gridColumnStart: weekdayOf(d) } : undefined}
                aria-label={de.events.dayLabel(label(d, { day: 'numeric', month: 'long' }), n)}
                aria-pressed={d === day} aria-current={d === today ? 'date' : undefined}
                onClick={() => setDay(d === day ? null : d)}>
                {Number(d.slice(8))}
              </button>
            )
          })}
        </div>
      </section>

      {form && user ? (
        <EventForm key={form.event?.id ?? 'neu'} groupId={groupId} userId={user.id} today={today} event={form.event}
          day={day && day >= today ? day : today}
          onClose={(saved) => { setForm(null); if (saved) showMonth(saved, saved) }} />
      ) : (
        <button className="calendar-add" onClick={() => setForm({})}>{de.events.add}</button>
      )}

      <div className="card-head">
        <h2 className="section-title">{day ? label(day, { weekday: 'long', day: 'numeric', month: 'long' }) : de.events.upcoming}</h2>
        {day && <button className="secondary small-btn" onClick={() => setDay(null)}>{de.events.all}</button>}
      </div>
      {!events.data && <p className={events.isError ? 'error' : 'muted'}>{events.isError ? de.common.error : de.common.loading}</p>}
      {events.data && list.length === 0 && <p className="muted">{day ? de.events.noneOnDay : de.events.none}</p>}
      {user && list.map((e) => (
        <EventCard key={e.id} event={e} members={members.data ?? []} userId={user.id}
          onEdit={e.createdBy === user.id ? () => { setForm({ event: e }); window.scrollTo?.({ top: 0 }) } : undefined} />
      ))}
    </main>
  )
}
