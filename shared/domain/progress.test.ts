import { monthDots, weekProgress } from './progress.ts'
import type { PlanSession, Post, SessionSlot, SessionState } from './types.ts'

const session: PlanSession = { id: 's', userId: 'u', weekday: 1, sport: 'laufen', name: 'Lauf', partnerIds: [], validFrom: '2026-01-01', validTo: null }
const slot = (state: SessionState): SessionSlot => ({ session, date: '2026-12-14', state })
const post = (userId: string, takenOn: string): Post => ({ id: userId + takenOn, userId, takenOn, planSessionId: null, forDate: null, createdAt: '' })

test('weekProgress counts done and moved, ignores joker', () => {
  const slots = (['erledigt', 'ausgewichen', 'joker', 'offen', 'verpasst'] as const).map(slot)
  expect(weekProgress(slots)).toEqual({ done: 2, planned: 4 })
})

test('weekProgress empty', () => {
  expect(weekProgress([])).toEqual({ done: 0, planned: 0 })
})

test('monthDots covers the whole month', () => {
  const dots = monthDots([], 'u', '2026-02-10')
  expect(dots).toHaveLength(28)
  expect(dots[0].date).toBe('2026-02-01')
  expect(dots[27].date).toBe('2026-02-28')
})

test('monthDots marks only own posts and today', () => {
  const dots = monthDots([post('u', '2026-02-03'), post('x', '2026-02-04')], 'u', '2026-02-10')
  expect(dots.filter((d) => d.trained).map((d) => d.date)).toEqual(['2026-02-03'])
  expect(dots.filter((d) => d.isToday).map((d) => d.date)).toEqual(['2026-02-10'])
})
