import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SessionContext } from '../auth/useSession'
import { RequireAdmin } from './RequireAdmin'
import { SettingsPanel } from './SettingsPanel'
import { de } from '../../i18n/de'

const { update, eq } = vi.hoisted(() => {
  const eq = vi.fn().mockResolvedValue({ error: null })
  return { eq, update: vi.fn(() => ({ eq })) }
})
vi.mock('../../lib/supabase', () => ({ supabase: { from: () => ({ update }) } }))

const profile = (is_admin: boolean) => ({ id: 'u', display_name: 'G', avatar_path: null, is_admin })

test('non-admin is redirected to start', () => {
  render(
    <SessionContext.Provider value={{ user: { id: 'u' } as never, profile: profile(false), loading: false, refreshProfile: async () => {} }}>
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/" element={<p>start</p>} />
          <Route path="/admin" element={<RequireAdmin><p>admin</p></RequireAdmin>} />
        </Routes>
      </MemoryRouter>
    </SessionContext.Provider>,
  )
  expect(screen.getByText('start')).toBeInTheDocument()
})

test('toggle writes dual_photo_default', async () => {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <SettingsPanel settings={{ dualPhotoDefault: true, jokerLimitPerMonth: 2 }} />
    </QueryClientProvider>,
  )
  await userEvent.click(screen.getByLabelText(de.admin.dualPhoto))
  expect(update).toHaveBeenCalledWith({ value: false })
  expect(eq).toHaveBeenCalledWith('key', 'dual_photo_default')
})
