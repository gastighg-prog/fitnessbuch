import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useMeine } from '../../lib/meine'
import { verwirf } from '../../lib/outbox'
import { saveAvatar, saveName } from '../../lib/queries/profile'
import { useTemplates } from '../../lib/queries/plan'
import { verwirfProtokolle } from '../../lib/queries/protokoll'
import { speichereVorlieben, type Vorlieben } from '../../lib/queries/vorlieben'
import { supabase } from '../../lib/supabase'
import { useLicht } from '../../lib/thema'
import { EVENT_NAMEN } from '../../../shared/training/event.ts'
import { alsEinheit } from '../../../shared/training/plan.ts'
import { useSession } from '../auth/useSession'
import { InstallHint } from '../push/InstallHint'
import { usePush } from '../push/usePush'
import { Avatar } from '../../ui/Avatar'
import { Blatt } from '../../ui/Blatt'
import { ErklaerungKnopf } from '../../ui/Erklaerung'
import { Linie, type LinieName } from '../../ui/icons'
import { HalteKnopf, Knopf } from '../../ui/Knopf'
import { toast } from '../../ui/toast'
import { Kopf, Voll } from '../../ui/Voll'
import { planHandlung } from '../../lib/meine'
import { SprachWahl } from '../../ui/SprachWahl'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

/** Alles, was von diesem Konto auf dem Gerät liegt; das Aussehen bleibt. */
export function raeumeAuf() {
  for (const k of ['fitnessbuch.cache', 'proof.training', 'proof.club', 'proof.antworten', 'proof.code', 'proof.profil']) localStorage.removeItem(k)
  void navigator.clearAppBadge?.()?.catch(() => {})
}

export function useAbmelden() {
  const qc = useQueryClient(), navigate = useNavigate()
  // Lokal abmelden (klappt auch offline) und die gespeicherten Daten des Kontos vom Gerät löschen
  return async () => {
    await supabase.auth.signOut({ scope: 'local' })
    qc.clear()
    raeumeAuf()
    void navigate('/login')
  }
}

function Zeile({ icon, titel, unter, wert, onClick }: { icon: LinieName; titel: string; unter?: string; wert?: string; onClick: () => void }) {
  return <button onClick={onClick}><Linie n={icon} /><span><strong>{titel}</strong>{unter && <small>{unter}</small>}</span><em>{wert}<Linie n="weiter" /></em></button>
}
export function Schalter({ titel, unter, an, onClick }: { titel: string; unter?: string; an: boolean; onClick: () => void }) {
  return <button className="ohne3" role="switch" aria-checked={an} onClick={onClick}><span><strong>{titel}</strong>{unter && <small>{unter}</small>}</span><span className="schalt" /></button>
}

export function Einstellungen() {
  return <><Voll name={de.settings.titel} ziel="/account"><Haupt /></Voll><Outlet /></>
}

const zielName = (z: Vorlieben['ziel']) => (!z ? de.ziel.festlegen : z.event ? z.event.name || wort(EVENT_NAMEN[z.event.art]) : de.ziel.arten[z.art][0])

function Haupt() {
  const { profile } = useSession(), { m } = useMeine(), licht = useLicht(), navigate = useNavigate(), abmelden = useAbmelden()
  const vorlagen = useTemplates().data ?? [], [offen, setOffen] = useState(false), qc = useQueryClient()
  const geh = (s: string) => () => void navigate(`/account/einstellungen/${s}`)
  return (
    <>
      <Kopf titel={de.settings.titel} />
      <button className="profz" onClick={geh('profil')}><Avatar path={profile?.avatar_path} name={profile?.display_name ?? ''} /><span><strong>{profile?.display_name}</strong><small>{de.settings.profilUnter}</small></span><Linie n="weiter" /></button>
      <h2>{de.settings.app}</h2>
      <div className="grup">
        <SprachWahl />
        <Zeile icon="licht" titel={de.settings.aussehen} wert={de.settings.licht[licht]} onClick={geh('licht')} />
        <Zeile icon="glocke" titel={de.settings.mitteilungen} onClick={geh('mitteilungen')} />
      </div>
      <h2>{de.settings.training}</h2>
      <div className="grup">
        {m && <Zeile icon="fahne" titel={de.ziel.titel} unter={zielName(m.vorlieben.ziel)} onClick={() => void navigate(m.vorlieben.ziel?.event ? '/ziel' : '/account/einstellungen/plan')} />}
        <Zeile icon="hantel" titel={de.settings.woWieLange} unter={m ? de.settings.ort[m.vorlieben.mode] : undefined} onClick={geh('plan')} />
        {vorlagen.length > 0 && <Zeile icon="plan" titel={de.plan.template} onClick={() => setOffen(true)} />}
      </div>
      <h2>{de.settings.rechtliches}</h2>
      <div className="grup"><Zeile icon="schloss" titel={de.settings.datenschutz} onClick={geh('datenschutz')} /></div>
      <h2>{de.settings.konto}</h2>
      <div className="grup">
        {profile?.is_admin && <Zeile icon="frage" titel={de.account.admin} onClick={() => void navigate('/admin')} />}
        <Zeile icon="raus" titel={de.account.signOut} onClick={() => void abmelden()} />
        <Loeschen />
      </div>
      <Blatt offen={offen} onZu={() => setOffen(false)} titel={de.plan.template} hoch>
        <h2>{de.plan.template}</h2><p className="unter">{de.plan.templateText}</p>
        <div className="kat">
          {vorlagen.map((v) => (
            <button key={v.id} onClick={() => {
              if (!m) return
              const neu = v.sessions.map((s, i) => alsEinheit({ id: String(i), userId: m.uid, weekday: s.weekday, sport: s.sport, name: s.name, partnerIds: [], validFrom: m.heute, validTo: null })).map(({ id: _, ...t }) => t)
              setOffen(false)
              void planHandlung(qc, m).immer(neu).then((ok) => { if (ok) toast(de.plan.saved) })
            }}>{v.name}<span>{de.club.trainings(v.sessions.length)}</span></button>
          ))}
        </div>
      </Blatt>
    </>
  )
}

/* ---------- Unterseiten ---------- */
const Seite = ({ titel, seite, children }: { titel: string; seite?: string; children: ReactNode }) => <Voll name={titel} ziel="/account/einstellungen" seite={seite}><Kopf titel={titel} />{children}</Voll>

export function MitteilungenSeite() {
  const { user } = useSession(), { m } = useMeine(), qc = useQueryClient(), push = usePush(user?.id)
  const stell = (teil: Partial<Vorlieben>) => { if (m) void speichereVorlieben(qc, m.uid, teil).catch(() => toast(de.common.error)) }
  const v = m?.vorlieben, an = push.status === 'on'
  return (
    <Seite titel={de.settings.mitteilungen}>
      {push.status === 'off' && <section className="hinweis" style={{ margin: '0 0 16px' }}><strong>{de.push.aus}</strong><p>{de.push.ausText}</p><Knopf className="leise" tun={() => push.subscribe().then((ok) => { if (!ok) toast(de.push.fehler); return !!ok })}>{de.push.enable}</Knopf></section>}
      {(push.status === 'denied' || push.status === 'unsupported') && <section className="hinweis" style={{ margin: '0 0 16px' }}><p>{push.status === 'denied' ? de.push.denied : de.push.unsupported}</p></section>}
      {push.status === 'unsupported' && <div className="randlos"><InstallHint /></div>}
      {v && (
        <div className="grup">
          {an && <Schalter titel={de.push.posts} unter={de.push.postsUnter} an={push.posts} onClick={() => void push.setPosts(!push.posts)} />}
          {an && <Schalter titel={de.push.stempel} unter={de.push.stempelUnter} an={v.stempel} onClick={() => stell({ stempel: !v.stempel })} />}
          {an && <Schalter titel={de.push.erinnern} unter={de.push.erinnernUnter} an={v.erinnern} onClick={() => stell({ erinnern: !v.erinnern })} />}
          {an && <Schalter titel={de.push.coach} unter={de.push.coachUnter} an={v.coachPush} onClick={() => stell({ coachPush: !v.coachPush })} />}
          <Schalter titel={de.push.coachApp} unter={de.push.coachAppUnter} an={v.coachApp} onClick={() => stell({ coachApp: !v.coachApp })} />
        </div>
      )}
    </Seite>
  )
}

export function DatenschutzSeite() {
  const { m } = useMeine(), qc = useQueryClient()
  return (
    <Seite titel={de.settings.datenschutz}>
      <div className="grup">{m && <Schalter titel={de.settings.lernen} unter={de.settings.lernenUnter} an={m.vorlieben.lernen} onClick={() => void speichereVorlieben(qc, m.uid, { lernen: !m.vorlieben.lernen }).catch(() => toast(de.common.error))} />}</div>
      {de.settings.datenText.map((t) => <p key={t} className="rat2">{t}</p>)}
      <ErklaerungKnopf />
    </Seite>
  )
}

/** Zeile in den Einstellungen, die den Account nach Rückfrage und langem Drücken löscht. */
function Loeschen() {
  const { m } = useMeine(), abmelden = useAbmelden(), [sicher, setSicher] = useState(false), [busy, setBusy] = useState(false)
  async function loesche() {
    setBusy(true)
    const uid = m!.uid
    // Fotos zuerst: danach fehlt das Recht dazu
    const photos = supabase.storage.from('photos'), dateien = m!.posts.flatMap((p) => [p.backPath, p.frontPath]).filter((x): x is string => !!x)
    const avatare = (await photos.list(`${uid}/avatar`)).data?.map((f) => `${uid}/avatar/${f.name}`) ?? []
    for (let i = 0; i < dateien.length + avatare.length; i += 100) {
      const { error } = await photos.remove([...dateien, ...avatare].slice(i, i + 100))
      if (error) { setBusy(false); toast(de.common.error); return }
    }
    const { error } = await supabase.rpc('delete_account')
    if (error) { setBusy(false); toast(de.common.error); return }
    verwirfProtokolle(uid)
    await verwirf(uid).catch(() => {})
    await abmelden()
  }
  return (
    <>
      <button className="gefahr" onClick={() => setSicher(true)}><Linie n="muell" /><span><strong>{de.settings.loeschen}</strong><small>{de.settings.loeschenUnter}</small></span><em><Linie n="weiter" /></em></button>
      <Blatt offen={sicher} onZu={() => setSicher(false)} titel={de.settings.loeschen} hoch>
        <h2>{de.settings.loeschenFrage}</h2><p className="unter">{de.settings.loeschenText}</p>
        <div className="zweier" style={{ gridTemplateColumns: '1fr 1.5fr' }}><button className="leise zart" onClick={() => setSicher(false)}>{de.common.cancel}</button>{m && <HalteKnopf className="leise rot" laeuft={busy} tun={() => void loesche()}>{de.settings.loeschenJa}</HalteKnopf>}</div>
      </Blatt>
    </>
  )
}

export function ProfilSeite() {
  return <Seite titel={de.settings.profil}><Profil /></Seite>
}

export function Profil() {
  const { user, profile, refreshProfile } = useSession(), qc = useQueryClient()
  const [name, setName] = useState(profile?.display_name ?? ''), [busy, setBusy] = useState(false), feld = useRef<HTMLInputElement>(null)
  if (!user || !profile) return null

  async function save(change: () => Promise<void>) {
    setBusy(true)
    try {
      await change()
      await refreshProfile()
      // Name und Bild stehen auch in den Mitgliederlisten
      await Promise.all([qc.invalidateQueries({ queryKey: ['members'] }), qc.invalidateQueries({ queryKey: ['allMembers'] })])
      toast(de.settings.gespeichert)
    } catch { toast(de.common.error) } finally { setBusy(false) }
  }
  function submitName(e: FormEvent) {
    e.preventDefault()
    feld.current?.blur()
    void save(() => saveName(user!.id, name))
  }
  async function pickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const input = e.target, file = input.files?.[0]
    if (!file) return
    await save(() => saveAvatar(user!.id, file, profile!.avatar_path))
    input.value = '' // sonst löst dasselbe Bild kein zweites Mal aus
  }
  return (
    <>
      <label className="bildwahl" aria-disabled={busy}>
        <Avatar path={profile.avatar_path} name={profile.display_name ?? ''} size={112} />
        <span className="leise zart">{busy ? de.common.loading : de.account.changePhoto}</span>
        <input type="file" accept="image/*" className="visually-hidden" disabled={busy} onChange={(e) => void pickPhoto(e)} />
      </label>
      <form onSubmit={submitName}>
        <label className="beschriftung" htmlFor="fName">{de.profile.dein}</label>
        <input className="feld" id="fName" ref={feld} maxLength={40} required autoComplete="given-name" value={name} onChange={(e) => setName(e.target.value)} />
        {name.trim() !== profile.display_name && <Knopf type="submit" className="haupt" laeuft={busy} fehlt={!name.trim() && de.profile.fehlt}>{de.common.save}</Knopf>}
      </form>
    </>
  )
}
