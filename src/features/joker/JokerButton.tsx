import { useState } from 'react'
import type { Joker, LocalDate, SessionSlot } from '../../../shared/domain/types.ts'
import { canUseJoker, jokerDateAllowed } from '../../../shared/domain/joker.ts'
import { weekdayOf } from '../../../shared/domain/week.ts'
import { de } from '../../i18n/de'

interface Props {
  slots: SessionSlot[]
  myJokers: Joker[]
  limit: number
  today: LocalDate
  onSet: (j: { planSessionId: string; forDate: LocalDate; reason: Joker['reason'] }) => void
  error?: string | null
}

export function JokerButton({ slots, myJokers, limit, today, onSet, error }: Props) {
  const [open, setOpen] = useState(false)
  const candidates = slots.filter((s) => s.state === 'offen' && jokerDateAllowed(s.date, today))
  const [pick, setPick] = useState(0)
  if (candidates.length === 0) return null
  const allowed = canUseJoker(myJokers, candidates[0].date, limit)
  const chosen = candidates[Math.min(pick, candidates.length - 1)]

  return (
    <span>
      <button className="secondary" disabled={!allowed} onClick={() => setOpen(!open)}>{de.joker.button}</button>
      {!allowed && <small className="muted"> {de.joker.limitReached}</small>}
      {error && <small className="error" role="alert"> {error}</small>}
      {open && allowed && (
        <span style={{ display: 'block', marginTop: 6 }}>
          {candidates.length > 1 && (
            <select aria-label={de.joker.which} value={pick} onChange={(e) => setPick(Number(e.target.value))}>
              {candidates.map((c, i) => (
                <option key={c.session.id + c.date} value={i}>{de.plan.weekdaysShort[weekdayOf(c.date) - 1]} · {c.session.name}</option>
              ))}
            </select>
          )}
          {(['krank', 'pause'] as const).map((reason) => (
            <button key={reason} className="secondary" style={{ marginLeft: 6 }}
              onClick={() => { setOpen(false); onSet({ planSessionId: chosen.session.id, forDate: chosen.date, reason }) }}>
              {de.joker[reason]}
            </button>
          ))}
        </span>
      )}
    </span>
  )
}
