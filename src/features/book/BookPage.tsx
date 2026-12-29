import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { useGroupData } from '../../lib/queries/groupData'
import { today as getToday } from '../../lib/today'
import { useSession } from '../auth/useSession'
import { zeigFoto } from '../foto/FotoEbene'
import { Umriss } from '../../ui/Umriss'
import { Kopf, Voll } from '../../ui/Voll'
import { WeekGrid } from './WeekGrid'
import { de } from '../../i18n/de'
import { datum } from '../../i18n/sprache'

export function BookPage() {
  return <Voll name={de.book.title} ziel="/gruppen"><Kopf titel={de.book.title} /><Buch /></Voll>
}

function Buch() {
  const { groupId } = useParams(), uid = useSession().user?.id
  const [weeksBack, setWeeksBack] = useState(4)
  const data = useGroupData(groupId, getToday(), weeksBack)
  if (data.loading) return <Umriss hoehen={[260, 260, 260]} />
  const name = (id: string) => (id === uid ? de.foto.deins : data.members.find((m) => m.userId === id)?.displayName ?? '?')
  return (
    <>
      {data.streak > 0 && <p className="muted" style={{ marginBottom: 16 }}>{de.club.serieLang(data.streak)}</p>}
      {data.weeks.map((w) => (
        <section key={w.weekStart} className="karteikarte">
          <h2>{de.book.week} {datum(w.weekStart, { day: 'numeric', month: 'long' })}</h2>
          <WeekGrid weekStart={w.weekStart} members={data.members} memberWeeks={w.memberWeeks} posts={w.posts} onOpen={(p, titel, k) => zeigFoto(p, name(p.userId), titel, k)} />
        </section>
      ))}
      <button className="leise zart breit" onClick={() => setWeeksBack(weeksBack + 4)}>{de.book.older}</button>
    </>
  )
}
