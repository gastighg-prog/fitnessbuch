import { weekSlots, openSlotsForPosting, sessionsForWeek } from './status.ts'
import type { PlanSession, Post, Joker } from './types.ts'

const U = 'gabriel'
const W = '2026-12-14'
const push: PlanSession = { id: 'mo', userId: U, weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [], validFrom: '2026-01-01', validTo: null }
const pull: PlanSession = { id: 'mi', userId: U, weekday: 3, sport: 'kraft', name: 'Pull', partnerIds: [], validFrom: '2026-01-01', validTo: null }
const plan = [push, pull]
const post = (p: Partial<Post>): Post => ({ id: 'p', userId: U, takenOn: W, planSessionId: null, forDate: null, createdAt: '', ...p })
const state = (slots: ReturnType<typeof weekSlots>, id: string) => slots.find((s) => s.session.id === id)?.state

test('past day without post this week is verpasst, future is offen', () => {
  const s = weekSlots(plan, [], [], U, W, '2026-12-16', '2020-01-01')
  expect(state(s, 'mo')).toBe('verpasst')
  expect(state(s, 'mi')).toBe('offen')
})

test('after week ended missing sessions become luecke', () => {
  const s = weekSlots(plan, [], [], U, W, '2026-12-21', '2020-01-01')
  expect(state(s, 'mo')).toBe('luecke')
  expect(state(s, 'mi')).toBe('luecke')
})

test('post on planned day is erledigt', () => {
  const s = weekSlots(plan, [post({ takenOn: '2026-12-14', planSessionId: 'mo', forDate: '2026-12-14' })], [], U, W, '2026-12-21', '2020-01-01')
  expect(state(s, 'mo')).toBe('erledigt')
})

test('Ausweichtermin later in week is ausgewichen', () => {
  const s = weekSlots(plan, [post({ takenOn: '2026-12-17', planSessionId: 'mo', forDate: '2026-12-14' })], [], U, W, '2026-12-21', '2020-01-01')
  expect(state(s, 'mo')).toBe('ausgewichen')
})

test('Ausweichtermin ahead of time is ausgewichen', () => {
  const s = weekSlots(plan, [post({ takenOn: '2026-12-15', planSessionId: 'mi', forDate: '2026-12-16' })], [], U, W, '2026-12-15', '2020-01-01')
  expect(state(s, 'mi')).toBe('ausgewichen')
})

test('joker', () => {
  const j: Joker = { id: 'j', userId: U, planSessionId: 'mi', forDate: '2026-12-16', reason: 'krank' }
  const s = weekSlots(plan, [], [j], U, W, '2026-12-21', '2020-01-01')
  expect(state(s, 'mi')).toBe('joker')
})

test('plan change mid-week keeps old plan for past days', () => {
  const oldMo = { ...push, validTo: '2026-12-15' }
  const newMo: PlanSession = { ...push, id: 'mo2', name: 'Beine', validFrom: '2026-12-16' }
  const s = sessionsForWeek([oldMo, newMo, pull], U, W, '2020-01-01')
  expect(s.map((x) => x.session.id)).toEqual(['mo', 'mi'])
})

test('days before joining are not counted', () => {
  const s = sessionsForWeek(plan, U, W, '2026-12-16')
  expect(s.map((x) => x.session.id)).toEqual(['mi'])
})

test('sessions of other users are ignored', () => {
  const other = { ...push, id: 'x', userId: 'freund' }
  expect(sessionsForWeek([...plan, other], U, W, '2020-01-01').map((x) => x.session.id)).toEqual(['mo', 'mi'])
})

test('extra trainings do not mark sessions', () => {
  const s = weekSlots(plan, [post({ takenOn: '2026-12-14' })], [], U, W, '2026-12-21', '2020-01-01')
  expect(state(s, 'mo')).toBe('luecke')
})

test('openSlotsForPosting lists verpasst and offen, today first', () => {
  const s = weekSlots(plan, [], [], U, W, '2026-12-16', '2020-01-01')
  expect(openSlotsForPosting(s, '2026-12-16').map((x) => x.session.id)).toEqual(['mi', 'mo'])
  const thu = weekSlots(plan, [post({ takenOn: '2026-12-16', planSessionId: 'mi', forDate: '2026-12-16' })], [], U, W, '2026-12-17', '2020-01-01')
  expect(openSlotsForPosting(thu, '2026-12-17').map((x) => x.session.id)).toEqual(['mo'])
})

test('post for a session that was edited later the same day still counts', () => {
  const old = { ...push, validTo: '2026-12-13' } // am 14.12. geändert: alte Version endet gestern
  const edited: PlanSession = { ...push, id: 'mo2', name: 'Push schwer', validFrom: '2026-12-14' }
  const p = post({ takenOn: '2026-12-14', planSessionId: 'mo', forDate: '2026-12-14' })
  const s = weekSlots([old, edited, pull], [p], [], U, W, '2026-12-14', '2020-01-01')
  expect(state(s, 'mo2')).toBe('erledigt')
})

test('joker set before a plan edit still counts for the replacement session', () => {
  const old = { ...pull, validTo: '2026-12-13' }
  const edited: PlanSession = { ...pull, id: 'mi2', name: 'Pull leicht', validFrom: '2026-12-14' }
  const j: Joker = { id: 'j', userId: U, planSessionId: 'mi', forDate: '2026-12-16', reason: 'pause' }
  const s = weekSlots([push, old, edited], [], [j], U, W, '2026-12-14', '2020-01-01')
  expect(state(s, 'mi2')).toBe('joker')
})
