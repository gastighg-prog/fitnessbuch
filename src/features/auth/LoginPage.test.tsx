import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { de } from '../../i18n/de'

const { signInWithPassword, signUp, signInWithOAuth } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  signInWithOAuth: vi.fn(),
}))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signInWithPassword, signUp, signInWithOAuth } } }))

import { LoginPage } from './LoginPage'

beforeEach(() => { signInWithPassword.mockReset(); signUp.mockReset(); signInWithOAuth.mockReset() })

const renderPage = () => render(<MemoryRouter><LoginPage /></MemoryRouter>)
const openEmail = () => userEvent.click(screen.getByRole('button', { name: de.login.withEmail }))

test('start screen shows only the sign-in choices', async () => {
  renderPage()
  expect(screen.getByRole('button', { name: de.login.continueWith('Google') })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: de.login.continueWith('Apple') })).toBeInTheDocument()
  expect(screen.queryByLabelText(de.login.email)).not.toBeInTheDocument()
  await openEmail()
  expect(screen.getByLabelText(de.login.email)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.login.back }))
  expect(screen.queryByLabelText(de.login.email)).not.toBeInTheDocument()
})

test('signs in with email and password', async () => {
  signInWithPassword.mockResolvedValue({ error: null })
  renderPage()
  await openEmail()
  await userEvent.type(screen.getByLabelText(de.login.email), ' gabriel@test.de ')
  await userEvent.type(screen.getByLabelText(de.login.password), 'geheim123')
  await userEvent.click(screen.getByRole('button', { name: de.login.signIn }))
  expect(signInWithPassword).toHaveBeenCalledWith({ email: 'gabriel@test.de', password: 'geheim123' })
})

test('wrong password shows message', async () => {
  signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials', message: 'Invalid login credentials' } })
  renderPage()
  await openEmail()
  await userEvent.type(screen.getByLabelText(de.login.email), 'g@test.de')
  await userEvent.type(screen.getByLabelText(de.login.password), 'falsch123')
  await userEvent.click(screen.getByRole('button', { name: de.login.signIn }))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.wrongPassword)
})

test('register mode signs up and requires 8 characters', async () => {
  signUp.mockResolvedValue({ error: null, data: { session: {} } })
  renderPage()
  await openEmail()
  await userEvent.click(screen.getByRole('tab', { name: de.login.registerTab }))
  await userEvent.type(screen.getByLabelText(de.login.email), 'neu@test.de')
  await userEvent.type(screen.getByLabelText(de.login.password), 'kurz')
  expect(screen.getByRole('button', { name: de.login.register })).toBeDisabled()
  await userEvent.type(screen.getByLabelText(de.login.password), 'erweg')
  await userEvent.click(screen.getByRole('button', { name: de.login.register }))
  expect(signUp).toHaveBeenCalledWith({ email: 'neu@test.de', password: 'kurzerweg' })
})

test('existing email on register shows message', async () => {
  signUp.mockResolvedValue({ error: { code: 'user_already_exists', message: 'User already registered' }, data: {} })
  renderPage()
  await openEmail()
  await userEvent.click(screen.getByRole('tab', { name: de.login.registerTab }))
  await userEvent.type(screen.getByLabelText(de.login.email), 'g@test.de')
  await userEvent.type(screen.getByLabelText(de.login.password), 'langgenug')
  await userEvent.click(screen.getByRole('button', { name: de.login.register }))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.exists)
})

test.each([
  ['google', 'Google'],
  ['apple', 'Apple'],
] as const)('%s button starts the provider sign-in', async (provider, label) => {
  signInWithOAuth.mockResolvedValue({ error: null })
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: de.login.continueWith(label) }))
  expect(signInWithOAuth).toHaveBeenCalledWith({ provider, options: { redirectTo: window.location.origin + '/' } })
})

test('provider not set up shows a clear message', async () => {
  signInWithOAuth.mockResolvedValue({ error: { code: 'validation_failed', message: 'Unsupported provider: provider is not enabled' } })
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: de.login.continueWith('Google') }))
  expect(await screen.findByRole('alert')).toHaveTextContent('provider is not enabled')
})

test('unknown error shows the reason from the server', async () => {
  signUp.mockResolvedValue({ error: { code: 'unexpected_failure', message: 'Error sending confirmation email' }, data: {} })
  renderPage()
  await openEmail()
  await userEvent.click(screen.getByRole('tab', { name: de.login.registerTab }))
  await userEvent.type(screen.getByLabelText(de.login.email), 'g@test.de')
  await userEvent.type(screen.getByLabelText(de.login.password), 'langgenug')
  await userEvent.click(screen.getByRole('button', { name: de.login.register }))
  const alert = await screen.findByRole('alert')
  expect(alert).toHaveTextContent(de.common.error)
  expect(alert).toHaveTextContent('Error sending confirmation email')
})

test('eye button shows the password', async () => {
  renderPage()
  await openEmail()
  const input = screen.getByLabelText(de.login.password)
  expect(input).toHaveAttribute('type', 'password')
  await userEvent.click(screen.getByRole('button', { name: de.login.showPassword }))
  expect(input).toHaveAttribute('type', 'text')
})

test('in the home-screen app the provider sign-in opens in a window inside the app', async () => {
  const popup = { location: { href: '' } }
  const open = vi.spyOn(window, 'open').mockReturnValue(popup as unknown as Window)
  Object.defineProperty(window.navigator, 'standalone', { value: true, configurable: true })
  signInWithOAuth.mockResolvedValue({ data: { url: 'https://auth.example/authorize' }, error: null })
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: de.login.continueWith('Google') }))
  expect(open).toHaveBeenCalled()
  expect(signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: { redirectTo: window.location.origin + '/auth/fertig', skipBrowserRedirect: true },
  })
  expect(popup.location.href).toBe('https://auth.example/authorize')
  Object.defineProperty(window.navigator, 'standalone', { value: undefined, configurable: true })
  open.mockRestore()
})
