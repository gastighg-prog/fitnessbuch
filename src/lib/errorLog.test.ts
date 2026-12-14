const { insert } = vi.hoisted(() => ({ insert: vi.fn().mockResolvedValue({ error: null }) }))
vi.mock('./supabase', () => ({ supabase: { from: () => ({ insert }) } }))
import { installErrorLogging, MAX_ERRORS_PER_SESSION } from './errorLog'

test('logs window errors, capped at 20 per session', () => {
  const uninstall = installErrorLogging()
  for (let i = 0; i < 25; i++) window.dispatchEvent(new ErrorEvent('error', { message: `boom ${i}`, error: new Error(`boom ${i}`) }))
  expect(MAX_ERRORS_PER_SESSION).toBe(20)
  expect(insert).toHaveBeenCalledTimes(20)
  expect(insert.mock.calls[0][0]).toMatchObject({ message: 'boom 0', url: expect.any(String), user_agent: expect.any(String) })
  uninstall()
})
