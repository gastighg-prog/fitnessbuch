import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useGroupData } from '../../lib/queries/groupData'
import type { Meine } from '../../lib/meine'
import { useStempel } from '../../lib/queries/stempel'
import { TIME_ZONE, type Post } from '../../../shared/domain/types.ts'
import { weekProgress } from '../../../shared/domain/progress.ts'
import { postTitle } from '../book/titel'
import { Bild, StempelAuf } from '../foto/Bild'
import { zeigFoto } from '../foto/FotoEbene'
import { EinladungEinfuegen } from '../groups/EinladungEinfuegen'
import { useClub, waehleClub } from '../groups/useClub'
import { nudge } from '../push/usePush'
import { Avatar } from '../../ui/Avatar'
import { Knopf } from '../../ui/Knopf'
import { toast } from '../../ui/toast'
import { Umriss } from '../../ui/Umriss'
import { de } from '../../i18n/de'

const uhr = (iso: string) => new Date(iso).toLocaleTimeString(de.common.gebiet, { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' })

/** Auswahl, wenn jemand in mehreren Clubs ist */
export function ClubWahl() {
  const { clubs, club } = useClub()
  if (clubs.length < 2) return null
  return (
    <div className="wahlreihe clubwahl" role="group" aria-label={de.groups.title}>
      {clubs.map((g) => <button key={g.id} aria-pressed={g.id === club?.id} onClick={() => waehleClub(g.id)}>{g.name}</button>)}
    </div>
  )
}

export function ClubHeute({ m }: { m: Meine }) {
  const { groups, club } = useClub(), navigate = useNavigate()
  if (!groups.data) return null
  if (!club) {
    return (
      <div className="pad">
        <div className="leerraum" style={{ marginTop: 28 }}>
          <h2>{de.club.keiner}</h2><p>{de.club.keinerText}</p>
          <div className="nebeneinander"><button className="leise" onClick={() => void navigate('/gruppen/neu')}>{de.club.found}</button><EinladungEinfuegen /></div>
        </div>
      </div>
    )
  }
  return <><ClubWahl /><Drinnen key={club.id} m={m} clubId={club.id} clubName={club.name} /></>
}

function Anstupsen({ userId }: { userId: string }) {
  const [fertig, setFertig] = useState(false)
  if (fertig) return <button className="leise zart" disabled>{de.push.nudged}</button>
  return (
    <Knopf className="leise" tun={async () => {
      if ((await nudge(userId)) === 'error') { toast(de.push.nudgeFehler); return false }
      setTimeout(() => setFertig(true), 1200)
      return true
    }}>{de.push.nudge}</Knopf>
  )
}

function Drinnen({ m, clubId, clubName }: { m: Meine; clubId: string; clubName: string }) {
  // gleicher Zeitraum wie im Club, damit beide Seiten dieselben geladenen Daten nutzen
  const data = useGroupData(clubId, m.heute, 5), stempel = useStempel().data ?? []
  if (data.loading) return <div className="pad"><div className="reihe"><h2>{de.club.heute}</h2></div><Umriss hoehen={[312, 312]} quer /></div>
  const wer = (id: string) => data.members.find((x) => x.userId === id)
  const woche = data.weeks[0], heute = data.posts.filter((p) => p.takenOn === m.heute && p.userId !== m.uid).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const fehlt = woche.memberWeeks.filter((w) => w.userId !== m.uid && w.slots.some((s) => s.date === m.heute && s.state === 'offen')).slice(0, 3)
  // wer dein Foto zuletzt gestempelt hat
  const meine = new Map(m.posts.filter((p) => p.takenOn >= m.tage[0].date).map((p) => [p.id, p])), letzter = stempel.findLast((s) => meine.has(s.postId) && wer(s.userId))
  const { done, planned } = weekProgress(woche.memberWeeks.flatMap((w) => w.slots))
  const geschafft = woche.memberWeeks.flatMap((w) => w.slots).map((s) => s.post).filter((p): p is Post => !!p).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const titel = (p: Post) => postTitle(p, data.plans)

  return (
    <>
      <div className="pad"><div className="reihe"><h2>{de.club.heute}</h2></div></div>
      {heute.length > 0 && (
        <div className="karten">
          {heute.map((p) => (
            <button key={p.id} className="karte" aria-label={`${de.book.photoOf} ${wer(p.userId)?.displayName}: ${titel(p)}`}
              onClick={(e) => zeigFoto(p, wer(p.userId)?.displayName ?? '?', titel(p), e.currentTarget)}>
              <Bild post={p} />
              <span><strong>{wer(p.userId)?.displayName}</strong>{titel(p)}, {de.common.uhr(uhr(p.createdAt))}</span>
              <StempelAuf postId={p.id} />
            </button>
          ))}
        </div>
      )}
      <div className="pad">
        {heute.length === 0 && fehlt.length === 0 && <p className="muted">{data.members.length < 2 ? de.club.nurDu : de.club.heuteNichts}</p>}
        {fehlt.map((w) => (
          <div key={w.userId} className="fehlt">
            <Avatar path={wer(w.userId)?.avatarPath} name={wer(w.userId)?.displayName ?? '?'} />
            <p>{de.club.nochKeinFoto(wer(w.userId)?.displayName ?? '?')}</p><Anstupsen userId={w.userId} />
          </div>
        ))}
        {letzter && (
          <div className="fehlt">
            <Avatar path={wer(letzter.userId)?.avatarPath} name={wer(letzter.userId)?.displayName ?? '?'} />
            <p>{de.stempel.satz[letzter.kind](wer(letzter.userId)?.displayName ?? '?')}</p>
            <button className="textk" onClick={() => { const p = meine.get(letzter.postId)!; zeigFoto(p, de.foto.deins, titel(p), document.querySelectorAll('.film li')[m.tage.findIndex((t) => t.post?.id === p.id)] ?? null) }}>{de.common.view}</button>
          </div>
        )}
        {planned > 0 && (
          <>
            <div className="reihe"><h2>{de.club.ziel}</h2><p className="zahl">{done}<small>{de.home.von(planned)}</small></p></div>
            {/* jedes Foto füllt ein Feld */}
            <div className="ziel" role="img" aria-label={de.club.progressOf(done, planned)}>
              {Array.from({ length: planned }, (_, i) => <span key={i} className={`bild${geschafft[i] ? '' : ' offen'}`}>{geschafft[i] && <Bild post={geschafft[i]} />}</span>)}
            </div>
            <p>{done < planned ? de.club.zielNoch(planned - done, clubName) : de.club.zielVoll(clubName)}</p>
          </>
        )}
      </div>
    </>
  )
}
