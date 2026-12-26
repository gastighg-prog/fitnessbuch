import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useLocation } from 'react-router-dom'
import { zeige } from '../../test/hilfe'
import { RequireAuth } from './RequireAuth'
import type { Profile, SessionState } from './useSession'
import { de } from '../../i18n/de'

vi.mock('../../lib/supabase', () => ({ supabase: {} }))

function LoginProbe() {
  return <p>login from {(useLocation().state as { from?: string } | null)?.from}</p>
}
const renderAt = (pfad: string, sitzung: Partial<SessionState>, profil: Partial<Profile> | null = {}) =>
  zeige(<Routes><Route path="/login" element={<LoginProbe />} /><Route path="*" element={<RequireAuth><p>secret</p></RequireAuth>} /></Routes>, { pfad, sitzung, profil })

test('redirects to login and remembers target', () => {
  renderAt('/einladung/abc', { user: null }, null)
  expect(screen.getByText('login from /einladung/abc')).toBeInTheDocument()
})

test('asks for name when profile has none, prefilled from Google or Apple', () => {
  renderAt('/', { user: { id: 'u', user_metadata: { full_name: 'Gabriel P' } } as never }, { display_name: null })
  expect(screen.getByLabelText(de.profile.dein)).toHaveValue('Gabriel')
})

test('profile not loaded: offers a retry instead of treating the account as new', async () => {
  const refreshProfile = vi.fn()
  renderAt('/', { refreshProfile }, null)
  expect(screen.queryByLabelText(de.profile.dein)).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.common.retry }))
  expect(refreshProfile).toHaveBeenCalled()
})

test('renders children when logged in with name', () => {
  renderAt('/', {})
  expect(screen.getByText('secret')).toBeInTheDocument()
})
