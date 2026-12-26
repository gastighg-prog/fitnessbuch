// @vitest-environment node
import { serie, wochentage } from './tage.ts'
import type { Joker, PlanSession, Post } from './types.ts'

const HEUTE = '2026-12-25' // Freitag
const s = (id: string, weekday: number, over: Partial<PlanSession> = {}): PlanSession => ({
  id, userId: 'u', weekday: weekday as PlanSession['weekday'], sport: 'kraft', name: id, partnerIds: [], validFrom: '2026-12-01', validTo: null, ...over,
})
const post = (id: string, takenOn: string, planSessionId: string | null, forDate: string | null = takenOn): Post => ({ id, userId: 'u', takenOn, planSessionId, forDate, createdAt: `${takenOn}T17:00:00Z` })

test('jeder Tag hat seinen Stand', () => {
  const joker: Joker = { id: 'j', userId: 'u', planSessionId: 'sa', forDate: '2026-12-26', reason: 'pause' }
  const tage = wochentage([s('mo', 1), s('di', 2), s('fr', 5), s('sa', 6)], [post('p', '2026-12-21', 'mo')], [joker], 'u', HEUTE)
  expect(tage.map((t) => t.stand)).toEqual(['fertig', 'verpasst', 'pause', 'pause', 'offen', 'joker', 'pause'])
  expect(tage[0].post?.id).toBe('p')
  expect(tage[4].t?.name).toBe('fr')
})

test('vergangene Tage ohne Foto zeigen das Training der nächsten Woche', () => {
  const alt = s('alt', 2, { validTo: '2026-12-24' }), neu = s('neu', 2, { validFrom: '2026-12-25' })
  const di = wochentage([alt, neu], [], [], 'u', HEUTE)[1]
  expect([di.stand, di.t?.name, di.am]).toEqual(['verpasst', 'neu', '2026-12-29'])
})

test('nachgeholt: Foto steht am Tag der Aufnahme, das Training von heute bleibt offen', () => {
  const tage = wochentage([s('mo', 1), s('fr', 5)], [post('p', HEUTE, 'mo', '2026-12-21')], [], 'u', HEUTE)
  expect([tage[0].stand, tage[0].post]).toEqual(['fertig', undefined])
  expect([tage[4].stand, tage[4].post?.id]).toEqual(['offen', 'p'])
})

test('Extra-Training ohne Plan gilt als fertig', () => {
  expect(wochentage([], [post('p', HEUTE, null, null)], [], 'u', HEUTE)[4].stand).toBe('fertig')
})

test('Serie zählt fertige Wochen und die laufende, wenn sie voll ist', () => {
  const plan = [s('mo', 1, { validFrom: '2026-12-07' })]
  const posts = [post('a', '2026-12-07', 'mo'), post('b', '2026-12-14', 'mo')]
  expect(serie(plan, posts, [], 'u', HEUTE)).toEqual({ done: 0, planned: 1, voll: false, wochen: 2 })
  expect(serie(plan, [...posts, post('c', '2026-12-21', 'mo')], [], 'u', HEUTE)).toEqual({ done: 1, planned: 1, voll: true, wochen: 3 })
  expect(serie([], [], [], 'u', HEUTE)).toEqual({ done: 0, planned: 0, voll: false, wochen: 0 })
})
