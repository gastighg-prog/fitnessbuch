import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { useEvents } from '../../lib/queries/events'
import { useGroupMembers } from '../../lib/queries/groups'
import { today as getToday } from '../../lib/today'
import { useSession } from '../auth/useSession'
import { upcomingEvents, type ClubEvent } from '../../../shared/domain/club.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { addDays, monthRange, toLocalDate, weekdayOf } from '../../../shared/domain/week.ts'
import { Linie } from '../../ui/icons'
import { Umriss } from '../../ui/Umriss'
import { Kopf, Voll } from '../../ui/Voll'
import { EventCard } from './EventCard'
import { EventForm } from './EventForm'
import { datum as label } from '../../i18n/sprache'
import { de } from '../../i18n/de'

export function CalendarPage() {
  return <Voll name={de.club.calendar} ziel="/gruppen"><Kopf titel={de.club.calendar} /><Kalender /></Voll>
}

function Kalender() {
  const groupId = useParams().groupId!
  const [params] = useSearchParams()
  const { user } = useSession()
  const today = getToday()
  const events = useEvents(groupId)
  const members = useGroupMembers(groupId)
  const [month, setMonth] = useState(monthRange(today)[0])
  const [day, setDay] = useState<LocalDate | null>(null), [richtung, setRichtung] = useState(0)
  const [form, setForm] = useState<{ event?: ClubEvent } | null>(params.has('neu') ? {} : null)

  const all = events.data ?? []
  const onDay = (d: LocalDate) => all.filter((e) => toLocalDate(new Date(e.startsAt)) === d)
  const list = day ? onDay(day) : upcomingEvents(all, new Date())
  const [first, last] = monthRange(month)

  function showMonth(d: LocalDate, selected: LocalDate | null = null) {
    setRichtung(Math.sign(d.localeCompare(first)))
    setMonth(monthRange(d)[0])
    setDay(selected)
  }

  return (
    <>
      <section className="karteikarte">
        <div className="monat" style={{ margin: '0 0 12px' }}>
          <h2 aria-live="polite">{label(first, { month: 'long', year: 'numeric' })}</h2>
          <button className="rund" aria-label={de.events.previousMonth} onClick={() => showMonth(addDays(first, -1))}><Linie n="links" /></button>
          <button className="rund" aria-label={de.events.nextMonth} onClick={() => showMonth(addDays(last, 1))}><Linie n="weiter" /></button>
        </div>
        <div key={month} className={`monat-raster${richtung ? ' blaettert' : ''}`} style={{ '--r': richtung } as React.CSSProperties}>
          {de.plan.weekdaysShort.map((w) => <span key={w} aria-hidden="true">{w}</span>)}
          {Array.from({ length: Number(last.slice(8)) }, (_, i) => addDays(first, i)).map((d) => {
            const n = onDay(d).length
            return (
              <button key={d} className={['monat-tag', n > 0 && 'termin-da', d === today && 'heute'].filter(Boolean).join(' ')}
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
        <button className="leise breit" style={{ marginTop: 4 }} onClick={() => setForm({})}>{de.events.add}</button>
      )}

      <div className="reihe">
        <h2 className="gross2">{day ? label(day, { weekday: 'long', day: 'numeric', month: 'long' }) : de.events.upcoming}</h2>
        {day && <button className="textk" onClick={() => setDay(null)}>{de.events.all}</button>}
      </div>
      {!events.data && (events.isError ? <p className="error">{de.common.error}</p> : <Umriss hoehen={[132]} />)}
      {events.data && list.length === 0 && <p className="muted">{day ? de.events.noneOnDay : de.events.none}</p>}
      <div className="termine">
        {user && list.map((e) => (
          <EventCard key={e.id} event={e} members={members.data ?? []} userId={user.id}
            onEdit={e.createdBy === user.id ? () => { setForm({ event: e }); document.querySelector('.voll.on')?.scrollTo?.({ top: 0, behavior: 'smooth' }) } : undefined} />
        ))}
      </div>
    </>
  )
}
