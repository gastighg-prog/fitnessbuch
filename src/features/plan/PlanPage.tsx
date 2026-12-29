import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMeine, usePlanHandlung, type Meine } from '../../lib/meine'
import { useEvents } from '../../lib/queries/events'
import { TIME_ZONE, type Post } from '../../../shared/domain/types.ts'
import type { ClubEvent } from '../../../shared/domain/club.ts'
import type { Tag } from '../../../shared/domain/tage.ts'
import { toLocalDate } from '../../../shared/domain/week.ts'
import { hinweis } from '../../../shared/training/planer.ts'
import { postTitle } from '../book/titel'
import { Bild, StempelAuf } from '../foto/Bild'
import { zeigFoto } from '../foto/FotoEbene'
import { useClub } from '../groups/useClub'
import { useAllMembers } from '../../lib/queries/groups'
import { Lade, Sucher } from '../home/HomePage'
import { laeuftGerade } from '../training/stand'
import { Figur } from '../../ui/Figur'
import { toast } from '../../ui/toast'
import { gleite } from '../../ui/wischen'
import { zeigBlatt } from './blattStore'
import { kurz } from './texte'
import { Uebungsliste } from './Uebungsliste'
import { de } from '../../i18n/de'
import { datum, wort } from '../../i18n/sprache'

export function PlanPage() {
  const { m, fehler } = useMeine()
  return m ? <Woche m={m} /> : <Lade fehler={fehler} />
}

const uhrzeit = (min: number): [string, string] => (min < 60 ? [String(min), de.plan.minuten] : [`${Math.floor(min / 60)}${min % 60 ? ':' + String(min % 60).padStart(2, '0') : ''}`, min > 60 ? de.plan.stunden : de.plan.stunde])

/** Lange Namen: die Scheibe rückt über die Überschrift statt darauf. Nur die Buchstaben zählen. */
function platz(band: HTMLElement) {
  for (const c of band.querySelectorAll<HTMLElement>('.szene>.co-disk')) {
    c.style.bottom = ''
    const text = c.parentElement!.querySelector<HTMLElement>('.bt')!, h = text.querySelector('h1')!, r = document.createRange(), k = c.getBoundingClientRect()
    r.selectNodeContents(h)
    if (!r.getClientRects || !k.width) continue
    const zeilen = [h.firstChild, h.querySelector('em')?.firstChild].flatMap((n) => { if (!n) return []; r.selectNodeContents(n); return [...r.getClientRects()] })
    if (zeilen.some((z) => z.right > k.left + 6 && z.bottom > k.top + 6 && z.top < k.bottom - 6)) c.style.bottom = `${text.offsetHeight + 34}px`
  }
}

function Woche({ m }: { m: Meine }) {
  const band = useRef<HTMLDivElement>(null), mark = useRef<HTMLSpanElement>(null), [tag, setTag] = useState(m.jetzt.d)
  const navigate = useNavigate(), handlung = usePlanHandlung(m)!
  const { club } = useClub(), events = useEvents(club?.id), leute = useAllMembers().data
  const termine = useMemo(() => (events.data ?? []).filter((e) => e.going.includes(m.uid)), [events.data, m.uid])
  // letztes Foto zu diesem Training, abgedunkelt, bis das neue da ist
  const letztes = useMemo(() => {
    const neu = [...m.posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return (name: string) => neu.find((p) => postTitle(p, m.plans) === wort(name)) ?? neu[0]
  }, [m.posts, m.plans])
  const partner = (ids: string[]) => ids.map((id) => leute?.find((x) => x.userId === id)?.displayName).filter(Boolean).join(` ${de.common.and} `)

  useLayoutEffect(() => {
    const b = band.current!, stell = () => { b.scrollLeft = tag * b.clientWidth; platz(b) }
    b.scrollLeft = m.jetzt.d * b.clientWidth
    void document.fonts?.ready.then(() => platz(b))
    addEventListener('resize', stell)
    return () => removeEventListener('resize', stell)
    // nur beim ersten Zeichnen und bei neuer Breite
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => platz(band.current!), [m])

  // Touchpad: klar quer heißt ein Tag weiter, das Nachlaufen zählt nicht noch mal
  useEffect(() => {
    const b = band.current!
    let zuletzt = -1e3, wechsel = -1e3
    const rad = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) * 2) return
      e.preventDefault()
      if (e.timeStamp - zuletzt > 180 && e.timeStamp - wechsel > 600) { wechsel = e.timeStamp; gleite(b, Math.round(b.scrollLeft / b.clientWidth) + Math.sign(e.deltaX)) }
      zuletzt = e.timeStamp
    }
    b.addEventListener('wheel', rad, { passive: false })
    return () => b.removeEventListener('wheel', rad)
  }, [])

  function scrollt() {
    const b = band.current!, x = b.scrollLeft / (b.clientWidth || 1)
    mark.current!.style.transform = `translateX(${x * 100}%)`
    const d = Math.max(0, Math.min(6, Math.round(x)))
    if (d !== tag) setTag(d)
  }

  const szenen = m.tage.map((t) => {
    const termin = t.t || t.post ? undefined : termine.find((e) => toLocalDate(new Date(e.startsAt)) === t.date)
    return { t, termin, foto: t.post ?? (t.t ? letztes(t.t.name) : undefined) }
  })
  const aktiv = szenen[tag], hell = !aktiv.foto

  return (
    <>
      <section className={`bu${hell ? ' hellda' : ''}`} data-bild={hell ? 'hell' : 'dunkel'}>
        <div className="bu-band" id="buBand" ref={band} onScroll={scrollt}>
          {szenen.map((s) => <Szene key={s.t.d} m={m} {...s} mit={s.t.t ? partner(s.t.t.mit) : ''} onCoach={() => void navigate('/coach')} onLos={() => void navigate('/training')} />)}
        </div>
        <div className="bu-tage" role="group" aria-label={de.plan.tagWaehlen}>
          <span className="bu-mark" ref={mark} style={{ transform: `translateX(${m.jetzt.d * 100}%)` }} />
          {szenen.map(({ t, termin }) => (
            <button key={t.d} className={t.post ? 'da' : t.t ? 'plan' : ''} aria-pressed={t.d === tag} aria-label={`${de.plan.weekdays[t.d]}, ${name(m, t, termin)}`} onClick={() => gleite(band.current!, t.d)}>{de.plan.weekdaysShort[t.d]}</button>
          ))}
        </div>
      </section>
      <div className="pad">
        {m.sonder && (
          <div className="sonder">
            {m.sonder.offen ? wort(m.sonder.name) : de.plan.sonderBis(wort(m.sonder.name), tagUndMonat(m.sonder.bis))}
            <button className="textk" onClick={() => void handlung.beenden().then((ok) => { if (ok) toast(de.plan.normalZurueck) })}>{de.plan.beenden}</button>
          </div>
        )}
        {aktiv.t.t ? <Uebungsliste t={aktiv.t.t} onTechnik={(n) => zeigBlatt({ art: 'technik', name: n })} />
          : <p className="rat2">{m.vorlieben.ziel?.event ? de.ziel.hinweis : m.basis.length ? de.plan.rat[hinweis({ ...m.vorlieben, days: m.basis.map((t) => t.d), extra: m.basis.filter((t) => t.art === 'extra' && !t.fest).map((t) => t.name) }, m.basis)] : de.plan.leer}</p>}
        <section className="coach2">
          <button className="rundum" aria-label={de.coach.reden} onClick={() => void navigate('/coach')}><Figur groesse={216} /></button>
          <h2>{de.coach.passt} <em>{de.coach.geradeNicht}</em></h2><p>{de.coach.passtText}</p>
          <button className="leise breit" onClick={() => void navigate('/coach')}>{de.coach.reden}</button>
        </section>
      </div>
    </>
  )
}

export const tagUndMonat = (d: string) => datum(d, { day: 'numeric', month: 'long' })
const name = (m: Meine, t: Tag, termin?: ClubEvent) => (t.post && (!t.t || t.stand === 'fertig') ? postTitle(t.post, m.plans) : t.t ? wort(t.t.name) : termin?.title ?? de.plan.pause)

function Szene({ m, t, termin, foto, mit, onCoach, onLos }: { m: Meine; t: Tag; termin?: ClubEvent; foto?: Post; mit: string; onCoach: () => void; onLos: () => void }) {
  const box = useRef<HTMLElement>(null), fertig = !!t.post && (!t.t || t.stand === 'fertig'), heute = t.date === m.heute, dran = heute && t.stand === 'offen'
  const tag = de.plan.weekdays[t.d], uhr = (iso: string) => new Date(iso).toLocaleTimeString(de.common.gebiet, { timeZone: TIME_ZONE, hour: '2-digit', minute: '2-digit' })
  const satz = fertig ? de.home.imKasten : termin ? de.plan.mitDemClub : !t.t ? de.plan.pauseSatz : t.stand === 'joker' ? de.plan.hatJoker : dran ? de.plan.heuteDran : t.date < m.heute ? de.plan.naechsteWoche : de.plan.kommtAm(tag)
  const unter = fertig ? de.plan.geschafftUm(uhr(t.post!.createdAt)) : termin ? [de.common.uhr(uhr(termin.startsAt)), termin.location].filter(Boolean).join(', ') : t.t ? kurz(t.t) + (mit ? `, ${de.plan.mit} ${mit}` : '') : de.plan.nichtsGeplant
  const [zahl, wort] = uhrzeit(t.t?.min ?? 0)
  return (
    <article className={`szene${foto ? '' : ' leer'}`} ref={box}>
      {foto && <Bild post={foto} gross={fertig} className={fertig ? undefined : 'alt'} alt={fertig ? de.foto.deins : ''} />}
      {t.t && !fertig && <Sucher>{!foto && <span className="min">{zahl}<small>{wort}</small></span>}</Sucher>}
      {!t.t && !fertig && !termin && <button className="ruhefigur" aria-label={de.coach.reden} onClick={onCoach}><Figur groesse={188} laune="schlaf" /></button>}
      {t.post && fertig && <StempelAuf postId={t.post.id} />}
      <div className="bt">
        <h1>{name(m, t, termin)} <em>{satz}</em></h1>
        <div className="zeile">
          <p>{unter}</p>
          {fertig ? <button className="glas" onClick={() => zeigFoto(t.post!, de.foto.deins, postTitle(t.post!, m.plans), box.current)}>{de.foto.ansehen}</button>
            : <button className="glas" onClick={() => zeigBlatt(t.t ? { art: 'aendern', t: t.t } : { art: 'neu', d: t.d })}>{t.t ? de.plan.aendern : de.header.planTraining}</button>}
        </div>
        {dran && t.t && <button className="los" onClick={onLos}>{laeuftGerade() ? de.training.weiter : de.training.starten}</button>}
      </div>
      {t.t && !fertig && <button className={`co-disk${dran ? '' : ' tief'}`} aria-label={de.coach.reden} onClick={onCoach}><Figur groesse={104} /></button>}
    </article>
  )
}
