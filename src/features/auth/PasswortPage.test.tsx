import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { zeige } from '../../test/hilfe'
import { SITZUNG } from '../../lib/sitzung'
import { de } from '../../i18n/de'

const { verifyOtp, updateUser } = vi.hoisted(() => ({ verifyOtp: vi.fn(), updateUser: vi.fn() }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { verifyOtp, updateUser } } }))
import { PasswortPage } from './PasswortPage'

beforeEach(() => { verifyOtp.mockReset(); updateUser.mockReset(); localStorage.clear() })
const speichern = () => userEvent.click(screen.getByRole('button', { name: de.common.save }))
const oeffne = async (pfad = '/passwort#geheim') => { zeige(<PasswortPage />, { pfad }); if (pfad.includes('#')) await userEvent.type(screen.getByLabelText(de.login.passwordHint), 'neuesPasswort') }

test('the link is only used up by the button, a failed save continues where it stopped', async () => {
  verifyOtp.mockResolvedValue({ data: { user: { id: 'u', email: 'mia@test.de' } }, error: null })
  updateUser.mockResolvedValueOnce({ error: { name: 'AuthRetryableFetchError' } }).mockResolvedValueOnce({ error: null })
  await oeffne()
  expect(verifyOtp).not.toHaveBeenCalled()
  await speichern()
  expect(await screen.findByRole('alert')).toHaveTextContent(de.common.offline)
  await speichern()
  expect(await screen.findByRole('status')).toHaveTextContent('mia@test.de')
  expect(verifyOtp).toHaveBeenCalledOnce()
  expect(verifyOtp).toHaveBeenCalledWith({ type: 'recovery', token_hash: 'geheim' })
  expect(updateUser).toHaveBeenLastCalledWith({ password: 'neuesPasswort' })
})

test('used or missing link asks for a new one', async () => {
  verifyOtp.mockResolvedValue({ data: { user: null }, error: { code: 'otp_expired' } })
  await oeffne(); await speichern()
  expect(await screen.findByRole('alert')).toHaveTextContent(de.passwort.abgelaufen)
  expect(updateUser).not.toHaveBeenCalled()
})

test('without a key there is nothing to fill in', async () => {
  await oeffne('/passwort')
  expect(screen.getByRole('alert')).toHaveTextContent(de.passwort.abgelaufen)
  expect(screen.getByLabelText(de.login.passwordHint)).toBeDisabled()
})

test('data of someone else on this device is cleared', async () => {
  localStorage.setItem(SITZUNG, JSON.stringify({ refresh_token: 'r', user: { id: 'andere' } }))
  localStorage.setItem('fitnessbuch.cache', 'x')
  verifyOtp.mockResolvedValue({ data: { user: { id: 'u', email: 'mia@test.de' } }, error: null })
  updateUser.mockResolvedValue({ error: null })
  await oeffne(); await speichern()
  await screen.findByRole('status')
  expect(localStorage.getItem('fitnessbuch.cache')).toBeNull()
})
