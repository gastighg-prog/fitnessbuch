import { diffPlan, templateToDrafts, type SessionDraft } from './plan.ts'
import type { PlanSession } from './types.ts'

const cur: PlanSession[] = [
  { id: 'a', userId: 'u', weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [], validFrom: '2026-12-01', validTo: null },
  { id: 'b', userId: 'u', weekday: 3, sport: 'laufen', name: '5 km', partnerIds: ['f'], validFrom: '2026-12-01', validTo: null },
]
const d = (x: Partial<SessionDraft>): SessionDraft => ({ weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [], ...x })

test('template fills Mo/Mi/Fr with kraft sessions', () => {
  const drafts = templateToDrafts([{ weekday: 1, sport: 'kraft', name: 'Push' }, { weekday: 3, sport: 'kraft', name: 'Pull' }, { weekday: 5, sport: 'kraft', name: 'Beine' }])
  expect(drafts.map((x) => [x.weekday, x.sport, x.name])).toEqual([[1, 'kraft', 'Push'], [3, 'kraft', 'Pull'], [5, 'kraft', 'Beine']])
  expect(drafts.every((x) => x.id === undefined)).toBe(true)
})

test('unchanged sessions are untouched', () => {
  const r = diffPlan(cur, [d({ id: 'a' }), d({ id: 'b', weekday: 3, sport: 'laufen', name: '5 km', partnerIds: ['f'] })], '2026-12-16')
  expect(r).toEqual({ close: [], insert: [] })
})

test('changed session is closed yesterday and re-inserted from today', () => {
  const r = diffPlan(cur, [d({ id: 'a', name: 'Beine' }), d({ id: 'b', weekday: 3, sport: 'laufen', name: '5 km', partnerIds: ['f'] })], '2026-12-16')
  expect(r.close).toEqual([{ id: 'a', validTo: '2026-12-15' }])
  expect(r.insert).toEqual([{ weekday: 1, sport: 'kraft', name: 'Beine', partnerIds: [], validFrom: '2026-12-16' }])
})

test('removed session is closed, new ones inserted, several per day allowed', () => {
  const r = diffPlan(cur, [d({ id: 'a' }), d({ name: 'Laufen', sport: 'laufen' })], '2026-12-16')
  expect(r.close).toEqual([{ id: 'b', validTo: '2026-12-15' }])
  expect(r.insert).toHaveLength(1)
  expect(r.insert[0]).toMatchObject({ weekday: 1, name: 'Laufen', validFrom: '2026-12-16' })
})

test('partner change counts as change', () => {
  const r = diffPlan(cur, [d({ id: 'a' }), d({ id: 'b', weekday: 3, sport: 'laufen', name: '5 km', partnerIds: [] })], '2026-12-16')
  expect(r.close.map((c) => c.id)).toEqual(['b'])
})
