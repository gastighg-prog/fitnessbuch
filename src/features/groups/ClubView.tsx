import { Link, useNavigate } from 'react-router-dom'
import { useEvents } from '../../lib/queries/events'
import { useGroupData } from '../../lib/queries/groupData'
import type { Group } from '../../lib/queries/groups'
import { today as getToday } from '../../lib/today'
import { ranking, upcomingEvents } from '../../../shared/domain/club.ts'
import { weekProgress } from '../../../shared/domain/progress.ts'
import type { MemberWeek } from '../../../shared/domain/streak.ts'
import type { LocalDate, Post } from '../../../shared/domain/types.ts'
import { weekDays } from '../../../shared/domain/week.ts'
import { Avatar } from '../../ui/Avatar'
import { Knopf } from '../../ui/Knopf'
import { Linie } from '../../ui/icons'
import { Umriss } from '../../ui/Umriss'
import { postTitle } from '../book/titel'
import { Bild } from '../foto/Bild'
import { zeigFoto } from '../foto/FotoEbene'
import { Rolle } from '../home/Woche'
import { Crest } from './Crest'
import { ClubWahl } from '../home/ClubHeute'
import { EventCard } from './EventCard'
import { ladeEin } from './einladen'
import { de } from '../../i18n/de'

const HOEHEN = [240, 190, 262, 228, 210, 250]

/** Sieben kleine Felder: Foto, geplant, verpasst oder Pause */
function Mini({ start, today, woche, posts }: { start: LocalDate; today: LocalDate; woche?: MemberWeek; posts: Post[] }) {
  return (
    <span className="mini" aria-hidden="true">
      {weekDays(start).map((d) => {
        const p = posts.find((x) => x.takenOn === d), s = woche?.slots.find((x) => x.date === d)
        const klasse = p ? '' : !s ? 'ruhe' : s.state === 'joker' ? 'joker' : s.post ? 'quer' : d < today ? 'verpasst' : 'offen'
        return <span key={d} className={`bild ${klasse}`}>{p && <Bild post={p} />}</span>
      })}
    </span>
  )
}

export function ClubView({ group, userId }: { group: Group; userId: string }) {
  const today = getToday(), navigate = useNavigate()
  // gleicher Zeitraum wie auf Home, damit beide Seiten dieselben geladenen Daten nutzen
  const data = useGroupData(group.id, today, 5), events = useEvents(group.id)
  const calendar = `/gruppen/${group.id}/kalender`
  const members = data.loading ? [] : data.members, plans = data.loading ? [] : data.plans
  const wer = (id: string) => (id === userId ? de.common.you : members.find((m) => m.userId === id)?.displayName ?? '?')
  const next = events.data && upcomingEvents(events.data, new Date())[0]
  const neueste = data.loading ? [] : [...data.posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const week = data.loading ? null : data.weeks[0], progress = week && weekProgress(week.memberWeeks.flatMap((w) => w.slots))
  const cover = neueste[0]

  return (
    <>
      <section className={`cover${cover ? '' : ' ohne'}`} data-bild={cover ? 'dunkel' : 'hell'}>
        {cover ? <Bild post={cover} gross /> : <span className="sucher" aria-hidden="true"><i /><i /><i /><i /></span>}
        {group.createdBy === userId && <button className="rund" aria-label={de.club.edit} onClick={() => void navigate(`/gruppen/${group.id}/bearbeiten`)}><Linie n="stift" /></button>}
        <div className="txt">
          <Crest color={group.crestColor} icon={group.crestIcon} size={54} />
          <h1>{group.name}</h1>
          {!data.loading && <p>{[de.club.memberCount(members.length), data.streak > 0 && de.club.serie(data.streak)].filter(Boolean).join(', ')}</p>}
          <div className="knoepfe">
            <Knopf className="glas" tun={() => ladeEin(group.id, userId)}>{de.groups.invite}</Knopf>
            <Link to={calendar} className="glas">{de.club.calendar}</Link>
          </div>
        </div>
      </section>
      <ClubWahl />

      <div className="pad">
        {next ? <EventCard event={next} members={members} userId={userId} />
          : events.data && (
            <div className="fehlt" style={{ marginTop: 24 }}><p>{de.club.noNext}</p><Link className="leise" to={`${calendar}?neu=1`}>{de.events.add}</Link></div>
          )}
        {data.loading && <Umriss hoehen={[44, 44, 44, 240]} />}
        {week && progress && (
          <>
            <div className="reihe"><h2>{de.home.thisWeek}</h2>{progress.planned > 0 && <p className="zahl"><Rolle n={progress.done} /><small>{de.home.von(progress.planned)}</small></p>}</div>
            <ol className="liste">
              {ranking(week.memberWeeks, week.posts).map((r) => (
                <li key={r.userId} className={r.userId === userId ? 'ich' : undefined}>
                  <span className="platz">{r.place}</span>
                  <div><strong>{wer(r.userId)}</strong><small>{r.planned > 0 ? de.home.ofPlanned(r.done, r.planned) : de.club.trainings(r.trainings)}</small></div>
                  <Mini start={week.weekStart} today={today} woche={week.memberWeeks.find((w) => w.userId === r.userId)} posts={week.posts.filter((p) => p.userId === r.userId)} />
                </li>
              ))}
            </ol>
            <div className="reihe"><h2>{de.club.photos}</h2>{neueste.length > 0 && <Link className="textk" to={`/buch/${group.id}`}>{de.book.title}</Link>}</div>
            {neueste.length === 0 && <p className="muted">{de.club.noPhotos}</p>}
            <div className="wand">
              {neueste.slice(0, 12).map((p, i) => (
                <button key={p.id} style={{ height: HOEHEN[i % HOEHEN.length] }} aria-label={`${de.book.photoOf} ${wer(p.userId)}: ${postTitle(p, plans)}`}
                  onClick={(e) => zeigFoto(p, p.userId === userId ? de.foto.deins : wer(p.userId), postTitle(p, plans), e.currentTarget)}><Bild post={p} /></button>
              ))}
            </div>
          </>
        )}
        <details className="mitglieder">
          <summary>{de.groups.members}<Linie n="weiter" /></summary>
          <ul>{members.map((m) => <li key={m.userId}><Avatar path={m.avatarPath} name={m.displayName} />{wer(m.userId)}</li>)}</ul>
          <Link to="/gruppen/neu" className="textk">{de.club.found}</Link>
          <Link to={`/gruppen/${group.id}/verlassen`} className="textk">{de.groups.leave}</Link>
        </details>
      </div>
    </>
  )
}
