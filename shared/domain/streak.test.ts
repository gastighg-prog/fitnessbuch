import { currentStreak, weekResult, type MemberWeek } from './streak.ts'
import type { PlanSession, SessionSlot, SessionState } from './types.ts'

const session: PlanSession = { id: 's', userId: 'u', weekday: 1, sport: 'laufen', name: 'Lauf', partnerIds: [], validFrom: '2026-01-01', validTo: null }
const slot = (state: SessionState): SessionSlot => ({ session, date: '2026-12-14', state })

test('currentStreak counts geschafft, skips leer, stops at gerissen', () => {
  expect(currentStreak(['geschafft', 'leer', 'geschafft', 'gerissen', 'geschafft'])).toBe(2)
  expect(currentStreak([])).toBe(0)
})

test('weekResult gerissen when any luecke', () => {
  const m: MemberWeek[] = [{ userId: 'a', slots: [slot('erledigt')] }, { userId: 'b', slots: [slot('luecke')] }]
  expect(weekResult(m)).toBe('gerissen')
})

test('weekResult geschafft with erledigt, ausgewichen, joker', () => {
  expect(weekResult([{ userId: 'a', slots: [slot('erledigt'), slot('ausgewichen'), slot('joker')] }])).toBe('geschafft')
})

test('member without slots (joined later) does not break week', () => {
  expect(weekResult([{ userId: 'a', slots: [slot('erledigt')] }, { userId: 'neu', slots: [] }])).toBe('geschafft')
})

test('weekResult leer when nobody planned', () => {
  expect(weekResult([{ userId: 'a', slots: [] }])).toBe('leer')
})
