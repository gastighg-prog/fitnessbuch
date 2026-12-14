import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useMyGroups } from '../../lib/queries/groups'
import { useGroupData } from '../../lib/queries/groupData'
import { today as getToday } from '../../lib/today'
import { useSession } from '../auth/useSession'
import { WeekGrid } from '../book/WeekGrid'
import { PhotoView } from '../book/PhotoView'
import { StreakBadge } from '../book/StreakBadge'
import { postTitle } from '../book/BookPage'
import type { Post, SessionSlot } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'
import { TodayActions } from './TodayActions'
import { InstallHint } from '../push/InstallHint'
import { PendingBanner } from './PendingBanner'
import { useOutboxStatus } from '../../lib/sync'

const ICON: Record<SessionSlot['state'], string> = { offen: '○', verpasst: '◌', luecke: '▢', joker: '🃏', erledigt: '✓', ausgewichen: '✓' }

function GroupHome({ groupId, groupName }: { groupId: string; groupName: string }) {
  const { user } = useSession()
  const today = getToday()
  const data = useGroupData(groupId, today, 0)
  const [open, setOpen] = useState<Post | null>(null)
  if (data.loading) return <p className="muted">{de.common.loading}</p>
  const week = data.weeks[0]
  const todayPosts = (uid: string) => data.posts.filter((p) => p.userId === uid && p.takenOn === today)

  return (
    <>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <strong>{de.home.today}, {new Date().toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' })}</strong>
          <StreakBadge weeks={data.streak} />
        </div>
        <p className="muted" style={{ margin: '4px 0 8px' }}>{groupName}</p>
        {data.members.map((m) => {
          const allSlots = week.memberWeeks.find((w) => w.userId === m.userId)?.slots ?? []
          const slots = allSlots.filter((s) => s.date === today)
          return (
            <div key={m.userId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '4px 0' }}>
              <span>
                {m.userId === user?.id ? 'Du' : m.displayName}:{' '}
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
        <p><Link to="/post"><button style={{ width: '100%' }}>{de.home.postButton}</button></Link></p>
      </section>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <strong>{de.home.thisWeek}</strong>
          <Link to={`/buch/${groupId}`}>{de.book.title} →</Link>
        </div>
        <WeekGrid weekStart={week.weekStart} members={data.members} memberWeeks={week.memberWeeks} posts={week.posts} onOpen={setOpen} />
      </section>
      {open && <PhotoView post={open} author={data.members.find((m) => m.userId === open.userId)?.displayName ?? '?'} title={postTitle(open, data.plans)} onClose={() => setOpen(null)} />}
    </>
  )
}

export function HomePage() {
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
      <InstallHint />
      <PendingBanner count={outbox.count} dropped={outbox.dropped} onDismiss={outbox.dismiss} />
      {groups.data.length > 1 && (
        <select aria-label={de.groups.title} value={gid} onChange={(e) => setSelected(e.target.value)} style={{ marginBottom: 12 }}>
          {groups.data.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </select>
      )}
      <GroupHome groupId={gid} groupName={groups.data.find((g) => g.id === gid)!.name} />
    </main>
  )
}
