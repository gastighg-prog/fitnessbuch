import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SessionContext } from '../auth/useSession'
import { de } from '../../i18n/de'

const { signOut } = vi.hoisted(() => ({ signOut: vi.fn().mockResolvedValue({ error: null }) }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signOut } } }))
vi.mock('../push/PushSettings', () => ({ PushSettings: () => null }))

import { BottomNav } from '../../ui/BottomNav'
import { AccountPage } from './AccountPage'

const profile = (is_admin: boolean) => ({ id: 'u', display_name: 'G', avatar_path: null, is_admin })

function renderAccount(is_admin: boolean, client = new QueryClient()) {
  render(
    <QueryClientProvider client={client}>
      <SessionContext.Provider value={{ user: { id: 'u' } as never, profile: profile(is_admin), loading: false, refreshProfile: async () => {} }}>
        <MemoryRouter><AccountPage /></MemoryRouter>
      </SessionContext.Provider>
    </QueryClientProvider>,
  )
}

test('nav shows five icon links with labels', () => {
  render(<MemoryRouter><BottomNav /></MemoryRouter>)
  for (const name of [de.nav.home, de.nav.plan, de.nav.post, de.nav.groups, de.nav.account]) {
    expect(screen.getByRole('link', { name })).toBeInTheDocument()
  }
  expect(screen.getAllByRole('link').some((a) => a.getAttribute('href') === '/admin')).toBe(false)
})

test('account shows admin link only for admins', () => {
  renderAccount(true)
  expect(screen.getByRole('link', { name: de.account.admin })).toHaveAttribute('href', '/admin')
})

test('account hides admin link for others', () => {
  renderAccount(false)
  expect(screen.queryByRole('link', { name: de.account.admin })).not.toBeInTheDocument()
})

test('sign out calls supabase', async () => {
  renderAccount(false)
  await userEvent.click(screen.getByRole('button', { name: de.account.signOut }))
  expect(signOut).toHaveBeenCalled()
})

test('sign out removes the previous account data from this device', async () => {
  const client = new QueryClient()
  client.setQueryData(['groups'], [{ id: 'g' }])
  localStorage.setItem('fitnessbuch.cache', '{"old":true}')
  renderAccount(false, client)
  await userEvent.click(screen.getByRole('button', { name: de.account.signOut }))
  expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
  expect(client.getQueryData(['groups'])).toBeUndefined()
  expect(localStorage.getItem('fitnessbuch.cache')).toBeNull()
})
