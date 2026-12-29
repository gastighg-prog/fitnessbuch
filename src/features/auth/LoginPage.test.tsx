import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { zeige } from '../../test/hilfe'
import { erklaerung } from '../../i18n/datenschutz'
import { de } from '../../i18n/de'

const { signInWithPassword, signUp, signInWithOAuth, verifyOtp, resend, updateUser } = vi.hoisted(() => ({ signInWithPassword: vi.fn(), signUp: vi.fn(), signInWithOAuth: vi.fn(), verifyOtp: vi.fn(), resend: vi.fn(), updateUser: vi.fn() }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signInWithPassword, signUp, signInWithOAuth, verifyOtp, resend, updateUser } } }))

const { apple } = vi.hoisted(() => ({ apple: { an: true } }))
vi.mock('../../lib/anbieter', () => ({ useAppleAn: () => apple.an }))
import { SITZUNG } from '../../lib/sitzung'
import { LEER, ladeAntworten, merkeAntworten, merkeCode, wartetAufCode } from './antworten'
import { LoginPage } from './LoginPage'

beforeEach(() => { for (const f of [signInWithPassword, signUp, signInWithOAuth, verifyOtp, resend, updateUser]) f.mockReset(); localStorage.clear() })

const renderPage = (state?: object) => zeige(<LoginPage />, { pfad: state ? { pathname: '/login', state } : '/login', profil: null, sitzung: { user: null } })
const FERTIG = { ...LEER, name: 'Mia', ziel: 'muskeln' as const, mode: 'studio' as const, fav: ['Bankdrücken'], days: [0, 2], alt: true }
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
/** alle Fragen beantworten, bis zum Konto */
async function zumKonto() {
  merkeAntworten({ ...FERTIG, alt: false })
  renderPage()
  await userEvent.click(knopf(de.anmeldung.los)); await weiter()
  fireEvent.change(schritt().getByLabelText(de.anmeldung.tag), { target: { value: '14' } })
  fireEvent.change(schritt().getByLabelText(de.anmeldung.monatWort), { target: { value: '03' } })
  fireEvent.change(schritt().getByLabelText(de.anmeldung.jahrWort), { target: { value: '2008' } })
  await weiter(); await weiter(); await userEvent.click(knopf(de.anmeldung.keinSport)); await weiter(); await weiter(); await userEvent.click(knopf(de.anmeldung.ohneExtras)); await weiter()
}

test('too young: no way forward', async () => {
  renderPage()
  await userEvent.click(knopf(de.anmeldung.los))
  await userEvent.type(schritt().getByLabelText(de.profile.dein), 'Mia')
  await weiter()
  for (const [n, v] of [[de.anmeldung.tag, '01'], [de.anmeldung.monatWort, '01'], [de.anmeldung.jahrWort, '2020']]) fireEvent.change(schritt().getByLabelText(n), { target: { value: v } })
  expect(screen.getByText(de.anmeldung.zuJung)).toBeInTheDocument()
  await userEvent.click(knopf(de.anmeldung.fehlt.jung))
  expect(schritt().getByLabelText(de.anmeldung.tag)).toBeInTheDocument()
  expect(ladeAntworten().alt).toBe(false)
})

test('13 to 15: asks for the parents, but may go on', async () => {
  renderPage()
  await userEvent.click(knopf(de.anmeldung.los))
  await userEvent.type(schritt().getByLabelText(de.profile.dein), 'Mia')
  await weiter()
  const jahr = (alter: number) => fireEvent.change(schritt().getByLabelText(de.anmeldung.jahrWort), { target: { value: String(new Date().getFullYear() - alter) } })
  for (const n of [de.anmeldung.tag, de.anmeldung.monatWort]) fireEvent.change(schritt().getByLabelText(n), { target: { value: '01' } })
  jahr(16)
  expect(screen.queryByText(de.anmeldung.eltern)).toBeNull()
  jahr(15)
  expect(screen.getByText(de.anmeldung.eltern)).toBeInTheDocument()
  expect(knopf(de.common.next)).toHaveAttribute('aria-disabled', 'false')
})

test('privacy policy opens before signing up and closes again', async () => {
  await zumKonto()
  await userEvent.click(knopf(de.settings.erklaerung))
  const blatt = screen.getByRole('dialog', { name: erklaerung.titel })
  for (const x of erklaerung.teile) expect(within(blatt).getByRole('heading', { name: x.titel })).toBeInTheDocument()
  await userEvent.click(within(blatt).getAllByRole('button', { name: de.book.close }).at(-1)!)
  expect(knopf(de.login.withEmail)).toBeInTheDocument()
})

test('answers survive a reload, the birth date is not kept', async () => {
  await zumKonto()
  expect(ladeAntworten()).toMatchObject({ name: 'Mia', mode: 'studio', days: [0, 2], alt: true })
  expect(JSON.stringify({ ...localStorage })).not.toContain('2008')
})

test('event: too long a race is locked by age, a sport is asked, a past day does not count', async () => {
  renderPage()
  await userEvent.click(knopf(de.anmeldung.los))
  await userEvent.type(schritt().getByLabelText(de.profile.dein), 'Mia'); await weiter()
  for (const [n, v] of [[de.anmeldung.tag, '14'], [de.anmeldung.monatWort, '03'], [de.anmeldung.jahrWort, String(new Date().getFullYear() - 15)]]) fireEvent.change(schritt().getByLabelText(n), { target: { value: v } })
  await weiter()
  await userEvent.click(schritt().getByRole('button', { name: /^Ein Event/ })); await weiter()
  expect(schritt().getByRole('button', { name: /^Marathon/ })).toBeDisabled()
  expect(schritt().getByRole('button', { name: '10 km' })).toBeEnabled()
  await userEvent.click(schritt().getByRole('button', { name: de.ziel.events.sport })); await weiter()
  await userEvent.click(schritt().getByRole('button', { name: 'Handball' })); await weiter()
  fireEvent.change(schritt().getByLabelText(de.ziel.datum), { target: { value: '2020-01-01' } })
  await userEvent.click(knopf(de.ziel.fehlt.wann))
  expect(schritt().getByLabelText(de.ziel.datum)).toBeInTheDocument()
  fireEvent.change(schritt().getByLabelText(de.ziel.datum), { target: { value: `${new Date().getFullYear() + 1}-12-01` } }); await weiter()
  await userEvent.click(knopf(de.anmeldung.keinSport))
  // bei einem Turnier fragt niemand nach der Ausdauer
  expect(schritt().getByRole('button', { name: /^Fitnessstudio/ })).toBeInTheDocument()
  expect(ladeAntworten()).toMatchObject({ ziel: 'event', event: 'sport', sportart: 'Handball' })
})

test('own sport: needs its days, takes them out of the choice, is enough on its own', async () => {
  merkeAntworten({ ...FERTIG, alt: false })
  renderPage()
  await userEvent.click(knopf(de.anmeldung.los)); await weiter()
  for (const [n, v] of [[de.anmeldung.tag, '14'], [de.anmeldung.monatWort, '03'], [de.anmeldung.jahrWort, '2008']]) fireEvent.change(schritt().getByLabelText(n), { target: { value: v } })
  await weiter(); await weiter()
  await userEvent.click(schritt().getByRole('button', { name: 'Tennis' }))
  await userEvent.click(knopf(de.anmeldung.fehlt.fest))
  expect(schritt().getByText(de.anmeldung.festTage('Tennis'))).toBeInTheDocument()
  for (const d of ['Montag', 'Donnerstag']) await userEvent.click(schritt().getByRole('button', { name: d }))
  await userEvent.click(schritt().getByRole('button', { name: '60 Min.' }))
  // zweiter Sport: der Tag vom Tennis ist vergeben
  await userEvent.click(schritt().getByRole('button', { name: 'Boxen' }))
  expect(schritt().getByRole('button', { name: 'Montag' })).toBeDisabled()
  await userEvent.click(schritt().getByRole('button', { name: 'Boxen' }))
  await weiter()
  expect(ladeAntworten()).toMatchObject({ fest: [{ name: 'Tennis', d: 0, min: 60 }, { name: 'Tennis', d: 3, min: 60 }], days: [2] })
  await weiter(); await weiter(); await userEvent.click(knopf(de.anmeldung.ohneExtras))
  expect(schritt().getByRole('button', { name: 'Montag: Tennis' })).toBeDisabled()
  expect(schritt().getByText(/^Tennis: Mo, Do\. 1 Training dazu\.$/)).toBeInTheDocument()
  await userEvent.click(schritt().getByRole('button', { name: 'Mittwoch' }))
  await weiter()
  expect(schritt().getByRole('button', { name: de.login.withEmail })).toBeInTheDocument()
})

test('new account needs 8 characters', async () => {
  signUp.mockResolvedValue({ error: null, data: { session: {} } })
  await zumKonto(); await mitMail('neu@test.de', 'kurz')
  await userEvent.click(knopf(de.passwort.nochZeichen(4)))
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
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.fehler.user_already_exists)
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
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.fehler.invalid_credentials)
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

test('questions already answered: continues at the account, going back works without the birth date', async () => {
  merkeAntworten(FERTIG)
  renderPage()
  expect(schritt().getByRole('button', { name: de.login.withEmail })).toBeInTheDocument()
  for (let i = 0; i < 7; i++) await userEvent.click(knopf(de.common.back))
  await weiter()
  expect(schritt().getByRole('button', { name: /^Muskeln aufbauen/ })).toBeInTheDocument()
})

test('cancelled at Google: says so and stays at the sign-in choice', async () => {
  renderPage({ from: '/', abbruch: true })
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.abgebrochen)
  expect(schritt().getByRole('button', { name: de.login.continueWith('Google') })).toBeInTheDocument()
})

test('no network and weak password are explained in German', async () => {
  signUp.mockResolvedValueOnce({ error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch' }, data: {} }).mockResolvedValueOnce({ error: { code: 'weak_password', message: 'Password is known' }, data: {} })
  merkeAntworten(FERTIG); renderPage(); await mitMail('g@test.de', 'langgenug')
  await userEvent.click(knopf(de.login.register))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.common.offline)
  await userEvent.click(knopf(de.login.register))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.fehler.weak_password)
})

test('mail server refuses: says so instead of blaming the network', async () => {
  signUp.mockResolvedValueOnce({ error: { name: 'AuthRetryableFetchError', status: 500, message: 'Error sending confirmation email' }, data: {} }).mockResolvedValueOnce({ error: { name: 'AuthRetryableFetchError', status: 503, message: 'HTTP 503' }, data: {} })
  merkeAntworten(FERTIG); renderPage(); await mitMail('g@test.de', 'langgenug')
  await userEvent.click(knopf(de.login.register))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.mailFehlt)
  await userEvent.click(knopf(de.login.register))
  expect(await screen.findByRole('alert')).toHaveTextContent('HTTP 503')
})

test('email already taken: going back and using another one registers again', async () => {
  signUp.mockResolvedValueOnce({ error: { code: 'user_already_exists', message: 'x' }, data: {} }).mockResolvedValueOnce({ error: null, data: { session: {} } })
  merkeAntworten(FERTIG); renderPage(); await mitMail('g@test.de', 'langgenug')
  await userEvent.click(knopf(de.login.register))
  expect(knopf(de.login.signIn)).toBeInTheDocument()
  await userEvent.click(knopf(de.common.back)); await weiter()
  await userEvent.click(knopf(de.login.register))
  expect(signUp).toHaveBeenCalledTimes(2)
})

const UNBESTAETIGT = { error: null, data: { session: null, user: { identities: [{}] } } }, codeFeld = () => schritt().getByLabelText(de.anmeldung.code)

test('new account by email: asks for the code, a wrong one can be corrected, the last typed password counts', async () => {
  signUp.mockResolvedValue(UNBESTAETIGT)
  verifyOtp.mockResolvedValueOnce({ error: { code: 'otp_expired', message: 'Token has expired or is invalid' } }).mockResolvedValueOnce({ error: null })
  updateUser.mockResolvedValue({ error: { code: 'same_password' } })
  merkeAntworten(FERTIG); renderPage(); await mitMail('neu@test.de', 'langgenug')
  await userEvent.click(knopf(de.login.register))
  expect(schritt().getByText('neu@test.de')).toBeInTheDocument()
  await userEvent.click(knopf(de.anmeldung.fehlt.code))
  expect(verifyOtp).not.toHaveBeenCalled()
  await userEvent.type(codeFeld(), '11111')
  expect(verifyOtp).not.toHaveBeenCalled()
  await userEvent.type(codeFeld(), '1')
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.fehler.otp_expired)
  expect(updateUser).not.toHaveBeenCalled()
  // die nächste Ziffer fängt von vorn an, danach fügt jemand den ganzen Code ein
  await userEvent.type(codeFeld(), '9')
  expect(codeFeld()).toHaveValue('9')
  expect(screen.queryByRole('alert')).toBeNull()
  await userEvent.click(codeFeld()); await userEvent.paste('123 456')
  expect(verifyOtp).toHaveBeenCalledTimes(2)
  expect(verifyOtp).toHaveBeenLastCalledWith({ type: 'email', email: 'neu@test.de', token: '123456' })
  expect(updateUser).toHaveBeenCalledWith({ password: 'langgenug' })
  expect(wartetAufCode()).toBeNull()
})

test('app closed while looking for the mail: the code step is back, a new code only after a minute', async () => {
  merkeCode('neu@test.de')
  resend.mockResolvedValue({ error: null })
  const { unmount } = renderPage()
  expect(schritt().getByText('neu@test.de')).toBeInTheDocument()
  expect(schritt().getByRole('button', { name: /^Neuer Code in \d+ s$/ })).toBeDisabled()
  unmount()
  localStorage.setItem('proof.code', JSON.stringify({ mail: 'neu@test.de', am: Date.now() - 61_000 }))
  renderPage()
  await userEvent.click(schritt().getByRole('button', { name: de.anmeldung.codeNochmal }))
  expect(resend).toHaveBeenCalledWith({ type: 'signup', email: 'neu@test.de' })
  expect(schritt().getByRole('button', { name: /^Neuer Code in/ })).toBeDisabled()
  // falsche Adresse eingetippt: zurück zur E-Mail
  await userEvent.click(knopf(de.common.back))
  expect(schritt().getByLabelText(de.login.email)).toHaveValue('neu@test.de')
})

test('code older than an hour is forgotten', () => {
  localStorage.setItem('proof.code', JSON.stringify({ mail: 'neu@test.de', am: Date.now() - 3_700_000 }))
  renderPage()
  expect(knopf(de.anmeldung.los)).toBeInTheDocument()
})

test('with codes on, a known email still switches to signing in', async () => {
  signUp.mockResolvedValue({ error: null, data: { session: null, user: { identities: [] } } })
  merkeAntworten(FERTIG); renderPage(); await mitMail('g@test.de', 'langgenug')
  await userEvent.click(knopf(de.login.register))
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.fehler.user_already_exists)
  expect(knopf(de.login.signIn)).toBeInTheDocument()
})

test('signing in without having confirmed sends a new code', async () => {
  signInWithPassword.mockResolvedValue({ error: { code: 'email_not_confirmed', message: 'Email not confirmed' } })
  resend.mockResolvedValue({ error: { code: 'over_email_send_rate_limit', message: 'wait' } })
  await zurAnmeldung(); await mitMail('neu@test.de', 'langgenug')
  await userEvent.click(knopf(de.login.signIn))
  expect(resend).toHaveBeenCalledWith({ type: 'signup', email: 'neu@test.de' })
  expect(codeFeld()).toBeInTheDocument()
  expect(await screen.findByRole('alert')).toHaveTextContent(de.login.fehler.over_email_send_rate_limit)
})

test('iPhone browser: first shows how to install, keeps the invite', async () => {
  const ua = vi.spyOn(window.navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) Safari/604.1')
  renderPage({ from: '/einladung/abc' })
  expect(schritt().getByText(de.holen.wahl)).toBeInTheDocument()
  const user = userEvent.setup()
  await user.click(knopf(de.holen.kopieren))
  expect(await navigator.clipboard.readText()).toBe(window.location.origin + '/einladung/abc')
  expect(knopf(de.holen.kopiert)).toBeInTheDocument()
  await user.click(knopf(de.anmeldung.spaeter))
  expect(knopf(de.anmeldung.los)).toBeInTheDocument()
  ua.mockRestore()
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
  // Fenster zu, aber niemand angemeldet: das sagt die App; mit Anmeldung bleibt sie still
  fireEvent.focus(window)
  expect(await screen.findByRole('alert', {}, { timeout: 3000 })).toHaveTextContent(de.login.abgebrochen)
  await userEvent.click(screen.getByRole('button', { name: /Weiter mit Google$/ }))
  localStorage.setItem(SITZUNG, JSON.stringify({ refresh_token: 'r', user: { id: 'u' } }))
  fireEvent.focus(window)
  await new Promise((r) => setTimeout(r, 1700))
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  Object.defineProperty(window.navigator, 'standalone', { value: undefined, configurable: true })
  open.mockRestore()
})
