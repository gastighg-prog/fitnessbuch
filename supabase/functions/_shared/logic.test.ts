// @vitest-environment node
import { handleNotifyPost, handleNudge, handleRemind, handleStamp, type Deps } from './logic.ts'
import type { PlanSession } from '../../../shared/domain/types.ts'

const plan: PlanSession[] = [{ id: 'p', userId: 'b', weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [], validFrom: '2026-01-01', validTo: null }]

function deps(over: Partial<Deps> = {}): Deps & { sent: { userId: string; title: string; body: string }[] } {
  const sent: { userId: string; title: string; body: string }[] = [], gesendet = new Set<string>()
  return {
    sent,
    sharesGroup: async () => true,
    displayName: async (id) => (id === 'a' ? 'Alex' : 'Freund'),
    weekActivity: async () => ({ plans: plan, posts: [], jokers: [] }),
    insertNudge: async () => true,
    groupMates: async () => ['b', 'c'],
    getPost: async () => ({ id: 'x', userId: 'a', planSessionId: 'p', forDate: '2026-12-14', takenOn: '2026-12-14', createdAt: '2026-12-14T17:00:00Z' }),
    planName: async () => 'Push',
    stampOf: async () => 'stark',
    prefs: async () => ({}),
    subscribers: async () => ['b'],
    once: async (u, k) => { const x = u + k; if (gesendet.has(x)) return false; gesendet.add(x); return true },
    sendPush: async (userId, title, body) => { sent.push({ userId, title, body }) },
    ...over,
  }
}

test('nudge sends push when recipient has open session today', async () => {
  const d = deps()
  const r = await handleNudge(d, 'a', 'b', '2026-12-14')
  expect(r.status).toBe(200)
  expect(d.sent).toEqual([{ userId: 'b', title: 'Proof', body: 'Alex stupst dich an: Push steht noch aus.' }])
})

test('Mitteilungen kommen in der Sprache der Person, die sie bekommt', async () => {
  const d = deps({ prefs: async (u) => (u === 'b' ? { sprache: 'es' } : u === 'c' ? { sprache: 'xx' } : { sprache: 'fr' }), planName: async () => 'Beine', weekActivity: async () => ({ plans: [{ ...plan[0], name: 'Beine' }], posts: [], jokers: [] }) })
  await handleNudge(d, 'a', 'b', '2026-12-14')
  await handleNotifyPost(d, 'a', 'x')
  await handleStamp(d, 'b', 'x')
  expect(d.sent.map((s) => s.body)).toEqual(['Alex te da un toque. Te falta: Piernas.', 'Alex ha entrenado: Piernas', 'Alex hat trainiert: Beine', 'Freund trouve ta photo énorme.'])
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
  expect(d.sent[0].body).toBe('Alex hat trainiert: Push')
})

test('notify-post only for own post', async () => {
  expect((await handleNotifyPost(deps(), 'b', 'x')).status).toBe(403)
})

test('the same post is announced only once', async () => {
  const d = deps()
  await handleNotifyPost(d, 'a', 'x'); await handleNotifyPost(d, 'a', 'x')
  expect(d.sent).toHaveLength(2)
})

test('stamp tells the person in the photo once, not on every change', async () => {
  const d = deps({ stampOf: async () => 'respekt' })
  await handleStamp(d, 'b', 'x'); await handleStamp(d, 'b', 'x')
  expect(d.sent).toEqual([{ userId: 'a', title: 'Proof', body: 'Freund findet, dein Foto verdient Respekt.' }])
})

test('no stamp, own photo or switched off: nothing is sent', async () => {
  const ohne = deps({ stampOf: async () => null }), aus = deps({ prefs: async () => ({ stempel: false }) }), selbst = deps()
  expect([(await handleStamp(ohne, 'b', 'x')).status, (await handleStamp(selbst, 'a', 'x')).status, (await handleStamp(aus, 'b', 'x')).body]).toEqual([403, 403, 'off'])
  expect([...ohne.sent, ...aus.sent, ...selbst.sent]).toEqual([])
})

test('reminder on training days at four, once', async () => {
  const d = deps()
  expect((await handleRemind(d, '2026-12-14', 15)).body).toBe('not now')
  await handleRemind(d, '2026-12-14', 16); await handleRemind(d, '2026-12-14', 16)
  expect(d.sent).toEqual([{ userId: 'b', title: 'Proof', body: 'Push wartet heute auf dein Foto.' }])
  await handleRemind(d, '2026-12-15', 16)
  expect(d.sent).toHaveLength(1)
})

test('coach replaces the reminder when he has a reason', async () => {
  const taeglich = ([1, 2, 3, 4, 5, 6, 7] as const).map((weekday) => ({ ...plan[0], id: `p${weekday}`, weekday }))
  const d = deps({ weekActivity: async () => ({ plans: taeglich, posts: [], jokers: [] }) })
  await handleRemind(d, '2026-12-16', 16)
  expect(d.sent).toEqual([{ userId: 'b', title: 'Dein Coach', body: 'Zwei Trainings verpasst. Alles gut bei dir?' }])
  const still = deps({ weekActivity: async () => ({ plans: taeglich, posts: [], jokers: [] }), prefs: async () => ({ coachPush: false, erinnern: false }) })
  await handleRemind(still, '2026-12-16', 16)
  expect(still.sent).toEqual([])
})

test('red 1 on the icon only while a training is open today', async () => {
  const taeglich = ([1, 2, 3] as const).map((weekday) => ({ ...plan[0], id: `p${weekday}`, weekday })), arten: string[] = []
  const d = deps({ weekActivity: async () => ({ plans: taeglich, posts: [], jokers: [] }), sendPush: async (_u, _t, _b, kind) => { arten.push(kind) } })
  await handleRemind(d, '2026-12-14', 16) // Montag, Training offen
  await handleRemind(d, '2026-12-17', 16) // Donnerstag frei, der Coach fragt nur nach
  expect(arten).toEqual(['heute', 'andere'])
})

test('one broken account does not stop the others', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  const d = deps({ subscribers: async () => ['kaputt', 'b'], prefs: async (u) => { if (u === 'kaputt') throw new Error('x'); return {} } })
  await handleRemind(d, '2026-12-14', 16)
  expect(d.sent.map((s) => s.userId)).toEqual(['b'])
})
