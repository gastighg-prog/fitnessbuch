import { gemerkterNutzer, holeMitNamen, SITZUNG, SUPABASE_KEY, SUPABASE_URL } from './sitzung'

const netz = vi.fn(async () => new Response('[]'))
beforeEach(() => { localStorage.clear(); netz.mockClear(); vi.stubGlobal('fetch', netz) })
afterEach(() => { vi.unstubAllGlobals() })
const angemeldet = () => localStorage.setItem(SITZUNG, JSON.stringify({ access_token: 'alt', refresh_token: 'r', expires_at: 1, user: { id: 'u' } }))
const frag = (token: string | null, pfad = '/rest/v1/training_prefs') => holeMitNamen(SUPABASE_URL + pfad, { headers: token ? { Authorization: `Bearer ${token}` } : {} })

test('an expired session still says who is signed in', () => {
  expect(gemerkterNutzer()).toBeNull()
  angemeldet()
  expect(gemerkterNutzer()?.id).toBe('u')
  localStorage.setItem(SITZUNG, 'kaputt')
  expect(gemerkterNutzer()).toBeNull()
})

test('signed in: no request leaves without the session, refreshing it still works', async () => {
  angemeldet()
  await expect(frag(SUPABASE_KEY)).rejects.toThrow('Failed to fetch')
  await expect(frag(null, '/functions/v1/mitteilungen')).rejects.toThrow('Failed to fetch')
  expect(netz).not.toHaveBeenCalled()
  await frag('echt'); await frag(SUPABASE_KEY, '/auth/v1/token?grant_type=refresh_token')
  expect(netz).toHaveBeenCalledTimes(2)
})

test('signed out: requests go out as before', async () => {
  await frag(SUPABASE_KEY)
  expect(netz).toHaveBeenCalledOnce()
})
