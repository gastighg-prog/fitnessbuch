import { render, screen } from '@testing-library/react'
import type { User } from '@supabase/supabase-js'
import { SessionContext } from './useSession'
import { de } from '../../i18n/de'
import { AuthDonePage } from './AuthDonePage'

const wrap = (user: User | null, loading = false) => render(
  <SessionContext.Provider value={{ user, profile: null, loading, refreshProfile: async () => {} }}>
    <AuthDonePage />
  </SessionContext.Provider>,
)

test('after a successful provider sign-in it says so and closes the window', () => {
  const close = vi.spyOn(window, 'close').mockImplementation(() => {})
  wrap({ id: 'u1' } as User)
  expect(screen.getByText(de.login.doneTitle)).toBeInTheDocument()
  expect(close).toHaveBeenCalled()
  close.mockRestore()
})

test('without a session it explains that sign-in failed', () => {
  wrap(null)
  expect(screen.getByText(de.login.doneFailed)).toBeInTheDocument()
})
