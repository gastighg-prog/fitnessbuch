import { postTitle } from '../book/titel'
import { Bild } from '../foto/Bild'
import { zeigFoto } from '../foto/FotoEbene'
import type { Meine } from '../../lib/meine'
import type { Tag } from '../../../shared/domain/tage.ts'
import { de } from '../../i18n/de'

const KLASSE: Record<Tag['stand'], string> = { offen: 'offen', fertig: 'quer', joker: 'joker', verpasst: 'verpasst', pause: 'ruhe' }

/** Die Woche als Filmstreifen: ein Feld je Tag. */
export function Film({ m }: { m: Meine }) {
  return (
    <ul className="film">
      {m.tage.map((t) => {
        const heute = t.date === m.heute, id = heute ? 'rahmen' : undefined, tag = de.plan.weekdays[t.d]
        return (
          <li key={t.d} className={heute ? 'heute' : undefined}>
            {t.post
              ? <button id={id} className="bild" aria-label={de.home.fotoVom(tag, postTitle(t.post, m.plans))} onClick={(e) => zeigFoto(t.post!, de.foto.deins, postTitle(t.post!, m.plans), e.currentTarget)}><Bild post={t.post} /></button>
              : <span id={id} className={`bild ${KLASSE[t.stand]}`} role="img" aria-label={`${tag}: ${de.home.stand[t.stand]}`} />}
            {de.plan.weekdaysShort[t.d]}
          </li>
        )
      })}
    </ul>
  )
}

/** Zahl, die hochrollt. */
export function Rolle({ n }: { n: number }) {
  return <span className="roll" aria-label={String(n)}><span aria-hidden="true" style={{ transform: `translateY(${-26 * n}px)` }}>{Array.from({ length: Math.max(21, n + 1) }, (_, i) => <b key={i}>{i}</b>)}</span></span>
}
