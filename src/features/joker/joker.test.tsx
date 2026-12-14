import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { JokerButton } from './JokerButton'
import type { Joker, SessionSlot, PlanSession } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

const s: PlanSession = { id: 'mo', userId: 'u', weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [], validFrom: '2026-01-01', validTo: null }
const slot = (date: string, state: SessionSlot['state'] = 'offen'): SessionSlot => ({ session: s, date, state })
const j = (d: string): Joker => ({ id: d, userId: 'u', planSessionId: 'x', forDate: d, reason: 'pause' })

test('hidden when no open slot today or tomorrow', () => {
  const { container } = render(<JokerButton slots={[slot('2026-12-16')]} myJokers={[]} limit={2} today="2026-12-14" onSet={vi.fn()} />)
  expect(container).toBeEmptyDOMElement()
})

test('hidden for done slots', () => {
  const { container } = render(<JokerButton slots={[slot('2026-12-14', 'erledigt')]} myJokers={[]} limit={2} today="2026-12-14" onSet={vi.fn()} />)
  expect(container).toBeEmptyDOMElement()
})

test('disabled with message when monthly limit reached', () => {
  render(<JokerButton slots={[slot('2026-12-14')]} myJokers={[j('2026-12-01'), j('2026-12-05')]} limit={2} today="2026-12-14" onSet={vi.fn()} />)
  expect(screen.getByRole('button', { name: /Joker/ })).toBeDisabled()
  expect(screen.getByText(de.joker.limitReached)).toBeInTheDocument()
})

test('choose krank sets joker for slot', async () => {
  const onSet = vi.fn()
  render(<JokerButton slots={[slot('2026-12-14')]} myJokers={[]} limit={2} today="2026-12-14" onSet={onSet} />)
  await userEvent.click(screen.getByRole('button', { name: /Joker/ }))
  await userEvent.click(screen.getByRole('button', { name: de.joker.krank }))
  expect(onSet).toHaveBeenCalledWith({ planSessionId: 'mo', forDate: '2026-12-14', reason: 'krank' })
})

test('shows error when saving failed', () => {
  render(<JokerButton slots={[slot('2026-12-14')]} myJokers={[]} limit={2} today="2026-12-14" onSet={vi.fn()} error="Joker-Limit erreicht" />)
  expect(screen.getByRole('alert')).toHaveTextContent('Joker-Limit erreicht')
})
