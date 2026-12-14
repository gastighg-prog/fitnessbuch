import type { LocalDate, Post, SessionSlot } from '../../../shared/domain/types.ts'
import type { MemberWeek } from '../../../shared/domain/streak.ts'
import { weekDays, weekdayOf } from '../../../shared/domain/week.ts'
import { Photo } from './Photo'
import { de } from '../../i18n/de'

interface Props {
  weekStart: LocalDate
  members: { userId: string; displayName: string }[]
  memberWeeks: MemberWeek[]
  posts: Post[]
  onOpen: (p: Post) => void
}

const short = (d: LocalDate) => de.plan.weekdaysShort[weekdayOf(d) - 1]

function Mark({ slot }: { slot: SessionSlot }) {
  const name = slot.session.name
  switch (slot.state) {
    case 'erledigt':
      return null
    case 'ausgewichen':
      return <small className="muted" title={name}>{`${de.book.movedTo} ${short(slot.post!.takenOn)}`}</small>
    case 'joker':
      return <span aria-label={`Joker: ${name}`} title={`${name} (${slot.joker!.reason})`}>🃏</span>
    case 'luecke':
      return <span aria-label={`Lücke: ${name}`} title={name} style={{ display: 'inline-block', width: 20, height: 26, border: '2px dashed #ff6b6b', borderRadius: 4 }} />
    case 'verpasst':
      return <span aria-label={`verpasst: ${name}`} title={name} style={{ opacity: 0.5 }}>◌</span>
    case 'offen':
      return <span aria-label={`offen: ${name}`} title={name}>○</span>
  }
}

export function WeekGrid({ weekStart, members, memberWeeks, posts, onOpen }: Props) {
  const days = weekDays(weekStart)
  const sessionName = (p: Post) => {
    for (const mw of memberWeeks) for (const s of mw.slots) if (s.post?.id === p.id || s.session.id === p.planSessionId) return s.session.name
    return de.book.extra
  }
  return (
    <table style={{ width: '100%', borderCollapse: 'collapse', tableLayout: 'fixed' }}>
      <thead>
        <tr>
          <th style={{ width: 64 }} />
          {days.map((d) => <th key={d} className="muted" style={{ fontWeight: 400 }}>{short(d)}</th>)}
        </tr>
      </thead>
      <tbody>
        {members.map((m) => {
          const slots = memberWeeks.find((w) => w.userId === m.userId)?.slots ?? []
          return (
            <tr key={m.userId}>
              <th style={{ textAlign: 'left', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.displayName}</th>
              {days.map((d) => (
                <td key={d} style={{ verticalAlign: 'top', textAlign: 'center', padding: 2 }}>
                  {posts.filter((p) => p.userId === m.userId && p.takenOn === d).map((p) => (
                    <button key={p.id} aria-label={`${de.book.photoOf} ${m.displayName}: ${sessionName(p)}`}
                      onClick={() => onOpen(p)} style={{ padding: 0, background: 'none' }}>
                      <Photo post={p} size="thumb" />
                    </button>
                  ))}
                  {slots.filter((s) => s.date === d).map((s) => <div key={s.session.id}><Mark slot={s} /></div>)}
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
