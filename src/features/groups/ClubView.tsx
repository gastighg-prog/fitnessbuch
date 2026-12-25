import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useEvents } from '../../lib/queries/events'
import { useGroupData } from '../../lib/queries/groupData'
import type { Group } from '../../lib/queries/groups'
import { today as getToday } from '../../lib/today'
import { ranking, upcomingEvents } from '../../../shared/domain/club.ts'
import { weekProgress } from '../../../shared/domain/progress.ts'
import type { Post } from '../../../shared/domain/types.ts'
import { Avatar } from '../../ui/Avatar'
import { postTitle } from '../book/BookPage'
import { Photo } from '../book/Photo'
import { PhotoView } from '../book/PhotoView'
import { ClubHead } from './ClubHead'
import { EventCard } from './EventCard'
import { de } from '../../i18n/de'

export function ClubView({ group, userId }: { group: Group; userId: string }) {
  // gleicher Zeitraum wie auf Home, damit beide Seiten dieselben geladenen Daten nutzen
  const data = useGroupData(group.id, getToday(), 5)
  const events = useEvents(group.id)
  const [open, setOpen] = useState<Post | null>(null)
  const calendar = `/gruppen/${group.id}/kalender`
  const next = events.data && upcomingEvents(events.data, new Date())[0]

  const members = data.loading ? [] : data.members
  const member = (id: string) => members.find((m) => m.userId === id)
  const plans = data.loading ? [] : data.plans
  const week = data.loading ? null : data.weeks[0]
  const progress = week && weekProgress(week.memberWeeks.flatMap((w) => w.slots))
  const photos = data.loading ? [] : [...data.posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8)

  return (
    <>
      <ClubHead key={group.id} group={group} userId={userId} memberCount={data.loading ? undefined : members.length} />

      {next && <EventCard event={next} members={members} userId={userId} heading={de.club.next[next.kind]} />}
      {!next && (
        <section className="card">
          <h2 className="card-title">{de.club.next.training}</h2>
          {events.data
            ? <><p className="muted">{de.club.noNext}</p><Link to={`${calendar}?neu=1`}>{de.events.add}</Link></>
            : <p className={events.isError ? 'error' : 'muted'}>{events.isError ? de.common.error : de.common.loading}</p>}
        </section>
      )}
      <Link to={calendar} className="card row-link">{de.club.calendar}</Link>

      {data.loading && <p className="muted">{de.common.loading}</p>}
      {week && progress && (
        <>
          <section className="card">
            <h2 className="card-title">{de.home.groupWeek}</h2>
            {progress.planned === 0 ? <p className="muted">{de.club.nothingPlanned}</p> : (
              <>
                <p className="club-progress">{de.club.progressOf(progress.done, progress.planned)}</p>
                <div className="bar" role="progressbar" aria-label={de.home.groupWeek} aria-valuemin={0} aria-valuemax={progress.planned}
                  aria-valuenow={progress.done} aria-valuetext={de.club.progressOf(progress.done, progress.planned)}>
                  <span style={{ width: `${(progress.done / progress.planned) * 100}%` }} />
                </div>
              </>
            )}
          </section>

          <section className="card">
            <h2 className="card-title">{de.club.ranking}</h2>
            <ul className="ranking">
              {ranking(week.memberWeeks, week.posts).map((r) => (
                <li key={r.userId}>
                  <span className="ranking-place">{r.place}</span>
                  <Avatar path={member(r.userId)?.avatarPath} name={member(r.userId)?.displayName ?? '?'} size={36} />
                  <span className="ranking-name">
                    <strong className="truncate">{r.userId === userId ? 'Du' : member(r.userId)?.displayName}</strong>
                    {r.planned > 0 && <span className="muted">{de.club.ofPlan(r.done, r.planned)}</span>}
                  </span>
                  <span className="ranking-count">{de.club.trainings(r.trainings)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <div className="card-head">
              <h2 className="card-title">{de.club.photos}</h2>
              <Link to={`/buch/${group.id}`}>{de.book.title} →</Link>
            </div>
            {photos.length === 0 && <p className="muted">{de.club.noPhotos}</p>}
            <div className="photo-row">
              {photos.map((p) => (
                <button key={p.id} className="photo-btn" onClick={() => setOpen(p)}
                  aria-label={`${de.book.photoOf} ${member(p.userId)?.displayName ?? '?'}: ${postTitle(p, plans)}`}>
                  <Photo post={p} size="full" />
                </button>
              ))}
            </div>
          </section>
          {open && <PhotoView post={open} author={member(open.userId)?.displayName ?? '?'} title={postTitle(open, plans)} onClose={() => setOpen(null)} />}
        </>
      )}
    </>
  )
}
