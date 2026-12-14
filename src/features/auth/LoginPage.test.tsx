import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { de } from '../../i18n/de'

const { signInWithOtp, verifyOtp } = vi.hoisted(() => ({
  signInWithOtp: vi.fn().mockResolvedValue({ error: null }),
  verifyOtp: vi.fn(),
}))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signInWithOtp, verifyOtp } } }))

import { LoginPage } from './LoginPage'

beforeEach(() => { signInWithOtp.mockClear(); verifyOtp.mockReset() })

test('sends a code to the email and verifies 6 digits', async () => {
  verifyOtp.mockResolvedValue({ error: null })
  render(<MemoryRouter><LoginPage /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText(de.login.email), 'gabriel@test.de')
  await userEvent.click(screen.getByRole('button', { name: de.login.sendCode }))
  expect(signInWithOtp).toHaveBeenCalledWith({ email: 'gabriel@test.de', options: { shouldCreateUser: true } })

  const code = await screen.findByLabelText(de.login.code)
  await userEvent.type(code, '12ab3456789')
  expect(code).toHaveValue('123456')
  await userEvent.click(screen.getByRole('button', { name: de.login.verify }))
  expect(verifyOtp).toHaveBeenCalledWith({ email: 'gabriel@test.de', token: '123456', type: 'email' })
})

test('shows error on wrong code', async () => {
  verifyOtp.mockResolvedValue({ error: { message: 'Token has expired or is invalid' } })
  render(<MemoryRouter><LoginPage /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText(de.login.email), 'g@test.de')
  await userEvent.click(screen.getByRole('button', { name: de.login.sendCode }))
  await userEvent.type(await screen.findByLabelText(de.login.code), '000000')
  await userEvent.click(screen.getByRole('button', { name: de.login.verify }))
  expect(await screen.findByText(de.login.wrongCode)).toBeInTheDocument()
})

test('verify button disabled until 6 digits', async () => {
  render(<MemoryRouter><LoginPage /></MemoryRouter>)
  await userEvent.type(screen.getByLabelText(de.login.email), 'g@test.de')
  await userEvent.click(screen.getByRole('button', { name: de.login.sendCode }))
  await userEvent.type(await screen.findByLabelText(de.login.code), '123')
  expect(screen.getByRole('button', { name: de.login.verify })).toBeDisabled()
})
