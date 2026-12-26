import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { zeige } from '../../test/hilfe'
import { de } from '../../i18n/de'

const { signInWithPassword, signUp, signInWithOAuth } = vi.hoisted(() => ({ signInWithPassword: vi.fn(), signUp: vi.fn(), signInWithOAuth: vi.fn() }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signInWithPassword, signUp, signInWithOAuth } } }))

const { apple } = vi.hoisted(() => ({ apple: { an: true } }))
vi.mock('../../lib/anbieter', () => ({ useAppleAn: () => apple.an }))
import { LEER, ladeAntworten, merkeAntworten } from './antworten'
import { LoginPage } from './LoginPage'

beforeEach(() => { for (const f of [signInWithPassword, signUp, signInWithOAuth]) f.mockReset(); localStorage.clear() })

const renderPage = () => zeige(<LoginPage />, { pfad: '/login', profil: null, sitzung: { user: null } })
const knopf = (name: string) => screen.getByRole('button', { name })
const weiter = () => userEvent.click(knopf(de.common.next))
/** Nur der sichtbare Schritt zählt; die anderen sind inert */
const schritt = () => within(document.querySelector<HTMLElement>('.schritt:not([inert])')!)

async function zurAnmeldung() {
  renderPage()
  await userEvent.click(knopf(de.login.signIn))
}
async function mitMail(email: string, passwort: string) {
  await userEvent.click(knopf(de.login.withEmail))
  await userEvent.type(schritt().getByLabelText(de.login.email), email)
  await weiter()
  await userEvent.type(document.querySelector<HTMLInputElement>('#aPass')!, passwort)
}
/** alle Fragen schon beantwortet, bis zum Konto durchtippen */
async function zumKonto() {
  merkeAntworten({ ...LEER, name: 'Mia', mode: 'studio', fav: ['Bankdrücken'], days: [0, 2], alt: true })
  renderPage()
  await userEvent.click(knopf(de.anmeldung.los)); await weiter()
  fireEvent.change(schritt().getByLabelText(de.anmeldung.tag), { target: { value: '14' } })
  fireEvent.change(schritt().getByLabelText(de.anmeldung.monatWort), { target: { value: '03' } })
  fireEvent.change(schritt().getByLabelText(de.anmeldung.jahrWort), { target: { value: '2008' } })
  await weiter(); await weiter(); await weiter(); await userEvent.click(knopf(de.anmeldung.ohneExtras)); await weiter()
}

test('too young: no way forward', async () => {
  renderPage()
  await userEvent.click(knopf(de.anmeldung.los))
  await userEvent.type(schritt().getByLabelText(de.profile.dein), 'Mia')
  await weiter()
  for (const [n, v] of [[de.anmeldung.tag, '01'], [de.anmeldung.monatWort, '01'], [de.anmeldung.jahrWort, '2020']]) fireEvent.change(schritt().getByLabelText(n), { target: { value: v } })
  expect(screen.getByText(de.anmeldung.zuJung)).toBeInTheDocument()
  await weiter()
  expect(schritt().getByLabelText(de.anmeldung.tag)).toBeInTheDocument()
  expect(ladeAntworten().alt).toBe(false)
})

test('answers survive a reload, the birth date is not kept', async () => {
  await zumKonto()
  expect(ladeAntworten()).toMatchObject({ name: 'Mia', mode: 'studio', days: [0, 2], alt: true })
  expect(JSON.stringify({ ...localStorage })).not.toContain('2008')
})

test('new account needs 8 characters', async () => {
  signUp.mockResolvedValue({ error: null, data: { session: {} } })
  await zumKonto(); await mitMail('neu@test.de', 'kurz')
  await userEvent.click(knopf(de.login.register))
  expect(signUp).not.toHaveBeenCalled()
  await userEvent.type(document.querySelector<HTMLInputElement>('#aPass')!, 'erweg')
  await userEvent.click(knopf(de.login.register))
  expect(signUp).toHaveBeenCalledWith({ email: 'neu@test.de', password: 'kurzerweg' })
})

test('existing email switches to signing in with the same password field', async () => {
  signUp.mockResolvedValue({ error: { code: 'user_already_exists', message: 'User already registered' }, data: {} })
  signInWithPassword.mockResolvedValue({ error: null })
  await zumKonto(); await mitMail('g@test.de', 'langgenug')
  await userEvent.click(knopf(de.login.register))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.exists)
  await userEvent.click(knopf(de.login.signIn))
  expect(signInWithPassword).toHaveBeenCalledWith({ email: 'g@test.de', password: 'langgenug' })
})

test('signs in with email and password', async () => {
  signInWithPassword.mockResolvedValue({ error: null })
  await zurAnmeldung(); await mitMail(' gabriel@test.de ', 'geheim1')
  await userEvent.click(knopf(de.login.signIn))
  expect(signInWithPassword).toHaveBeenCalledWith({ email: 'gabriel@test.de', password: 'geheim1' })
})

test('wrong password and unknown errors show a clear message', async () => {
  signInWithPassword.mockResolvedValueOnce({ error: { code: 'invalid_credentials', message: 'Invalid login credentials' } }).mockResolvedValueOnce({ error: { code: 'unexpected_failure', message: 'Database is asleep' } })
  await zurAnmeldung(); await mitMail('g@test.de', 'falsch123')
  await userEvent.click(knopf(de.login.signIn))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.wrongPassword)
  await userEvent.click(knopf(de.login.signIn))
  expect(await screen.findByRole('alert')).toHaveTextContent('Database is asleep')
})

test.each([['google', 'Google'], ['apple', 'Apple']] as const)('%s button starts the provider sign-in', async (provider, label) => {
  signInWithOAuth.mockResolvedValue({ error: null })
  await zurAnmeldung()
  await userEvent.click(knopf(de.login.continueWith(label)))
  expect(signInWithOAuth).toHaveBeenCalledWith({ provider, options: { redirectTo: window.location.origin + '/' } })
})

test('Apple is only offered when it is switched on', async () => {
  apple.an = false
  await zurAnmeldung()
  expect(screen.queryByRole('button', { name: de.login.continueWith('Apple') })).not.toBeInTheDocument()
  expect(knopf(de.login.continueWith('Google'))).toBeInTheDocument()
  apple.an = true
})

test('provider not set up shows a clear message', async () => {
  signInWithOAuth.mockResolvedValue({ error: { code: 'validation_failed', message: 'Unsupported provider: provider is not enabled' } })
  await zurAnmeldung()
  await userEvent.click(knopf(de.login.continueWith('Google')))
  expect(await screen.findByRole('alert')).toHaveTextContent('provider is not enabled')
})

test('eye button shows the password', async () => {
  await zurAnmeldung(); await mitMail('g@test.de', 'x')
  const feld = document.querySelector('#aPass')
  expect(feld).toHaveAttribute('type', 'password')
  await userEvent.click(knopf(de.login.showPassword))
  expect(feld).toHaveAttribute('type', 'text')
})

test('in the home-screen app the provider sign-in opens in a window inside the app', async () => {
  const popup = { location: { href: '' } }
  const open = vi.spyOn(window, 'open').mockReturnValue(popup as unknown as Window)
  Object.defineProperty(window.navigator, 'standalone', { value: true, configurable: true })
  signInWithOAuth.mockResolvedValue({ data: { url: 'https://auth.example/authorize' }, error: null })
  await zurAnmeldung()
  await userEvent.click(knopf(de.login.continueWith('Google')))
  expect(open).toHaveBeenCalled()
  expect(signInWithOAuth).toHaveBeenCalledWith({ provider: 'google', options: { redirectTo: window.location.origin + '/auth/fertig', skipBrowserRedirect: true } })
  expect(popup.location.href).toBe('https://auth.example/authorize')
  Object.defineProperty(window.navigator, 'standalone', { value: undefined, configurable: true })
  open.mockRestore()
})
