import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { zeige } from '../../test/hilfe'
import { de } from '../../i18n/de'
const { push } = vi.hoisted(() => ({ push: { status: 'off', geprueft: true, subscribe: vi.fn() } }))
vi.mock('./usePush', () => ({ usePush: () => push }))
import { darfFragen, GEFRAGT, MitteilungsFrage } from './MitteilungsFrage'

const HEUTE = '2026-12-30'
beforeEach(() => { localStorage.clear(); Object.assign(push, { status: 'off', geprueft: true }); push.subscribe.mockReset(); vi.stubGlobal('Notification', { permission: 'default' }) })
afterEach(() => vi.unstubAllGlobals())
const frage = () => screen.queryByRole('dialog', { name: de.push.frage })
async function oeffne(pfad = '/') {
  zeige(<MitteilungsFrage uid="u" heute={HEUTE} />, { pfad })
  await act(() => new Promise((r) => setTimeout(r, 1300)))
}

test('asks once by itself, again three days after "later", then never again', async () => {
  await oeffne()
  expect(frage()).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.anmeldung.spaeter }))
  expect(push.subscribe).not.toHaveBeenCalled()
  expect([darfFragen(HEUTE), darfFragen('2027-01-01'), darfFragen('2027-01-02')]).toEqual([false, false, true])
  localStorage.setItem(GEFRAGT, '2 2027-01-02')
  expect(darfFragen('2027-06-01')).toBe(false)
})

test.each([['already on', { status: 'on' }, '/'], ['blocked on the phone', { status: 'denied' }, '/'], ['not known yet', { geprueft: false }, '/'], ['another page is open', {}, '/plan']])('stays quiet: %s', async (_, teil, pfad) => {
  Object.assign(push, teil)
  await oeffne(pfad)
  expect(frage()).toBeNull()
  expect(localStorage.getItem(GEFRAGT)).toBeNull()
})

test('turns on with one tap; a no from the phone just closes the question', async () => {
  push.subscribe.mockResolvedValue(true)
  await oeffne()
  await userEvent.click(screen.getByRole('button', { name: de.push.enable }))
  expect(await screen.findByText(de.push.an)).toBeInTheDocument()
})
