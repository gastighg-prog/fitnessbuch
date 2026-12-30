import { useLayoutEffect, useRef } from 'react'
import { flach, neueUebung } from '../../../shared/training/bearbeiten.ts'
import { KATALOG } from '../../../shared/training/katalog.ts'
import { erleichtere, istUebung, kniff, leichtere } from '../../../shared/training/leichter.ts'
import { gleich, type Einheit } from '../../../shared/training/plan.ts'
import type { Uebung } from '../../../shared/training/typen.ts'
import type { Meine, PlanHandlung } from '../../lib/meine'
import { toast } from '../../ui/toast'
import { UebungsFigur } from '../../ui/UebungsFigur'
import { ladeLauf, speichereLauf, tausche as imLauf } from '../training/stand'
import { zeigBlatt } from './blattStore'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

/** "Zu schwer?": ein Kniff für dieselbe Übung und bis zu drei leichtere. Antippen tauscht sofort, im laufenden Training und im ganzen Plan. */
export function Leichter({ name, m, handlung, tausche }: { name: string; m: Meine; handlung: PlanHandlung; tausche?: (alt: string, neu: Uebung) => void }) {
  const box = useRef<HTMLDivElement>(null), v = m.vorlieben
  // steht im Training von heute oder in einem anderen
  const t = [m.jetzt.t, ...m.tage.map((x) => x.t), ...m.basis].find((x) => x && flach(x).some((z) => istUebung(z, name))), z = t && flach(t).find((x) => istUebung(x, name))
  const andere = z ? leichtere(name, v.mode === 'cali', flach(t).map((x) => x.name)) : []
  useLayoutEffect(() => { const b = box.current?.closest('.bogen'); if (b) b.scrollTop = 0 }, [])
  // ein angefangenes, gerade unterbrochenes Training liegt nur auf dem Gerät
  const heute = tausche ?? ((alt: string, neu: Uebung) => { const l = ladeLauf(); if (l) speichereLauf(imLauf(l, alt, neu)) })
  const neueste = useRef(handlung)
  neueste.current = handlung

  async function nimm(n: string) {
    const vorher: [Einheit, Einheit][] = []
    heute(name, neueUebung(n, KATALOG.get(n)!, v, z!.saetze))
    zeigBlatt(null)
    const ok = await handlung.ueberall((x) => { const y = erleichtere(x, name, n, v); if (y !== x) vorher.push([y, x]); return y })
    toast(ok ? de.plan.jetztDrin(wort(n)) : de.training.nurHeute, de.common.undo, () => {
      heute(n, z!)
      if (ok) void neueste.current.ueberall((x) => vorher.find(([y]) => gleich(y, x))?.[1] ?? x)
    })
  }
  return (
    <div ref={box}>
      <h2>{de.training.zuSchwer}</h2>
      <p className="unter">{wort(name)}</p>
      <h3>{de.training.soLeichter}</h3>
      <p className="kniff">{wort(kniff(name))}</p>
      {andere.length > 0 && (
        <>
          <h3>{de.training.oderProbier}</h3>
          <div className="leichter">
            {andere.map((n) => {
              const y = neueUebung(n, KATALOG.get(n)!, v, z!.saetze)
              return <button key={n} aria-label={wort(n)} onClick={() => void nimm(n)}><UebungsFigur name={n} /><span><strong>{wort(n)}</strong><small>{y.saetze} × {wort(y.wdh)}</small></span></button>
            })}
          </div>
          <p className="unter">{de.training.giltUeberall}</p>
        </>
      )}
      <button className="leise breit" onClick={() => zeigBlatt(null)}>{de.book.close}</button>
    </div>
  )
}
