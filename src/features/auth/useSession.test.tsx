import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

type Hoerer = (e: string, s: { user: { id: string } } | null) => void
const { single, stand } = vi.hoisted(() => ({ single: vi.fn(), stand: { sitzung: { user: { id: 'u' } } as { user: { id: string } } | null, melde: null as Hoerer | null } }))
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: stand.sitzung } }),
      onAuthStateChange: (f: Hoerer) => { stand.melde = f; return { data: { subscription: { unsubscribe: () => {} } } } },
    },
    from: () => ({ select: () => ({ eq: () => ({ single }) }) }),
  },
}))
import { SITZUNG } from '../../lib/sitzung'
import { SessionProvider, useSession } from './useSession'

function Probe() {
  const { user, profile, loading, refreshProfile } = useSession()
  return <><button onClick={() => void refreshProfile()}>{profile?.display_name ?? 'leer'}</button><p>{loading ? 'lädt' : user ? 'drin' : 'draußen'}</p></>
}
beforeEach(() => { localStorage.clear(); single.mockReset(); stand.sitzung = { user: { id: 'u' } } })

test('a failed reload keeps the profile', async () => {
  single.mockResolvedValueOnce({ data: { id: 'u', display_name: 'G', avatar_path: null, is_admin: false }, error: null })
  render(<SessionProvider><Probe /></SessionProvider>)
  const button = await screen.findByRole('button', { name: 'G' })
  single.mockResolvedValueOnce({ data: null, error: new Error('net') })
  await userEvent.click(button)
  await waitFor(() => expect(single).toHaveBeenCalledTimes(2))
  expect(screen.getByRole('button', { name: 'G' })).toBeInTheDocument()
})

test('without network an expired session stays signed in until it is really gone', async () => {
  localStorage.setItem(SITZUNG, JSON.stringify({ refresh_token: 'r', expires_at: 1, user: { id: 'u' } }))
  localStorage.setItem('proof.profil', JSON.stringify({ id: 'u', display_name: 'G', avatar_path: null, is_admin: false }))
  stand.sitzung = null
  single.mockResolvedValue({ data: null, error: new Error('net') })
  render(<SessionProvider><Probe /></SessionProvider>)
  // sofort da, ohne auf Supabase zu warten
  expect(screen.getByText('drin')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'G' })).toBeInTheDocument()
  await act(async () => stand.melde!('INITIAL_SESSION', null))
  await waitFor(() => expect(single).toHaveBeenCalledTimes(2))
  expect(screen.getByText('drin')).toBeInTheDocument()
  // abgemeldet: Supabase löscht erst den Eintrag und meldet dann
  localStorage.removeItem(SITZUNG)
  await act(async () => stand.melde!('SIGNED_OUT', null))
  expect(screen.getByText('draußen')).toBeInTheDocument()
})
