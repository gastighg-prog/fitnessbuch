import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMyGroups } from '../../lib/queries/groups'
import { useGroupData } from '../../lib/queries/groupData'
import { today as getToday } from '../../lib/today'
import { useSession } from '../auth/useSession'
import { WeekGrid } from '../book/WeekGrid'
import { PhotoView } from '../book/PhotoView'
import { postTitle } from '../book/BookPage'
import type { Post, SessionSlot } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'
import { TodayActions } from './TodayActions'
import { InstallHint } from '../push/InstallHint'
import { PendingBanner } from './PendingBanner'
import { useOutboxStatus } from '../../lib/sync'
import { PageHeader } from '../../ui/PageHeader'
import { monthDots, weekProgress } from '../../../shared/domain/progress.ts'
import { MonthDots, ProgressRing, StreakTile } from './HomeTiles'

const ICON: Record<SessionSlot['state'], string> = { offen: '○', verpasst: '◌', luecke: '▢', joker: '🃏', erledigt: '✓', ausgewichen: '✓' }

function GroupHome({ groupId }: { groupId: string }) {
  const { user } = useSession()
  const today = getToday()
  // 5 Wochen zurück, damit der Punkte-Kalender den ganzen Monat hat
  const data = useGroupData(groupId, today, 5)
  const [open, setOpen] = useState<Post | null>(null)
  if (data.loading) return <p className="muted">{de.common.loading}</p>
  const week = data.weeks[0]
  const mine = week.memberWeeks.find((w) => w.userId === user?.id)?.slots ?? []
  const todayPosts = (uid: string) => data.posts.filter((p) => p.userId === uid && p.takenOn === today)
  const month = new Date(`${today}T12:00:00`).toLocaleDateString('de-DE', { month: 'long' })

  return (
    <>
      <div className="tile-row">
        <ProgressRing {...weekProgress(mine)} />
        <StreakTile weeks={data.streak} />
      </div>
      <MonthDots dots={monthDots(data.posts, user?.id ?? '', today)} label={month} />
      <section className="card">
        <h2 className="card-title">{de.home.today}</h2>
        {data.members.map((m) => {
          const allSlots = week.memberWeeks.find((w) => w.userId === m.userId)?.slots ?? []
          const slots = allSlots.filter((s) => s.date === today)
          return (
            <div key={m.userId} className="today-row">
              <span className="today-text">
                <strong className="truncate today-name">{m.userId === user?.id ? 'Du' : m.displayName}</strong>{' '}
                {slots.length === 0 && todayPosts(m.userId).length === 0 && <span className="muted">{de.home.nothingToday}</span>}
                {slots.map((s) => <span key={s.session.id}>{s.session.name} {ICON[s.state]} </span>)}
                {todayPosts(m.userId).filter((p) => !p.planSessionId || p.forDate !== today).map((p) => (
                  <span key={p.id}>{postTitle(p, data.plans)} ✓ </span>
                ))}
              </span>
              <TodayActions memberId={m.userId} isMe={m.userId === user?.id} weekSlots={allSlots} jokers={data.jokers} today={today} />
            </div>
          )
        })}
      </section>
      <section className="card">
        <div className="card-head">
          <h2 className="card-title">{de.home.groupWeek}</h2>
          <Link to={`/buch/${groupId}`}>{de.book.title} →</Link>
        </div>
        <WeekGrid weekStart={week.weekStart} members={data.members} memberWeeks={week.memberWeeks} posts={week.posts} onOpen={setOpen} />
      </section>
      {open && <PhotoView post={open} author={data.members.find((m) => m.userId === open.userId)?.displayName ?? '?'} title={postTitle(open, data.plans)} onClose={() => setOpen(null)} />}
    </>
  )
}

export function HomePage() {
  const { profile } = useSession()
  const groups = useMyGroups()
  const outbox = useOutboxStatus()
  const [selected, setSelected] = useState<string | null>(null)
  if (!groups.data) return <p className="page muted">{de.common.loading}</p>
  if (groups.data.length === 0) {
    return <main className="page"><p>{de.home.noGroup}</p><Link to="/gruppen"><button>{de.groups.create}</button></Link></main>
  }
  const gid = selected ?? groups.data[0].id
  return (
    <main className="page">
      <PageHeader title={de.home.thisWeek} subtitle={profile?.display_name ? de.home.greeting(profile.display_name.split(' ')[0]) : undefined} plus />
      <InstallHint />
      <PendingBanner count={outbox.count} dropped={outbox.dropped} onDismiss={outbox.dismiss} />
      {groups.data.length > 1 && (
        <select aria-label={de.groups.title} value={gid} onChange={(e) => setSelected(e.target.value)} className="group-select">
          {groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      )}
      <GroupHome groupId={gid} />
    </main>
  )
}
