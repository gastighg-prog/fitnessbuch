import type { Joker, LocalDate, SessionSlot } from '../../../shared/domain/types.ts'
import { JokerButton } from '../joker/JokerButton'
import { useSetJoker } from '../../lib/queries/jokers'
import { useSettings } from '../../lib/queries/settings'

interface Props {
  memberId: string
  isMe: boolean
  weekSlots: SessionSlot[]
  jokers: Joker[]
  today: LocalDate
}

export function TodayActions({ memberId, isMe, weekSlots, jokers, today }: Props) {
  const settings = useSettings()
  const setJoker = useSetJoker(memberId)
  if (!isMe || !settings.data) return null
  return (
    <JokerButton slots={weekSlots} myJokers={jokers.filter((j) => j.userId === memberId)}
      limit={settings.data.jokerLimitPerMonth} today={today} onSet={(j) => setJoker.mutate(j)} />
  )
}
