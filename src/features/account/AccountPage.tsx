import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMeine, type Meine } from '../../lib/meine'
import type { LocalDate, Post } from '../../../shared/domain/types.ts'
import { addDays, monthOf, monthRange, weekdayOf } from '../../../shared/domain/week.ts'
import { useSession } from '../auth/useSession'
import { postTitle } from '../book/titel'
import { tagUndMonat } from '../plan/PlanPage'
import { Bild } from '../foto/Bild'
import { zeigFoto } from '../foto/FotoEbene'
import { Lade } from '../home/HomePage'
import { Linie } from '../../ui/icons'
import { de } from '../../i18n/de'
import { datum } from '../../i18n/sprache'

export function AccountPage() {
  const { m, fehler } = useMeine()
  return m ? <Heft m={m} /> : <Lade fehler={fehler} />
}

const Schrift = () => <svg viewBox="0 0 342 78" aria-hidden="true"><text x="-4" y="76" fontFamily="Plus Jakarta Sans Variable,sans-serif" fontWeight="800" fontSize="104" textLength="348" lengthAdjust="spacingAndGlyphs" fill="currentColor">PROOF</text></svg>
const name = (monat: string, jahr = false) => datum(`${monat}-15`, { month: 'long', ...(jahr ? { year: 'numeric' } : {}) })

/** Der Account als Zeitschrift: jeder Monat eine Ausgabe mit eigenem Cover. */
function Heft({ m }: { m: Meine }) {
  const navigate = useNavigate(), vorname = useSession().profile?.display_name ?? ''
  const dieser = monthOf(m.heute)
  // vom ersten Monat mit Foto bis heute, neueste zuerst
  const { monate, je } = useMemo(() => {
    const je = new Map<string, Post[]>()
    for (const p of m.posts) je.set(monthOf(p.takenOn), [...(je.get(monthOf(p.takenOn)) ?? []), p])
    const erster = [...je.keys(), dieser].sort()[0], monate: string[] = []
    for (let x = dieser; x >= erster; x = monthOf(addDays(`${x}-01`, -1))) monate.push(x)
    return { monate, je }
  }, [m.posts, dieser])
  const [monat, setzeMonat] = useState(dieser), [richtung, setRichtung] = useState(0), [cover, setCover] = useState<Record<string, string>>({})
  const setMonat = (x: string) => { setRichtung(Math.sign(x.localeCompare(monat))); setzeMonat(x) }
  const i = Math.max(0, monate.indexOf(monat)), fotos = je.get(monat) ?? []
  const bildVon = (x: string) => { const l = je.get(x) ?? []; return l.find((p) => p.id === cover[x]) ?? l[l.length - 1] }
  const kopf = bildVon(monat), hefte = monate.filter((x) => je.has(x))
  function mische() { const l = fotos.filter((p) => p.id !== kopf?.id); if (l.length) setCover({ ...cover, [monat]: l[Math.floor(Math.random() * l.length)].id }) }
  const n = fotos.length

  return (
    <>
      <section className={`ts${kopf ? '' : ' leer'}`} data-bild={kopf ? 'dunkel' : 'hell'}>
        {kopf ? <Bild key={kopf.id} post={kopf} gross /> : <span className="sucher" aria-hidden="true"><i /><i /><i /><i /></span>}
        {n > 1 && <button className="rund" id="mischen" aria-label={de.account.anderesCover} onClick={mische}><Linie n="mischen" /></button>}
        <div className="kopfz2">
          <p><span>{name(monat, true)}<br />{de.account.ausgabe(monate.length - i)}</span><button className="rund" aria-label={de.settings.titel} onClick={() => void navigate('/account/einstellungen')}><Linie n="zahnrad" /></button></p>
          <Schrift />
        </div>
        <div className="bt">
          <h1 style={vorname.length > 14 ? { fontSize: 28 } : undefined}>{vorname}, <em>{n ? de.account.abgeliefert(n) : m.posts.length ? de.account.nochNichts : de.account.erstesCover}</em></h1>
          <div className="zeile"><p>{m.posts.length === 0 ? de.account.machErstes : <>{m.serie.wochen > 0 ? de.account.inFolge(m.serie.wochen) : de.account.beste(m.stats.longestStreak)}<br />{de.account.insgesamt(m.stats.total)}</>}</p><div className="strich" aria-hidden="true" /></div>
        </div>
      </section>

      <div className="pad">
        {hefte.length > 1 && (
          <div className="hefte">
            {hefte.map((x) => {
              const b = bildVon(x)
              return <button key={x} aria-pressed={x === monat} aria-label={de.account.ausgabeVom(name(x, true))} onClick={(e) => { setMonat(x); e.currentTarget.closest('.view')?.scrollTo({ top: 0, behavior: 'smooth' }) }}>{b && <Bild post={b} />}<Schrift /><span>{name(x)}</span></button>
            })}
          </div>
        )}
        <div className="monat">
          <h2 aria-live="polite">{name(monat)}</h2>
          <button className="rund" aria-label={de.events.previousMonth} disabled={i >= monate.length - 1} onClick={() => setMonat(monate[i + 1])}><Linie n="links" /></button>
          <button className="rund" aria-label={de.events.nextMonth} disabled={i === 0} onClick={() => setMonat(monate[i - 1])}><Linie n="weiter" /></button>
        </div>
        <Kalender key={monat} m={m} monat={monat} fotos={fotos} richtung={richtung} />
      </div>
    </>
  )
}

function Kalender({ m, monat, fotos, richtung }: { m: Meine; monat: string; fotos: Post[]; richtung: number }) {
  const [erster, letzter] = monthRange(`${monat}-01`), tage: LocalDate[] = []
  for (let d = erster; d <= letzter; d = addDays(d, 1)) tage.push(d)
  // diese Woche so, wie sie wirklich ist (verschoben, Joker), danach nach dem normalen Plan
  const immer = new Set(m.basis.map((t) => t.d + 1)), geplant = (d: LocalDate) => { const t = m.tage.find((x) => x.date === d); return t ? t.stand === 'offen' : immer.has(weekdayOf(d)) }
  return (
    <div className={`kal${richtung ? ' blaettert' : ''}`} style={{ '--r': richtung } as React.CSSProperties}>
      {de.plan.weekdaysShort.map((t) => <b key={t} aria-hidden="true">{t}</b>)}
      {Array.from({ length: weekdayOf(erster) - 1 }, (_, i) => <span key={`leer${i}`} />)}
      {tage.map((d) => {
        const p = fotos.findLast((x) => x.takenOn === d), nr = Number(d.slice(8))
        if (!p) return <span key={d} className={`bild${d === m.heute ? ' heute' : d > m.heute && geplant(d) ? ' offen' : ''}`}>{nr}</span>
        return (
          <button key={d} className="bild" aria-label={de.account.photoFrom(tagUndMonat(d), postTitle(p, m.plans))} onClick={(e) => zeigFoto(p, de.foto.deins, postTitle(p, m.plans), e.currentTarget)}>
            <Bild post={p} />
          </button>
        )
      })}
    </div>
  )
}
