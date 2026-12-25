import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SessionContext } from '../auth/useSession'
import { de } from '../../i18n/de'

const { signOut } = vi.hoisted(() => ({ signOut: vi.fn().mockResolvedValue({ error: null }) }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signOut } } }))
vi.mock('../push/PushSettings', () => ({ PushSettings: () => null }))
const { saveName, saveAvatar, activity } = vi.hoisted(() => ({ saveName: vi.fn(), saveAvatar: vi.fn(), activity: vi.fn() }))
vi.mock('../../lib/queries/profile', () => ({ saveName, saveAvatar }))
vi.mock('../../lib/queries/posts', () => ({ useActivity: activity }))
vi.mock('../../lib/queries/plan', () => ({ usePlansOf: () => ({ data: [] }) }))
vi.mock('../../lib/queries/book', () => ({ usePhotoUrl: (path: string | null) => ({ data: path ? `https://foto/${path}` : undefined }) }))
vi.mock('../../lib/today', () => ({ today: () => '2026-12-16' }))

import { BottomNav } from '../../ui/BottomNav'
import { AccountPage } from './AccountPage'

const profile = (is_admin: boolean) => ({ id: 'u', display_name: 'G', avatar_path: 'u/avatar/alt.jpg', is_admin })
const post = (n: number, takenOn: string) => ({ id: `p${n}`, userId: 'u', takenOn, planSessionId: null, forDate: null, createdAt: `${takenOn}T10:00:00Z`, backPath: `u/p${n}/back.jpg`, frontPath: null, caption: null })
const refreshProfile = vi.fn().mockResolvedValue(undefined)

beforeEach(() => {
  saveName.mockReset().mockResolvedValue(undefined)
  saveAvatar.mockReset().mockResolvedValue(undefined)
  refreshProfile.mockClear()
  activity.mockReturnValue({ data: { posts: [], jokers: [] } })
})

function renderAccount(is_admin: boolean, client = new QueryClient()) {
  render(
    <QueryClientProvider client={client}>
      <SessionContext.Provider value={{ user: { id: 'u' } as never, profile: profile(is_admin), loading: false, refreshProfile }}>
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

test('shows the own numbers', () => {
  activity.mockReturnValue({ data: { posts: [post(1, '2026-11-30'), post(2, '2026-12-14')], jokers: [] } })
  renderAccount(false)
  expect(screen.getByText(de.account.stats.total).parentElement).toHaveTextContent('2')
  expect(screen.getByText(de.account.stats.month).parentElement).toHaveTextContent('1')
  expect(screen.getByText(de.account.stats.streak).parentElement).toHaveTextContent('0')
})

test('gallery shows newest photos first and opens one large', async () => {
  activity.mockReturnValue({ data: { posts: [post(1, '2026-11-30'), post(2, '2026-12-14')], jokers: [] } })
  renderAccount(false)
  const photos = screen.getAllByRole('button', { name: /^Foto vom/ })
  expect(photos.map((b) => b.getAttribute('aria-label'))).toEqual([
    de.account.photoFrom('14.12.2026', de.book.extra), de.account.photoFrom('30.11.2026', de.book.extra),
  ])
  await userEvent.click(photos[0])
  expect(screen.getByRole('dialog')).toBeInTheDocument()
})

test('gallery loads more than twelve photos on demand', async () => {
  activity.mockReturnValue({ data: { posts: Array.from({ length: 13 }, (_, i) => post(i, '2026-12-01')), jokers: [] } })
  renderAccount(false)
  expect(screen.getAllByRole('button', { name: /^Foto vom/ })).toHaveLength(12)
  await userEvent.click(screen.getByRole('button', { name: de.account.morePhotos }))
  expect(screen.getAllByRole('button', { name: /^Foto vom/ })).toHaveLength(13)
  expect(screen.queryByRole('button', { name: de.account.morePhotos })).not.toBeInTheDocument()
})

test('gallery without photos says so', () => {
  renderAccount(false)
  expect(screen.getByText(de.account.noPhotos)).toBeInTheDocument()
})

test('name change is saved and the profile reloaded', async () => {
  const client = new QueryClient()
  client.setQueryData(['members', 'g'], [])
  renderAccount(false, client)
  await userEvent.click(screen.getByRole('button', { name: de.account.changeName }))
  const field = screen.getByLabelText(de.profile.name)
  await userEvent.clear(field)
  expect(screen.getByRole('button', { name: de.common.save })).toBeDisabled()
  await userEvent.type(field, 'Neu')
  await userEvent.click(screen.getByRole('button', { name: de.common.save }))
  expect(saveName).toHaveBeenCalledWith('u', 'Neu')
  expect(refreshProfile).toHaveBeenCalled()
  expect(client.getQueryState(['members', 'g'])?.isInvalidated).toBe(true)
  expect(screen.queryByLabelText(de.profile.name)).not.toBeInTheDocument()
})

test('failed name change shows an error and keeps the input', async () => {
  saveName.mockRejectedValue(new Error('net'))
  renderAccount(false)
  await userEvent.click(screen.getByRole('button', { name: de.account.changeName }))
  await userEvent.type(screen.getByLabelText(de.profile.name), 'X')
  await userEvent.click(screen.getByRole('button', { name: de.common.save }))
  expect(screen.getByRole('alert')).toHaveTextContent(de.common.error)
  expect(screen.getByLabelText(de.profile.name)).toHaveValue('GX')
})

test('choosing a picture replaces the old one', async () => {
  renderAccount(false)
  const file = new File(['x'], 'ich.png', { type: 'image/png' })
  await userEvent.upload(screen.getByLabelText(de.account.changePhoto), file)
  expect(saveAvatar).toHaveBeenCalledWith('u', file, 'u/avatar/alt.jpg')
  expect(refreshProfile).toHaveBeenCalled()
})
