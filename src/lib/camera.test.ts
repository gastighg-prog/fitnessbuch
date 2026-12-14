import { captureDual, type CameraDeps } from './camera'

function fakeStream(label: string) {
  const stop = vi.fn()
  return { label, getTracks: () => [{ stop }], stop } as unknown as MediaStream & { stop: () => void; label: string }
}

function deps(over: Partial<CameraDeps> = {}): CameraDeps & { waits: number[] } {
  const waits: number[] = []
  return {
    waits,
    getUserMedia: vi.fn(async () => fakeStream('front')),
    grab: vi.fn(async (s: MediaStream) => new Blob([(s as unknown as { label: string }).label])),
    wait: async (ms: number) => { waits.push(ms) },
    ...over,
  }
}

test('takes back photo, switches to front after 1000 ms', async () => {
  const d = deps()
  const back = fakeStream('back')
  const r = await captureDual(back, d, { withSelfie: true })
  expect(await r.back.text()).toBe('back')
  expect(await r.front!.text()).toBe('front')
  expect(d.getUserMedia).toHaveBeenCalledWith({ video: { facingMode: { exact: 'user' } }, audio: false })
  expect(d.waits).toEqual([1000])
  expect((back as unknown as { stop: () => void }).stop).toHaveBeenCalled()
})

test('missing front camera gives front null', async () => {
  const err = Object.assign(new Error('no'), { name: 'OverconstrainedError' })
  const d = deps({ getUserMedia: vi.fn(async () => { throw err }) })
  const r = await captureDual(fakeStream('back'), d, { withSelfie: true })
  expect(r.front).toBeNull()
  expect(await r.back.text()).toBe('back')
})

test('withSelfie false skips front camera', async () => {
  const d = deps()
  const r = await captureDual(fakeStream('back'), d, { withSelfie: false })
  expect(r.front).toBeNull()
  expect(d.getUserMedia).not.toHaveBeenCalled()
})
