import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { de } from '../../i18n/de'

const { signInWithPassword, signUp } = vi.hoisted(() => ({
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
}))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signInWithPassword, signUp } } }))

import { LoginPage } from './LoginPage'

beforeEach(() => { signInWithPassword.mockReset(); signUp.mockReset() })

const renderPage = () => render(<MemoryRouter><LoginPage /></MemoryRouter>)

test('signs in with email and password', async () => {
  signInWithPassword.mockResolvedValue({ error: null })
  renderPage()
  await userEvent.type(screen.getByLabelText(de.login.email), ' gabriel@test.de ')
  await userEvent.type(screen.getByLabelText(de.login.password), 'geheim123')
  await userEvent.click(screen.getByRole('button', { name: de.login.signIn }))
  expect(signInWithPassword).toHaveBeenCalledWith({ email: 'gabriel@test.de', password: 'geheim123' })
})

test('wrong password shows message', async () => {
  signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials', message: 'Invalid login credentials' } })
  renderPage()
  await userEvent.type(screen.getByLabelText(de.login.email), 'g@test.de')
  await userEvent.type(screen.getByLabelText(de.login.password), 'falsch123')
  await userEvent.click(screen.getByRole('button', { name: de.login.signIn }))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.wrongPassword)
})

test('register mode signs up and requires 8 characters', async () => {
  signUp.mockResolvedValue({ error: null, data: { session: {} } })
  renderPage()
  await userEvent.click(screen.getByRole('button', { name: de.login.toRegister }))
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
  await userEvent.click(screen.getByRole('button', { name: de.login.toRegister }))
  await userEvent.type(screen.getByLabelText(de.login.email), 'g@test.de')
  await userEvent.type(screen.getByLabelText(de.login.password), 'langgenug')
  await userEvent.click(screen.getByRole('button', { name: de.login.register }))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.exists)
})
