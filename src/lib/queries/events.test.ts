const { upsert, del, match } = vi.hoisted(() => ({ upsert: vi.fn(), del: vi.fn(), match: vi.fn() }))
vi.mock('../supabase', () => ({ supabase: { from: () => ({ upsert, delete: () => { del(); return { match } } }) } }))
import { setRsvp, toEvent } from './events'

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
