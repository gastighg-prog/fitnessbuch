import type { LocalDate, Post, SessionSlot } from '../../../shared/domain/types.ts'
import type { MemberWeek } from '../../../shared/domain/streak.ts'
import { weekDays, weekdayOf } from '../../../shared/domain/week.ts'
import { Bild } from '../foto/Bild'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

interface Props {
  weekStart: LocalDate
  members: { userId: string; displayName: string }[]
  memberWeeks: MemberWeek[]
  posts: Post[]
  onOpen: (p: Post, titel: string, kachel: Element) => void
}

const short = (d: LocalDate) => de.plan.weekdaysShort[weekdayOf(d) - 1]
const KLASSE: Partial<Record<SessionSlot['state'], string>> = { joker: 'joker', luecke: 'verpasst', verpasst: 'verpasst', offen: 'offen' }

function Mark({ slot }: { slot: SessionSlot }) {
  if (slot.state === 'erledigt') return null
  if (slot.state === 'ausgewichen') return <small title={wort(slot.session.name)}>{`${de.book.movedTo} ${short(slot.post!.takenOn)}`}</small>
  return <span className={`bild ${KLASSE[slot.state]}`} role="img" aria-label={`${de.book.states[slot.state]}: ${wort(slot.session.name)}`} title={wort(slot.session.name)} />
}

export function WeekGrid({ weekStart, members, memberWeeks, posts, onOpen }: Props) {
  const days = weekDays(weekStart)
  const sessionName = (p: Post) => {
    for (const mw of memberWeeks) for (const s of mw.slots) if (s.post?.id === p.id || s.session.id === p.planSessionId) return wort(s.session.name)
    return de.book.extra
  }
  return (
    <table className="wochenraster">
      <thead><tr><th />{days.map((d) => <th key={d}>{short(d)}</th>)}</tr></thead>
      <tbody>
        {members.map((m) => {
          const slots = memberWeeks.find((w) => w.userId === m.userId)?.slots ?? []
          return (
            <tr key={m.userId}>
              <th>{m.displayName}</th>
              {days.map((d) => (
                <td key={d}>
                  {posts.filter((p) => p.userId === m.userId && p.takenOn === d).map((p) => (
                    <button key={p.id} className="bild" aria-label={`${de.book.photoOf} ${m.displayName}: ${sessionName(p)}`} onClick={(e) => onOpen(p, sessionName(p), e.currentTarget)}><Bild post={p} /></button>
                  ))}
                  {slots.filter((s) => s.date === d).map((s) => <Mark key={s.session.id} slot={s} />)}
                </td>
              ))}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
