import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes, useLocation } from 'react-router-dom'
import { zeige } from '../../test/hilfe'
import { de } from '../../i18n/de'
import type { Post } from '../../../shared/domain/types.ts'

const { signOut, saveName, saveAvatar } = vi.hoisted(() => ({ signOut: vi.fn(), saveName: vi.fn(), saveAvatar: vi.fn() }))
vi.mock('../../lib/supabase', () => ({ supabase: { auth: { signOut } } }))
vi.mock('../../lib/queries/profile', () => ({ saveName, saveAvatar }))
vi.mock('../../lib/queries/book', async (echt) => ({ ...(await echt<object>()), usePhotoUrl: (path: string | null) => ({ data: path ? `https://foto/${path}` : undefined }) }))
vi.mock('../../lib/today', () => ({ today: () => '2026-12-16' }))

import { BottomNav } from '../../ui/BottomNav'
import { ToastEbene } from '../../ui/toast'
import { FotoEbene } from '../foto/FotoEbene'
import { Einstellungen, ProfilSeite } from '../settings/Einstellungen'
import { AccountPage } from './AccountPage'

const post = (id: string, takenOn: string): Post => ({ id, userId: 'u', takenOn, planSessionId: null, forDate: null, createdAt: `${takenOn}T10:00:00Z`, backPath: `u/${id}/back.jpg`, frontPath: null, caption: null })
const eigene = (posts: Post[]): [unknown[], unknown][] => [
  [['plans', ['u']], []], [['activity', ['u'], '2000-01-01', '2026-12-20'], { posts, jokers: [] }], [['vorlieben', 'u'], null], [['stempel'], []], [['allMembers'], []], [['templates'], []],
]
beforeEach(() => {
  for (const f of [signOut, saveName, saveAvatar]) f.mockReset().mockResolvedValue({ error: null })
  Element.prototype.scrollTo ??= () => {}
})

test('nav shows five links, the active one is marked', () => {
  zeige(<BottomNav bereich="plan" club={null} kurz={{}} onNochmal={() => {}} />)
  for (const name of [de.nav.home, de.nav.plan, de.nav.post, de.nav.groups, de.nav.account]) expect(screen.getByRole('link', { name })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: de.nav.plan })).toHaveAttribute('aria-current', 'page')
})

test('this month is the newest issue, older months are one tap away', async () => {
  zeige(<AccountPage />, { daten: eigene([post('a', '2026-11-30'), post('b', '2026-12-14'), post('c', '2026-12-15')]) })
  expect(screen.getByText(de.account.abgeliefert(2))).toBeInTheDocument()
  expect(screen.getByText(new RegExp(de.account.insgesamt(3)))).toBeInTheDocument()
  expect(screen.getAllByRole('button', { name: /^Foto vom/ })).toHaveLength(2)
  await userEvent.click(screen.getByRole('button', { name: de.account.ausgabeVom('November 2026') }))
  expect(screen.getByRole('button', { name: de.account.photoFrom('30. November', de.book.extra) })).toBeInTheDocument()
})

test('a photo opens large and closes again', async () => {
  zeige(<><AccountPage /><FotoEbene /></>, { daten: eigene([post('b', '2026-12-14')]) })
  await userEvent.click(screen.getByRole('button', { name: /^Foto vom/ }))
  expect(await screen.findByRole('dialog', { name: de.foto.titel })).toBeInTheDocument()
  // auf eigene Fotos stempelt man nicht
  expect(screen.queryByRole('group', { name: de.stempel.wahl })).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.foto.schliessen }))
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
})

test('without photos the first cover is waiting', () => {
  zeige(<AccountPage />, { daten: eigene([]) })
  expect(screen.getByText(de.account.erstesCover)).toBeInTheDocument()
})

const Ort = () => <output data-testid="ort">{useLocation().pathname}</output>
const einstellungen = (is_admin: boolean) => zeige(<><Routes><Route path="/account/einstellungen" element={<Einstellungen />} /><Route path="*" element={null} /></Routes><Ort /></>, { pfad: '/account/einstellungen', profil: { is_admin }, daten: eigene([]) })

test('admin area only for admins', () => {
  einstellungen(false)
  expect(screen.queryByRole('button', { name: de.account.admin })).not.toBeInTheDocument()
})

test('admin gets there from the settings', async () => {
  einstellungen(true)
  await userEvent.click(screen.getByRole('button', { name: de.account.admin }))
  expect(screen.getByTestId('ort')).toHaveTextContent('/admin')
})

test('sign out removes the account data from this device but keeps the look', async () => {
  localStorage.setItem('fitnessbuch.cache', '{"old":true}'); localStorage.setItem('proof.profil', '{}'); localStorage.setItem('proof.licht', 'hell')
  const { client } = einstellungen(false)
  await userEvent.click(screen.getByRole('button', { name: de.account.signOut }))
  expect(signOut).toHaveBeenCalledWith({ scope: 'local' })
  await waitFor(() => expect(screen.getByTestId('ort')).toHaveTextContent('/login'))
  expect(client.getQueryData(['stempel'])).toBeUndefined()
  expect([localStorage.getItem('fitnessbuch.cache'), localStorage.getItem('proof.profil'), localStorage.getItem('proof.licht')]).toEqual([null, null, 'hell'])
})

test('name change is saved, the profile and member lists reload', async () => {
  const refreshProfile = vi.fn()
  const { client } = zeige(<ProfilSeite />, { sitzung: { refreshProfile }, daten: [[['members', 'g'], []]] })
  const feld = screen.getByLabelText(de.profile.dein)
  await userEvent.clear(feld)
  await userEvent.click(screen.getByRole('button', { name: de.profile.fehlt }))
  expect(saveName).not.toHaveBeenCalled()
  expect(feld).toHaveFocus()
  await userEvent.type(feld, 'Neu')
  await userEvent.click(screen.getByRole('button', { name: de.common.save }))
  expect(saveName).toHaveBeenCalledWith('u', 'Neu')
  expect(refreshProfile).toHaveBeenCalled()
  expect(client.getQueryState(['members', 'g'])?.isInvalidated).toBe(true)
})

test('failed name change shows an error and keeps the input', async () => {
  saveName.mockRejectedValue(new Error('net'))
  zeige(<><ProfilSeite /><ToastEbene /></>)
  await userEvent.type(screen.getByLabelText(de.profile.dein), 'X')
  await userEvent.click(screen.getByRole('button', { name: de.common.save }))
  expect(await screen.findByText(de.common.error)).toBeInTheDocument()
  expect(screen.getByLabelText(de.profile.dein)).toHaveValue('GabrielX')
})

test('choosing a picture replaces the old one', async () => {
  zeige(<ProfilSeite />, { profil: { avatar_path: 'u/avatar/alt.jpg' } })
  const file = new File(['x'], 'ich.png', { type: 'image/png' })
  await userEvent.upload(screen.getByLabelText(de.account.changePhoto), file)
  expect(saveAvatar).toHaveBeenCalledWith('u', file, 'u/avatar/alt.jpg')
})
