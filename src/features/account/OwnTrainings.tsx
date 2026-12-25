import { useState } from 'react'
import { usePlansOf } from '../../lib/queries/plan'
import { useActivity } from '../../lib/queries/posts'
import { today as getToday } from '../../lib/today'
import { ownStats } from '../../../shared/domain/stats.ts'
import { addDays, weekStart } from '../../../shared/domain/week.ts'
import type { Post } from '../../../shared/domain/types.ts'
import { postTitle } from '../book/BookPage'
import { Photo } from '../book/Photo'
import { PhotoView } from '../book/PhotoView'
import { de } from '../../i18n/de'

const PAGE = 12

/** Eigene Zahlen und eigene Fotos. */
export function OwnTrainings({ userId, name }: { userId: string; name: string }) {
  const today = getToday()
  const plans = usePlansOf([userId])
  // shortcut: Supabase liefert höchstens 1000 Zeilen je Abfrage, seitenweise laden ab 1000 eigenen Trainings
  const activity = useActivity([userId], '2000-01-01', addDays(weekStart(today), 6))
  const [shown, setShown] = useState(PAGE)
  const [open, setOpen] = useState<Post | null>(null)

  if (!plans.data || !activity.data) {
    const failed = plans.isError || activity.isError
    return <p className={failed ? 'error' : 'muted'}>{failed ? de.common.error : de.common.loading}</p>
  }
  const { posts, jokers } = activity.data
  const stats = ownStats(posts, plans.data, jokers, userId, today)
  const newest = [...posts].sort((a, b) => b.takenOn.localeCompare(a.takenOn) || b.createdAt.localeCompare(a.createdAt))
  const title = (p: Post) => postTitle(p, plans.data)

  return (
    <>
      <h2 className="section-title">{de.account.statsTitle}</h2>
      <dl className="card stats">
        <div><dt>{de.account.stats.total}</dt><dd>{stats.total}</dd></div>
        <div><dt>{de.account.stats.month}</dt><dd>{stats.thisMonth}</dd></div>
        <div><dt>{de.account.stats.streak}</dt><dd>{stats.longestStreak}</dd></div>
      </dl>
      <h2 className="section-title">{de.account.photos}</h2>
      {newest.length === 0 && <p className="muted">{de.account.noPhotos}</p>}
      <div className="photo-grid">
        {newest.slice(0, shown).map((p) => (
          <button key={p.id} className="photo-btn" onClick={() => setOpen(p)}
            aria-label={de.account.photoFrom(p.takenOn.split('-').reverse().join('.'), title(p))}>
            <Photo post={p} size="full" />
          </button>
        ))}
      </div>
      {newest.length > shown && (
        <button className="secondary" style={{ width: '100%' }} onClick={() => setShown(shown + PAGE)}>{de.account.morePhotos}</button>
      )}
      {open && <PhotoView post={open} author={name} title={title(open)} onClose={() => setOpen(null)} />}
    </>
  )
}
