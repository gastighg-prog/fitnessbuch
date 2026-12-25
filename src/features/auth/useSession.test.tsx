import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const { single } = vi.hoisted(() => ({ single: vi.fn() }))
vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { user: { id: 'u' } } } }),
      onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    },
    from: () => ({ select: () => ({ eq: () => ({ single }) }) }),
  },
}))
import { SessionProvider, useSession } from './useSession'

function Probe() {
  const { profile, refreshProfile } = useSession()
  return <button onClick={() => void refreshProfile()}>{profile?.display_name ?? 'leer'}</button>
}

test('a failed reload keeps the profile', async () => {
  single.mockResolvedValueOnce({ data: { id: 'u', display_name: 'G', avatar_path: null, is_admin: false }, error: null })
  render(<SessionProvider><Probe /></SessionProvider>)
  const button = await screen.findByRole('button', { name: 'G' })
  single.mockResolvedValueOnce({ data: null, error: new Error('net') })
  await userEvent.click(button)
  await waitFor(() => expect(single).toHaveBeenCalledTimes(2))
  expect(screen.getByRole('button', { name: 'G' })).toBeInTheDocument()
})
