const { upload, insert, invoke } = vi.hoisted(() => ({ upload: vi.fn(), insert: vi.fn(), invoke: vi.fn().mockResolvedValue({ error: null }) }))
vi.mock('../supabase', () => ({
  supabase: {
    storage: { from: () => ({ upload }) },
    from: () => ({ insert }),
    functions: { invoke },
  },
}))
import { sendPost } from './posts'
import { PermanentError } from '../outbox'

const p = { clientId: 'c1', userId: 'u1', back: new Blob(['b']), front: new Blob(['f']), planSessionId: 's', forDate: '2026-12-14', caption: null, takenOn: '2026-12-15' }

beforeEach(() => { upload.mockReset().mockResolvedValue({ error: null }); insert.mockReset() })

test('uploads both photos to user folder and inserts post with client id', async () => {
  insert.mockResolvedValue({ error: null })
  expect(await sendPost(p)).toBe('ok')
  expect(upload).toHaveBeenCalledWith('u1/c1/back.jpg', p.back, { contentType: 'image/jpeg', upsert: true })
  expect(upload).toHaveBeenCalledWith('u1/c1/front.jpg', p.front, { contentType: 'image/jpeg', upsert: true })
  expect(insert).toHaveBeenCalledWith({ id: 'c1', client_id: 'c1', user_id: 'u1', taken_on: '2026-12-15', plan_session_id: 's', for_date: '2026-12-14', back_path: 'u1/c1/back.jpg', front_path: 'u1/c1/front.jpg', caption: null })
})

test('unique violation means already posted', async () => {
  insert.mockResolvedValue({ error: { code: '23505' } })
  expect(await sendPost(p)).toBe('duplicate')
})

test('upload error throws so outbox keeps it', async () => {
  upload.mockResolvedValue({ error: new Error('net') })
  await expect(sendPost(p)).rejects.toThrow()
})

test('successful post notifies group mates, failures there are ignored', async () => {
  insert.mockResolvedValue({ error: null })
  invoke.mockRejectedValueOnce(new Error('push down'))
  expect(await sendPost(p)).toBe('ok')
  expect(invoke).toHaveBeenCalledWith('mitteilungen', { body: { art: 'foto', postId: 'c1' } })
})

test('rule violations from the server are permanent', async () => {
  insert.mockResolvedValue({ error: { code: 'P0001', message: 'Foto ist zu alt' } })
  await expect(sendPost(p)).rejects.toBeInstanceOf(PermanentError)
})
