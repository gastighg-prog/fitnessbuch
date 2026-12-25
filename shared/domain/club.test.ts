import { berlinToIso, isoToBerlin, ranking, upcomingEvents, type ClubEvent } from './club.ts'
import type { MemberWeek } from './streak.ts'
import type { Post, SessionSlot, SessionState } from './types.ts'

const slot = (state: SessionState) => ({ state }) as SessionSlot
const week = (userId: string, ...states: SessionState[]): MemberWeek => ({ userId, slots: states.map(slot) })
const posts = (userId: string, n: number): Post[] =>
  Array.from({ length: n }, (_, i) => ({ id: `${userId}${i}`, userId, takenOn: '2026-12-21', planSessionId: null, forDate: null, createdAt: '' }))

test('ranking sorts by trainings, extra trainings count too', () => {
  const r = ranking([week('a', 'erledigt', 'offen'), week('b')], [...posts('a', 1), ...posts('b', 3)])
  expect(r).toEqual([
    { userId: 'b', trainings: 3, done: 0, planned: 0, place: 1 },
    { userId: 'a', trainings: 1, done: 1, planned: 2, place: 2 },
  ])
})

test('ranking breaks a tie by share of the own plan', () => {
  const r = ranking([week('a', 'erledigt', 'offen', 'offen'), week('b', 'erledigt')], [...posts('a', 1), ...posts('b', 1)])
  expect(r.map((x) => [x.userId, x.place])).toEqual([['b', 1], ['a', 2]])
})

test('a real tie shares the place and the next one is skipped', () => {
  const r = ranking([week('a'), week('b', 'erledigt'), week('c', 'erledigt')], [...posts('b', 1), ...posts('c', 1)])
  expect(r.map((x) => [x.userId, x.place])).toEqual([['b', 1], ['c', 1], ['a', 3]])
})

const event = (id: string, startsAt: string): ClubEvent =>
  ({ id, groupId: 'g', createdBy: 'a', kind: 'training', title: id, startsAt, location: null, note: null, going: [] })

test('upcoming events: next first, running ones stay for two hours', () => {
  const events = [event('später', '2027-01-05T17:00:00+00:00'), event('läuft', '2026-12-25T15:30:00+00:00'), event('vorbei', '2026-12-25T14:59:00+00:00'), event('bald', '2026-12-26T09:00:00+00:00')]
  expect(upcomingEvents(events, new Date('2026-12-25T17:00:00Z')).map((e) => e.id)).toEqual(['läuft', 'bald', 'später'])
})

test('Berlin wall time converts both ways in winter and summer', () => {
  expect(berlinToIso('2026-12-25T18:00')).toBe('2026-12-25T17:00:00.000Z')
  expect(berlinToIso('2026-07-01T18:00')).toBe('2026-07-01T16:00:00.000Z')
  expect(isoToBerlin('2026-12-25T17:00:00+00:00')).toBe('2026-12-25T18:00')
  expect(isoToBerlin('2026-07-01T22:30:00+00:00')).toBe('2026-07-02T00:30')
})
