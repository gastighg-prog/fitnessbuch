import { ownStats } from './stats.ts'
import type { Joker, PlanSession, Post } from './types.ts'

const plan: PlanSession[] = [
  { id: 'p', userId: 'a', weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [], validFrom: '2026-11-02', validTo: null },
]
const post = (date: string, sid: string | null = 'p', userId = 'a'): Post =>
  ({ id: `${userId}${sid}${date}`, userId, planSessionId: sid, forDate: sid && date, takenOn: date, createdAt: '' })
const none: Joker[] = []

test('counts all own trainings and those of this month', () => {
  const posts = [post('2026-11-30'), post('2026-12-07'), post('2026-12-08', null), post('2026-12-07', null, 'b')]
  expect(ownStats(posts, plan, none, 'a', '2026-12-16')).toMatchObject({ total: 3, thisMonth: 2 })
})

test('longest streak survives a later gap', () => {
  // Montage: 2., 9., 16. geschafft, 23. verpasst, 30. geschafft
  const posts = ['2026-11-02', '2026-11-09', '2026-11-16', '2026-11-30'].map((d) => post(d))
  expect(ownStats(posts, plan, none, 'a', '2026-12-08').longestStreak).toBe(3)
})

test('joker keeps the streak, the running week does not count yet', () => {
  const joker: Joker = { id: 'j', userId: 'a', planSessionId: 'p', forDate: '2026-11-09', reason: 'krank' }
  const posts = ['2026-11-02', '2026-11-16'].map((d) => post(d))
  expect(ownStats(posts, plan, [joker], 'a', '2026-11-18').longestStreak).toBe(2)
})

test('without a plan there is no streak, extra trainings still count', () => {
  expect(ownStats([post('2026-12-08', null)], [], none, 'a', '2026-12-16')).toEqual({ total: 1, thisMonth: 1, longestStreak: 0 })
})
