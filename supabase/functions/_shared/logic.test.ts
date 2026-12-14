import { handleNudge, handleNotifyPost, type Deps } from './logic.ts'
import type { PlanSession } from '../../../shared/domain/types.ts'

const plan: PlanSession[] = [{ id: 'p', userId: 'b', weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [], validFrom: '2026-01-01', validTo: null }]

function deps(over: Partial<Deps> = {}): Deps & { sent: { userId: string; title: string; body: string }[] } {
  const sent: { userId: string; title: string; body: string }[] = []
  return {
    sent,
    sharesGroup: async () => true,
    displayName: async (id) => (id === 'a' ? 'Gabriel' : 'Freund'),
    weekActivity: async () => ({ plans: plan, posts: [], jokers: [] }),
    insertNudge: async () => true,
    groupMates: async () => ['b', 'c'],
    getPost: async () => ({ id: 'x', userId: 'a', planSessionId: 'p', forDate: '2026-12-14', takenOn: '2026-12-14', createdAt: '2026-12-14T17:00:00Z' }),
    planName: async () => 'Push',
    sendPush: async (userId, title, body) => { sent.push({ userId, title, body }) },
    ...over,
  }
}

test('nudge sends push when recipient has open session today', async () => {
  const d = deps()
  const r = await handleNudge(d, 'a', 'b', '2026-12-14')
  expect(r.status).toBe(200)
  expect(d.sent).toEqual([{ userId: 'b', title: 'Fitnessbuch', body: 'Gabriel stupst dich an: Push steht noch aus 💪' }])
})

test('second nudge same day is 429', async () => {
  const r = await handleNudge(deps({ insertNudge: async () => false }), 'a', 'b', '2026-12-14')
  expect(r.status).toBe(429)
})

test('nudge without open session is 400', async () => {
  const r = await handleNudge(deps(), 'a', 'b', '2026-12-15')
  expect(r.status).toBe(400)
})

test('nudge to stranger is 403', async () => {
  const r = await handleNudge(deps({ sharesGroup: async () => false }), 'a', 'x', '2026-12-14')
  expect(r.status).toBe(403)
})

test('cannot nudge yourself', async () => {
  expect((await handleNudge(deps(), 'a', 'a', '2026-12-14')).status).toBe(400)
})

test('notify-post informs group mates except author', async () => {
  const d = deps()
  const r = await handleNotifyPost(d, 'a', 'x')
  expect(r.status).toBe(200)
  expect(d.sent.map((s) => s.userId)).toEqual(['b', 'c'])
  expect(d.sent[0].body).toBe('Gabriel hat trainiert: Push')
})

test('notify-post only for own post', async () => {
  expect((await handleNotifyPost(deps(), 'b', 'x')).status).toBe(403)
})
