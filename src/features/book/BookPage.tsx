import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useGroupData } from '../../lib/queries/groupData'
import { today as getToday } from '../../lib/today'
import { WeekGrid } from './WeekGrid'
import { PhotoView } from './PhotoView'
import { StreakBadge } from './StreakBadge'
import type { Post } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

export function postTitle(p: Post, plans: { id: string; name: string }[]): string {
  return plans.find((s) => s.id === p.planSessionId)?.name ?? de.book.extra
}

export function BookPage() {
  const { groupId } = useParams()
  const [weeksBack, setWeeksBack] = useState(4)
  const [open, setOpen] = useState<Post | null>(null)
  const data = useGroupData(groupId, getToday(), weeksBack)
  if (data.loading) return <p className="page muted">{de.common.loading}</p>
  const name = (uid: string) => data.members.find((m) => m.userId === uid)?.displayName ?? '?'

  return (
    <main className="page">
      <h1>{de.book.title} <StreakBadge weeks={data.streak} /></h1>
      {data.weeks.map((w) => (
        <section key={w.weekStart} className="card">
          <h3>{de.book.week} {new Date(w.weekStart).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' })}</h3>
          <WeekGrid weekStart={w.weekStart} members={data.members} memberWeeks={w.memberWeeks} posts={w.posts} onOpen={setOpen} />
        </section>
      ))}
      <button className="secondary" onClick={() => setWeeksBack(weeksBack + 4)}>{de.book.older}</button>
      {open && <PhotoView post={open} author={name(open.userId)} title={postTitle(open, data.plans)} onClose={() => setOpen(null)} />}
    </main>
  )
}
