import 'fake-indexeddb/auto'
import { enqueue, flush, pending, PermanentError, type PendingPost } from './outbox'

const p = (clientId: string): PendingPost => ({
  clientId, userId: 'u', back: new Blob(['b']), front: null, planSessionId: null, forDate: null, caption: null, takenOn: '2026-12-14',
})

beforeEach(async () => { await flush(async () => 'ok') })

test('failed upload stays queued and is sent once later', async () => {
  await enqueue(p('c1'))
  const failing = vi.fn(async () => { throw new Error('offline') })
  await flush(failing)
  expect((await pending()).map((x) => x.clientId)).toEqual(['c1'])
  const ok = vi.fn(async () => 'ok' as const)
  await flush(ok)
  expect(ok).toHaveBeenCalledTimes(1)
  expect(await pending()).toEqual([])
})

test('duplicate on server removes entry', async () => {
  await enqueue(p('c2'))
  await flush(async () => 'duplicate')
  expect(await pending()).toEqual([])
})

test('concurrent flush does not send twice', async () => {
  await enqueue(p('c3'))
  const send = vi.fn(async () => { await new Promise((r) => setTimeout(r, 10)); return 'ok' as const })
  await Promise.all([flush(send), flush(send)])
  expect(send).toHaveBeenCalledTimes(1)
})

test('post enqueued while a flush is running is sent too', async () => {
  await enqueue(p('c4'))
  const sent: string[] = []
  let release!: () => void
  const gate = new Promise<void>((r) => { release = r })
  const send = vi.fn(async (x: PendingPost) => { sent.push(x.clientId); if (x.clientId === 'c4') await gate; return 'ok' as const })
  const first = flush(send)
  await new Promise((r) => setTimeout(r, 5))
  await enqueue(p('c5'))
  const second = flush(send)
  release()
  await Promise.all([first, second])
  expect(sent.sort()).toEqual(['c4', 'c5'])
  expect(await pending()).toEqual([])
})

test('permanent errors drop the entry and report it', async () => {
  await enqueue(p('c6'))
  const dropped: string[] = []
  await flush(async () => { throw new PermanentError('Foto ist zu alt') }, (x, e) => dropped.push(`${x.clientId}:${e.message}`))
  expect(dropped).toEqual(['c6:Foto ist zu alt'])
  expect(await pending()).toEqual([])
})
