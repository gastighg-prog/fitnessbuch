import { useState } from 'react'
import type { Joker, LocalDate, SessionSlot } from '../../../shared/domain/types.ts'
import { JokerButton } from '../joker/JokerButton'
import { NudgeButton } from '../push/NudgeButton'
import { nudge } from '../push/usePush'
import { useMonthJokers, useSetJoker } from '../../lib/queries/jokers'
import { de } from '../../i18n/de'
import { useSettings } from '../../lib/queries/settings'

interface Props {
  memberId: string
  isMe: boolean
  weekSlots: SessionSlot[]
  jokers?: Joker[]
  today: LocalDate
}

export function TodayActions({ memberId, isMe, weekSlots, jokers, today }: Props) {
  const settings = useSettings()
  const setJoker = useSetJoker(memberId)
  const monthJokers = useMonthJokers(memberId, today)
  const [nudgeState, setNudgeState] = useState<'idle' | 'busy' | 'done'>('idle')

  if (!isMe) {
    return (
      <NudgeButton todaySlots={weekSlots.filter((s) => s.date === today)} state={nudgeState}
        onNudge={async () => {
          setNudgeState('busy')
          const r = await nudge(memberId)
          setNudgeState(r === 'error' ? 'idle' : 'done')
        }} />
    )
  }
  if (!settings.data || !monthJokers.data) return null
  return (
    <JokerButton slots={weekSlots} myJokers={monthJokers.data}
      limit={settings.data.jokerLimitPerMonth} today={today} onSet={(j) => setJoker.mutate(j)}
      error={setJoker.isError ? (setJoker.error as Error).message || de.common.error : null} />
  )
}
