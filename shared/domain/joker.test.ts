import { canUseJoker, jokerDateAllowed } from './joker.ts'
import type { Joker } from './types.ts'

const j = (forDate: string): Joker => ({ id: forDate, userId: 'u', planSessionId: 's', forDate, reason: 'krank' })

test('limit per calendar month', () => {
  const used = [j('2026-12-01'), j('2026-12-08')]
  expect(canUseJoker(used, '2026-12-20', 2)).toBe(false)
  expect(canUseJoker(used, '2027-01-02', 2)).toBe(true)
  expect(canUseJoker([j('2026-12-01')], '2026-12-20', 2)).toBe(true)
})

test('joker only for today or tomorrow', () => {
  expect(jokerDateAllowed('2026-12-16', '2026-12-14')).toBe(false)
  expect(jokerDateAllowed('2026-12-15', '2026-12-14')).toBe(true)
  expect(jokerDateAllowed('2026-12-14', '2026-12-14')).toBe(true)
  expect(jokerDateAllowed('2026-12-13', '2026-12-14')).toBe(false)
})
