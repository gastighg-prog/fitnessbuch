import { Suspense, useCallback, useEffect, useRef } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { sendPending } from '../lib/sync'
import { sendeProtokolle } from '../lib/queries/protokoll'
import { useMeine } from '../lib/meine'
import { speichereVorlieben, useVorlieben } from '../lib/queries/vorlieben'
import { istDunkel, wechsleLicht } from '../lib/thema'
import { useSession } from '../features/auth/useSession'
import { HomePage } from '../features/home/HomePage'
import { PlanPage } from '../features/plan/PlanPage'
import { TrainingsBlatt } from '../features/plan/TrainingsBlatt'
import { zeigBlatt } from '../features/plan/blattStore'
import { laeuftGerade } from '../features/training/stand'
import { GroupsPage } from '../features/groups/GroupsPage'
import { useClub } from '../features/groups/useClub'
import { ladeEin } from '../features/groups/einladen'
import { Wappen } from '../features/groups/Crest'
import { AccountPage } from '../features/account/AccountPage'
import { FotoEbene } from '../features/foto/FotoEbene'
import { BottomNav } from './BottomNav'
import { Fehlerfang } from './Fehlerfang'
import { figurHtml } from './Figur'
import { NetzHinweis } from './Hinweise'
import { ClubLeerIcon } from './icons'
import { useTastatur } from './tastatur'
import { toast, ToastEbene } from './toast'
import { BEREICHE, starteWischen, type Bereich } from './wischen'
import { de } from '../i18n/de'
import { sprache } from '../i18n/sprache'

const INHALT: Record<Bereich, () => React.ReactNode> = { home: () => <HomePage />, plan: () => <PlanPage />, club: () => <GroupsPage />, konto: () => <AccountPage /> }
const VON: [string, Bereich][] = [['/plan', 'plan'], ['/gruppen', 'club'], ['/buch', 'club'], ['/account', 'konto'], ['/admin', 'konto']]

/** Die Fläche der App: vier Bereiche liegen immer bereit, ganze Seiten kommen darüber. */
export function Rahmen() {
  const pfad = useLocation().pathname, navigate = useNavigate(), qc = useQueryClient(), uid = useSession().user?.id
  const phone = useRef<HTMLDivElement>(null), letzter = useRef<Bereich>('home')
  const bereich = pfad === '/' ? 'home' : VON.find(([p]) => pfad.startsWith(p))?.[1] ?? letzter.current
  const frei = BEREICHE.some((b) => b.pfad === pfad)
  useEffect(() => { letzter.current = bereich }, [bereich])

  // nach dem Login Liegengebliebenes senden
  useEffect(() => { void sendPending(); void sendeProtokolle(uid) }, [uid])

  // Mitteilungen schreibt der Server, also muss er die Sprache kennen. Erst vergleichen, wenn der Stand frisch ist: gespeichert wird immer alles
  const v = useVorlieben(uid), andere = v.isFetchedAfterMount && !!v.data && (v.data.sprache ?? 'de') !== sprache
  useEffect(() => { if (andere) void speichereVorlieben(qc, uid!, { sprache }).catch(() => {}) }, [andere, qc, uid])

  const geh = useRef(navigate)
  geh.current = navigate
  useEffect(() => starteWischen(phone.current!, (b) => void geh.current(BEREICHE.find((x) => x.id === b)!.pfad)), [])

  // angetippte Mitteilung, während die App offen ist
  useEffect(() => {
    const f = (e: MessageEvent) => { const ziel = (e.data as { geh?: unknown } | null)?.geh; if (typeof ziel === 'string' && /^\/(?!\/)/.test(ziel)) void geh.current(ziel) }
    navigator.serviceWorker?.addEventListener('message', f)
    return () => navigator.serviceWorker?.removeEventListener('message', f)
  }, [])

  // Uhrzeit oben: hell auf Bildern, sonst auf dunklem Streifen
  const kopf = useCallback(() => {
    const el = phone.current?.querySelector<HTMLElement>('.view.on'), bild = el?.querySelector<HTMLElement>('[data-bild]')
    const aufBild = !!el && !!bild && bild.dataset.bild !== 'hell' && el.scrollTop < bild.offsetHeight - 40
    phone.current?.classList.toggle('hellkopf', !(frei && aufBild))
  }, [frei])
  useEffect(() => {
    kopf()
    const b = new MutationObserver(kopf)
    b.observe(phone.current!, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-bild'] })
    return () => b.disconnect()
  }, [kopf, bereich])

  useTastatur(phone)

  const y0 = useRef(0)
  function scrollt(e: React.UIEvent<HTMLElement>) {
    if (e.target !== e.currentTarget) return
    const y = e.currentTarget.scrollTop
    // runter: die Leiste macht sich klein, hoch: sie kommt zurück
    if (Math.abs(y - y0.current) > 6) { phone.current?.querySelector('.nav')?.classList.toggle('klein', y > y0.current && y > 60); y0.current = y }
    kopf()
  }
  useEffect(() => { y0.current = 0; phone.current?.querySelector('.nav')?.classList.remove('klein') }, [bereich])

  const { m } = useMeine(), { club } = useClub()
  const heuteDran = !!m && m.jetzt.stand === 'offen'
  // rote 1 am App-Symbol, solange heute noch ein Training offen ist (iPhone: nur mit erlaubten Mitteilungen)
  useEffect(() => { if (m) void (heuteDran ? navigator.setAppBadge?.(1) : navigator.clearAppBadge?.())?.catch(() => {}) }, [!m, heuteDran])
  const kurz = {
    home: () => [
      { icon: 'bild' as const, text: de.nav.post, tun: () => void navigate('/post') },
      { icon: 'plus' as const, text: de.header.planTraining, tun: () => zeigBlatt({ art: 'neu' }) },
    ],
    plan: () => [
      ...(heuteDran ? [{ icon: 'hantel' as const, text: laeuftGerade() ? de.training.weiter : de.training.starten, tun: () => void navigate('/training') }] : []),
      { icon: 'frage' as const, text: de.coach.fragen, tun: () => void navigate('/coach') },
      { icon: 'plus' as const, text: de.header.planTraining, tun: () => zeigBlatt({ art: 'neu' }) },
    ],
    club: () => (club && uid ? [
      { icon: 'plus' as const, text: de.club.freundeEinladen, tun: () => void ladeEin(club.id, uid).then((r) => { if (r) toast(de.invite.copied) }) },
      { icon: 'kalender' as const, text: de.club.calendar, tun: () => void navigate(`/gruppen/${club.id}/kalender`) },
    ] : [{ icon: 'plus' as const, text: de.club.found, tun: () => void navigate('/gruppen/neu') }]),
    konto: () => [
      { icon: 'zahnrad' as const, text: de.settings.titel, tun: () => void navigate('/account/einstellungen') },
      { icon: 'licht' as const, text: istDunkel() ? de.settings.hellMachen : de.settings.dunkelMachen, tun: () => wechsleLicht(istDunkel() ? 'hell' : 'dunkel', () => figurWalze()) },
    ],
  }

  return (
    <div className="phone" id="phone" ref={phone}>
      {BEREICHE.map((b) => (
        <main key={b.id} id={b.id} className={`view${b.id === bereich ? ' on' : ''}`} inert={b.id !== bereich || !frei} onScroll={scrollt}>
          <Fehlerfang>{INHALT[b.id]()}</Fehlerfang>
        </main>
      ))}
      <NetzHinweis />
      <BottomNav bereich={bereich} verdeckt={!frei} kurz={kurz} club={club ? <Wappen color={club.crestColor} icon={club.crestIcon} /> : <ClubLeerIcon />}
        onNochmal={(v) => { if (frei) { phone.current?.querySelector(`#${v}`)?.scrollTo({ top: 0, behavior: 'smooth' }); void qc.invalidateQueries({ queryKey: ['activity'] }) } }} />
      <Fehlerfang key={pfad.split('/')[1]}><Suspense fallback={null}><Outlet /></Suspense></Fehlerfang>
      <TrainingsBlatt />
      <FotoEbene />
      <ToastEbene />
      <div className="kopfstreifen" aria-hidden="true" />
    </div>
  )
}

const figurWalze = () => `<div class="fig" style="--g:${Math.round(innerWidth * 0.8)}px;--k:${(innerWidth * 0.8) / 260};--t:0s">${figurHtml('walz')}</div>`
