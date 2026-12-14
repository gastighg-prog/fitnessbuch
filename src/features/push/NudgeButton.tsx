import type { SessionSlot } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

export function NudgeButton({ todaySlots, onNudge, state }: { todaySlots: SessionSlot[]; onNudge: () => void; state: 'idle' | 'busy' | 'done' }) {
  if (!todaySlots.some((s) => s.state === 'offen')) return null
  return (
    <button className="secondary" disabled={state !== 'idle'} onClick={onNudge}>
      {state === 'done' ? de.push.nudged : de.push.nudge}
    </button>
  )
}
