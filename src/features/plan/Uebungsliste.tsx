import type { Einheit } from '../../../shared/training/plan.ts'
import { ersteUebung, hatFigur } from '../../ui/UebungsFigur'
import { de } from '../../i18n/de'

/** Übungen eines Trainings zum Lesen; Tippen auf den Namen zeigt, wie es geht. */
export function Uebungsliste({ t, onTechnik }: { t: Einheit; onTechnik: (name: string) => void }) {
  if (!t.bloecke.length) return <p className="rat2">{de.plan.ohneUebungen}</p>
  return (
    <div className="ueb liste2">
      {t.art === 'kraft' && !!t.warm && <p className="warm">{de.plan.aufwaermen(t.warm)}<small>{de.plan.aufwaermenWie}</small></p>}
      {t.bloecke.map((b, i) => (
        <div key={i} className={b.length > 1 ? 'paar' : undefined}>
          {b.map((z) => (
            <div key={z.name} className="zeile">
              <b>{hatFigur(z.name) ? <button aria-label={de.plan.soGeht(z.name)} onClick={() => onTechnik(ersteUebung(z.name))}>{z.name}</button> : z.name}{t.art !== 'kraft' && z.tipp && <small>{z.tipp}</small>}</b>
              <span>{z.saetze > 1 ? `${z.saetze} × ` : ''}{z.wdh}</span>
            </div>
          ))}
          {b.length > 1 && <em>{b.length > 2 ? de.plan.runden : de.plan.imWechsel}</em>}
        </div>
      ))}
    </div>
  )
}
