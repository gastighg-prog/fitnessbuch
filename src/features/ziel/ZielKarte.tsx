import { useNavigate } from 'react-router-dom'
import { etappeAm, etappen, EVENT_NAMEN, tageBis, wocheNr } from '../../../shared/training/event.ts'
import type { EventZiel } from '../../../shared/training/typen.ts'
import type { Meine } from '../../lib/meine'
import { Linie } from '../../ui/icons'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

const U = 2 * Math.PI * 46
/** Ring, der sich vom ersten Tag bis zum Event füllt. */
export const Ring = ({ anteil }: { anteil: number }) => (
  <svg className="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="46" strokeDasharray={U} strokeDashoffset={U * (1 - Math.max(0.015, Math.min(1, anteil)))} /></svg>
)

/** Alles, was Karte und Seite über den Weg zum Event wissen müssen. */
export function stand(m: Pick<Meine, 'heute' | 'vorlieben' | 'sonder'>, e: EventZiel) {
  const l = etappen(e), nr = etappeAm(e, m.heute), tage = tageBis(e, m.heute), alle = Math.max(1, tageBis(e, e.seit))
  return {
    l, nr, tage, name: e.name || wort(EVENT_NAMEN[e.art]), anteil: 1 - tage / alle, woche: wocheNr(e, m.heute),
    // im Urlaub oder bei einer Verletzung fragt niemand nach der nächsten Etappe
    faellig: tage > 0 && nr > (m.vorlieben.etappe ?? 0) && !m.sonder,
  }
}

/** Auf Home: wie weit es noch ist. Ohne Ziel fragt sie einmal danach, bei Muskeln, Kraft und Fitness ist sie weg. */
export function ZielKarte({ m }: { m: Meine }) {
  const navigate = useNavigate(), ziel = m.vorlieben.ziel, e = ziel?.event, neu = () => void navigate('/account/einstellungen/plan')
  if (!ziel) return <section className="hinweis"><strong>{de.ziel.wofuerTrainierst}</strong><p>{de.ziel.wofuerText}</p><button className="leise" onClick={neu}>{de.ziel.festlegen}</button></section>
  if (!e) return null
  const s = stand(m, e)
  if (s.tage < 0) return <section className="hinweis"><strong>{de.ziel.vorbei}</strong><p>{de.ziel.vorbeiText(s.name)}</p><button className="leise" onClick={neu}>{de.ziel.festlegen}</button></section>
  return (
    <button className={`zielk${s.faellig ? ' faellig' : ''}`} onClick={() => void navigate('/ziel')}>
      <span className="zring"><Ring anteil={s.anteil} /><b>{s.tage || '!'}</b></span>
      <span className="ztext">
        <strong>{s.name}</strong>
        <small>{s.tage === 0 ? `${de.ziel.heuteIst} ${de.ziel.dranbleiben}` : s.faellig ? de.ziel.neu : `${s.tage} ${de.ziel.tage(s.tage)}, ${de.ziel.phasen[s.l[s.nr].phase][0]}`}</small>
        <span className="zetappen" aria-hidden="true">{s.l.map((x, i) => <i key={x.ab} className={i < s.nr ? 'da' : i === s.nr ? 'jetzt' : ''} style={{ flexGrow: x.wochen }} />)}</span>
      </span>
      <Linie n="weiter" />
    </button>
  )
}
