import { QueryClient } from '@tanstack/react-query'
import type { ClubEvent } from '../../../shared/domain/club.ts'

const { upsert, del, match, eq, toast } = vi.hoisted(() => ({ upsert: vi.fn(), del: vi.fn(), match: vi.fn(), eq: vi.fn(), toast: vi.fn() }))
vi.mock('../../ui/toast', () => ({ toast }))
vi.mock('../supabase', () => ({ supabase: { from: () => ({ upsert, delete: () => { del(); return { match, eq } } }) } }))
import { loescheTermin, setRsvp, toEvent } from './events'

beforeEach(() => {
  upsert.mockReset().mockResolvedValue({ error: null })
  match.mockReset().mockResolvedValue({ error: null })
})

test('joining twice is harmless, leaving removes only the own rsvp', async () => {
  await setRsvp('e1', 'u1', true)
  expect(upsert).toHaveBeenCalledWith({ event_id: 'e1', user_id: 'u1' }, { ignoreDuplicates: true })
  await setRsvp('e1', 'u1', false)
  expect(match).toHaveBeenCalledWith({ event_id: 'e1', user_id: 'u1' })
})

test('rsvp errors are thrown', async () => {
  upsert.mockResolvedValue({ error: new Error('net') })
  await expect(setRsvp('e1', 'u1', true)).rejects.toThrow('net')
})

test('row maps to a club event with everyone who joined', () => {
  expect(toEvent({
    id: 'e', group_id: 'g', created_by: 'u1', kind: 'rennen', title: 'Stadtlauf', starts_at: '2027-01-02T09:00:00+00:00',
    location: null, note: null, created_at: '', event_rsvps: [{ user_id: 'u1' }, { user_id: 'u2' }],
  })).toEqual({
    id: 'e', groupId: 'g', createdBy: 'u1', kind: 'rennen', title: 'Stadtlauf', startsAt: '2027-01-02T09:00:00+00:00',
    location: null, note: null, going: ['u1', 'u2'],
  })
})

describe('deleting an event', () => {
  const termin = { id: 'e', groupId: 'g', title: 'Lauf' } as ClubEvent
  const start = () => { const qc = new QueryClient(); qc.setQueryData(['events', 'g'], [termin, { ...termin, id: 'f' }]); loescheTermin(qc, termin); return qc }
  const ids = (qc: QueryClient) => qc.getQueryData<ClubEvent[]>(['events', 'g'])!.map((e) => e.id)
  beforeEach(() => { vi.useFakeTimers(); eq.mockReset().mockResolvedValue({ error: null }); toast.mockReset() })
  afterEach(() => { vi.useRealTimers() })

  test('is gone at once, the database follows after five seconds', async () => {
    const qc = start()
    expect(ids(qc)).toEqual(['f'])
    await vi.advanceTimersByTimeAsync(4900)
    expect(eq).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(200)
    expect(eq).toHaveBeenCalledExactlyOnceWith('id', 'e')
  })

  test('undo keeps it', async () => {
    const qc = start()
    ;(toast.mock.calls[0][2] as () => void)()
    await vi.advanceTimersByTimeAsync(10_000)
    expect(eq).not.toHaveBeenCalled()
    expect(qc.getQueryState(['events', 'g'])?.isInvalidated).toBe(true)
  })

  test('leaving the app deletes right away, only once', async () => {
    start()
    document.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(10_000)
    expect(eq).toHaveBeenCalledOnce()
  })
})
