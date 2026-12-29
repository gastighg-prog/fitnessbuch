import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMeine, usePlanHandlung, type Meine } from '../../lib/meine'
import { useOutboxStatus } from '../../lib/sync'
import { TIME_ZONE } from '../../../shared/domain/types.ts'
import { postTitle } from '../book/titel'
import { Bild, StempelAuf } from '../foto/Bild'
import { InstallHint } from '../push/InstallHint'
import { MitteilungsFrage } from '../push/MitteilungsFrage'
import { zeigBlatt } from '../plan/blattStore'
import { kurz } from '../plan/texte'
import { laeuftGerade } from '../training/stand'
import { anlass } from '../coach/anlass'
import { useFeiert } from '../post/feier'
import { Figur, type Laune } from '../../ui/Figur'
import { Linie } from '../../ui/icons'
import { Knopf } from '../../ui/Knopf'
import { PlusMenue } from '../../ui/PlusMenue'
import { toast } from '../../ui/toast'
import { ladeEin } from '../groups/einladen'
import { useClub } from '../groups/useClub'
import { ZielKarte } from '../ziel/ZielKarte'
import { PendingBanner } from './PendingBanner'
import { ClubHeute } from './ClubHeute'
import { Film, Rolle } from './Woche'
import { de } from '../../i18n/de'
import { datum as amTag, wort } from '../../i18n/sprache'

/** Ecken eines Suchers: hier fehlt noch ein Foto */
export const Sucher = ({ children }: { children?: React.ReactNode }) => <span className="sucher" aria-hidden={!children}><i /><i /><i /><i />{children}</span>

export function Lade({ fehler }: { fehler?: boolean }) {
  return fehler ? <p className="lade fehler" role="alert">{de.common.offline}</p> : <div className="ladefigur" role="status" aria-label={de.common.loading}><Figur groesse={120} /></div>
}

export function HomePage() {
  const { m, fehler } = useMeine()
  return m ? <Heute m={m} /> : <Lade fehler={fehler} />
}

function Heute({ m }: { m: Meine }) {
  const navigate = useNavigate(), outbox = useOutboxStatus(), feiert = useFeiert()
  const { jetzt, fertig, serie: s } = m, joker = jetzt.stand === 'joker', offen = jetzt.stand === 'offen'
  const start = m.posts.length === 0, letztes = [...m.posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).find((p) => p.takenOn < m.heute)
  const was = fertig && jetzt.post ? postTitle(jetzt.post, m.plans) : offen && jetzt.t ? wort(jetzt.t.name) : de.home.today
  const satz = fertig ? de.home.imKasten : joker ? de.home.hatJoker : !offen ? de.home.pause : start ? de.home.erstesFoto : de.home.wartet
  const { club } = useClub()
  const uhr = jetzt.post && new Date(jetzt.post.createdAt).toLocaleTimeString(de.common.gebiet, { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' })
  // nächstes Training nach heute, in dieser oder der kommenden Woche
  const naechstes = m.tage.filter((t) => t.t && t.am > m.heute && t.stand !== 'joker').sort((x, y) => x.am.localeCompare(y.am))[0], am = naechstes && de.plan.weekdays[naechstes.d]
  // gerade angemeldet und heute ist Pause: wer jetzt loslegen will, zieht sein erstes Training auf heute vor
  const handlung = usePlanHandlung(m), sofort = start && jetzt.stand === 'pause' && !!naechstes
  async function heuteLos() {
    const woche = m.tage.filter((t) => t.t && t.am === t.date && t.date > m.heute && t !== naechstes).map((t) => t.t!)
    if (await handlung!.woche([{ ...naechstes!.t!, d: jetzt.d }, ...woche])) { toast(de.home.vorgezogen(am)); void navigate('/training') }
  }
  const rest = s.planned - s.done, a = m.vorlieben.coachApp ? anlass(m) : null
  const laune: Laune = fertig ? (feiert ? 'jubel' : 'froh') : offen ? '' : 'schlaf'
  // zeigt "Weiter", sobald ein Training angefangen ist
  const [laeuft, setLaeuft] = useState(laeuftGerade)
  useEffect(() => { const f = () => setLaeuft(laeuftGerade()); addEventListener('proof-training', f); return () => removeEventListener('proof-training', f) }, [])

  return (
    <div className={`${start ? 'start ' : ''}${fertig ? 'fertig' : ''}`}>
      <section className="hero" aria-label={de.home.today} data-bild={start && !fertig ? 'hell' : 'dunkel'}>
        {letztes && <Bild post={letztes} className="alt" gross />}
        {fertig && jetzt.post && <Bild post={jetzt.post} gross className="neu" alt={de.foto.deins} />}
        {start && !fertig && <div className="startfigur"><Figur groesse={187} /></div>}
        <Sucher />
        {fertig && jetzt.post && <StempelAuf postId={jetzt.post.id} />}
        <div className="kopf">
          <p>{amTag(m.heute, { weekday: 'long' })}<small>{amTag(m.heute, { day: 'numeric', month: 'long' })}</small></p>
          <PlusMenue befehle={[
            { icon: 'hantel', text: de.header.planTraining, tun: () => zeigBlatt({ art: 'neu' }) },
            ...(club ? [
              { icon: 'kalender' as const, text: de.events.add, tun: () => void navigate(`/gruppen/${club.id}/kalender?neu=1`) },
              { icon: 'teilen' as const, text: de.club.freundeEinladen, tun: () => void ladeEin(club.id, m.uid).then((r) => { if (r) toast(de.invite.copied) }) },
            ] : [{ icon: 'plus' as const, text: de.club.found, tun: () => void navigate('/gruppen/neu') }]),
          ]} />
        </div>
        <div className="txt">
          <h1>{was} <em>{satz}</em></h1>
          <div className="zeile">
            <p>{fertig ? [de.home.heuteUm(uhr ?? ''), am && de.home.weiterAm(am)].filter(Boolean).join('. ') : offen && jetzt.t ? kurz(jetzt.t) : sofort ? de.home.losAm(am) : am ? de.home.weiterAm(am) : de.home.fotoGehtImmer}</p>
            {offen && jetzt.t && <button className="glas" onClick={() => void navigate('/training')}>{laeuft ? de.common.next : de.training.start}</button>}
            {sofort && <Knopf className="leise" tun={heuteLos}>{de.home.heuteLos}</Knopf>}
          </div>
        </div>
      </section>

      <div className="serie">
        {s.wochen > 0 && <span className="n">{s.wochen}</span>}
        <div>
          <h2>{s.wochen === 0 ? de.home.ersteWoche : s.wochen === 1 ? de.home.eineWoche : de.home.wochenInFolge}</h2>
          <p>{s.planned === 0 ? de.home.nichtsGeplant : s.voll ? de.home.wocheVoll : de.home.nochBisSerie(rest, s.wochen)}</p>
        </div>
        <Figur key={laune} groesse={84} laune={laune} />
      </div>
      {a && <button className="blase" onClick={() => void navigate('/coach', { state: { start: a.start } })}><span>{a.text}</span><Linie n="weiter" /></button>}
      <ZielKarte m={m} />
      <InstallHint />
      <PendingBanner count={outbox.count} dropped={outbox.dropped} onDismiss={outbox.dismiss} />

      <div className="pad">
        <div className="reihe"><h2>{de.home.deineWoche}</h2><p className="zahl"><Rolle n={s.done} /><small>{de.home.von(s.planned)}</small></p></div>
        <Film m={m} />
      </div>
      <ClubHeute m={m} />
      <MitteilungsFrage uid={m.uid} heute={m.heute} />
    </div>
  )
}
