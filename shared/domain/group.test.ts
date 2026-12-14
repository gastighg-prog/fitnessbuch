import { groupWeek, groupStreak, type GroupMember } from './group.ts'
import type { PlanSession, Post } from './types.ts'

const members: GroupMember[] = [{ userId: 'a', joinedOn: '2026-11-30' }, { userId: 'b', joinedOn: '2026-11-30' }]
const plan: PlanSession[] = [
  { id: 'pa', userId: 'a', weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [], validFrom: '2026-01-01', validTo: null },
  { id: 'pb', userId: 'b', weekday: 3, sport: 'laufen', name: 'Lauf', partnerIds: [], validFrom: '2026-01-01', validTo: null },
]
const post = (userId: string, sid: string, date: string, taken = date): Post => ({ id: sid + date, userId, planSessionId: sid, forDate: date, takenOn: taken, createdAt: '' })

test('groupWeek returns slots per member', () => {
  const w = groupWeek(members, plan, [post('a', 'pa', '2026-12-14')], [], '2026-12-14', '2026-12-16')
  expect(w.map((m) => [m.userId, m.slots.map((s) => s.state)])).toEqual([['a', ['erledigt']], ['b', ['offen']]])
})

test('streak counts completed past weeks, current week not counted', () => {
  const posts = [
    post('a', 'pa', '2026-11-30'), post('b', 'pb', '2026-12-02'),
    post('a', 'pa', '2026-12-07'), post('b', 'pb', '2026-12-11', '2026-12-11'),
  ]
  // Woche 7.12.: b hat Mi (9.12.) per Ausweichtermin am Fr nachgeholt
  posts[3] = post('b', 'pb', '2026-12-09', '2026-12-11')
  expect(groupStreak(members, plan, posts, [], '2026-12-16')).toBe(2)
})

test('streak breaks on gap', () => {
  const posts = [post('a', 'pa', '2026-11-30'), post('a', 'pa', '2026-12-07'), post('b', 'pb', '2026-12-09')]
  expect(groupStreak(members, plan, posts, [], '2026-12-16')).toBe(1)
})

test('member joining later does not break earlier weeks', () => {
  const m2: GroupMember[] = [{ userId: 'a', joinedOn: '2026-11-30' }, { userId: 'b', joinedOn: '2026-12-10' }]
  const posts = [post('a', 'pa', '2026-11-30'), post('a', 'pa', '2026-12-07')]
  expect(groupStreak(m2, plan, posts, [], '2026-12-16')).toBe(2)
})
