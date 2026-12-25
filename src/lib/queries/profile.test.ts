const { upload, remove, update, eq } = vi.hoisted(() => ({ upload: vi.fn(), remove: vi.fn(), update: vi.fn(), eq: vi.fn() }))
vi.mock('../supabase', () => ({
  supabase: {
    storage: { from: () => ({ upload, remove }) },
    from: () => ({ update: (v: unknown) => { update(v); return { eq } } }),
  },
}))
vi.mock('../image', () => ({ resizeJpeg: vi.fn().mockResolvedValue(new Blob(['klein'])) }))
import { saveAvatar, saveName } from './profile'

beforeEach(() => {
  for (const f of [upload, remove, update, eq]) f.mockReset()
  upload.mockResolvedValue({ error: null })
  remove.mockResolvedValue({ error: null })
  eq.mockResolvedValue({ error: null })
})

test('saveName trims and updates only the own profile', async () => {
  await saveName('u1', '  Gabriel ')
  expect(update).toHaveBeenCalledWith({ display_name: 'Gabriel' })
  expect(eq).toHaveBeenCalledWith('id', 'u1')
})

test('saveAvatar stores a new file in the own folder, then removes the old one', async () => {
  await saveAvatar('u1', new Blob(['x']), 'u1/avatar/alt.jpg')
  const path = upload.mock.calls[0][0] as string
  expect(path).toMatch(/^u1\/avatar\/.+\.jpg$/)
  expect(update).toHaveBeenCalledWith({ avatar_path: path })
  expect(remove).toHaveBeenCalledWith(['u1/avatar/alt.jpg'])
})

test('a failed profile update keeps the old picture and cleans up the new file', async () => {
  eq.mockResolvedValue({ error: new Error('db') })
  await expect(saveAvatar('u1', new Blob(['x']), 'u1/avatar/alt.jpg')).rejects.toThrow('db')
  expect(remove).toHaveBeenCalledTimes(1)
  expect(remove).toHaveBeenCalledWith([upload.mock.calls[0][0]])
})

test('a failed upload leaves the profile alone', async () => {
  upload.mockResolvedValue({ error: new Error('net') })
  await expect(saveAvatar('u1', new Blob(['x']), null)).rejects.toThrow('net')
  expect(update).not.toHaveBeenCalled()
})
