import { useMemo } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { fuerTag, laengen, REZEPT } from '../../../shared/training/event.ts'
import { dauerText } from '../../../shared/training/planer.ts'
import type { Einheit } from '../../../shared/training/plan.ts'
import type { EventZiel } from '../../../shared/training/typen.ts'
import { addDays, weekStart } from '../../../shared/domain/week.ts'
import { useMeine, usePlanHandlung, type Meine } from '../../lib/meine'
import { Figur } from '../../ui/Figur'
import { Knopf } from '../../ui/Knopf'
import { toast } from '../../ui/toast'
import { Kopf, Voll } from '../../ui/Voll'
import { mitAusdauer, planAus } from '../auth/antworten'
import { kurz } from '../plan/texte'
import { Ring, stand } from './ZielKarte'
import { de } from '../../i18n/de'

export function ZielPage() {
  const { m } = useMeine(), e = m?.vorlieben.ziel?.event
  if (!m) return null
  if (!e) return <Navigate to="/account/einstellungen/plan" replace />
  return <Voll name={de.ziel.titel} ziel="/"><Kopf titel={de.ziel.titel} /><Weg m={m} e={e} /></Voll>
}

const tag = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('de-DE', { day: 'numeric', month: 'short' })

/** Plan der neuen Etappe. Von Hand zusammengestellte Krafttrainings bleiben, wie sie sind. */
export function naechsterPlan(m: Pick<Meine, 'vorlieben' | 'basis'>): Einheit[] {
  const days = m.basis.length ? m.basis.map((t) => t.d) : m.vorlieben.days
  return planAus({ ...m.vorlieben, days }, m.basis).map((t) => { const alt = m.basis.find((x) => x.d === t.d); return t.art === 'kraft' && alt?.art === 'kraft' && alt.eigen ? { ...alt, event: t.event } : t })
}

function Weg({ m, e }: { m: Meine; e: EventZiel }) {
  const navigate = useNavigate(), handlung = usePlanHandlung(m)!, s = stand(m, e), t = de.ziel
  const sport = REZEPT[e.art].lang.rad ? 'rad' : 'lauf', wochen = useMemo(() => (mitAusdauer({ event: e.art, fokus: e.fokus ?? '' }) ? laengen(e, sport) : []), [e, sport]), hoch = Math.max(...wochen)
  const neu = useMemo(() => (s.faellig ? naechsterPlan(m) : []), [m, s.faellig]), jetzt = s.l[s.nr]

  return (
    <div className="zielseite">
      <section className="zheld">
        <div className="zrund"><Ring anteil={s.anteil} /><Figur groesse={150} laune={s.tage <= 0 ? 'jubel' : ''} /></div>
        {s.tage > 0 ? <><p className="ztage"><b>{s.tage}</b><span>{t.tage(s.tage)}</span></p><h2>{s.name}</h2></> : <h2>{s.tage === 0 ? `${t.heuteIst} ${t.dranbleiben}` : t.vorbeiText(s.name)}</h2>}
      </section>

      {s.faellig && (
        <section className="zneu">
          <h3>{t.neu}</h3><p>{t.neuText(t.phasen[jetzt.phase][0])}</p>
          <ul>{neu.map((x) => <li key={x.d}><i>{de.plan.weekdaysShort[x.d]}</i><b>{x.name}</b><span>{kurz(fuerTag(x, addDays(weekStart(m.heute), x.d)))}</span></li>)}</ul>
          <Knopf className="haupt" tun={async () => { const ok = await handlung.immer(neu, { etappe: s.nr }); if (ok) toast(t.gestartet); return ok }}>{t.starten}</Knopf>
        </section>
      )}

      {wochen.length > 1 && s.tage > 0 && (
        <section className="zwachs">
          <div className="reihe"><h3>{t.waechstTitel[sport]}</h3><p>{t.diese} <b>{dauerText(wochen[Math.min(s.woche, wochen.length - 1)])}</b></p></div>
          <div className="zbalken" role="img" aria-label={`${t.waechstTitel[sport]}: ${dauerText(wochen[0])} bis ${dauerText(hoch)}`}>
            {wochen.map((w, i) => <i key={i} className={i < s.woche ? 'da' : i === s.woche ? 'jetzt' : ''} style={{ height: `${(w / hoch) * 100}%`, '--i': i } as React.CSSProperties} />)}
          </div>
          <div className="zunter"><span>{tag(e.seit)}</span><span>{t.laengste} {dauerText(hoch)}</span><span>{tag(e.am)}</span></div>
        </section>
      )}

      <section>
        <h3>{t.etappen}</h3>
        <ol className="zweg">
          {s.l.map((x, i) => (
            <li key={x.ab} className={i < s.nr || s.tage < 0 ? 'da' : i === s.nr ? 'jetzt' : ''} aria-current={i === s.nr ? 'step' : undefined}>
              <strong>{t.phasen[x.phase][0]}</strong><span>{i === s.nr && s.tage >= 0 ? t.woche(Math.min(x.wochen, s.woche - s.l.slice(0, i).reduce((a, y) => a + y.wochen, 0) + 1), x.wochen) : `${tag(x.ab)} bis ${tag(i === s.l.length - 1 ? e.am : addDays(x.ab, x.wochen * 7 - 1))}`}</span>
              {i === s.nr && <p>{t.phasen[x.phase][1]}</p>}
            </li>
          ))}
          <li className="fahne"><strong>{s.name}</strong><span>{new Date(`${e.am}T12:00:00`).toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span></li>
        </ol>
      </section>
      <button className="leise zart breit" onClick={() => void navigate('/account/einstellungen/plan')}>{t.aendern}</button>
    </div>
  )
}
