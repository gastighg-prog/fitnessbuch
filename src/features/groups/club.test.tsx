import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { zeige } from '../../test/hilfe'
import { de } from '../../i18n/de'
import type { ClubEvent } from '../../../shared/domain/club.ts'
import type { SessionSlot } from '../../../shared/domain/types.ts'

const m = vi.hoisted(() => ({
  groups: vi.fn(), data: vi.fn(), events: vi.fn(),
  create: vi.fn(), update: vi.fn(), save: vi.fn(), remove: vi.fn(), rsvp: vi.fn(), invite: vi.fn(), share: vi.fn(),
}))
const mutation = (mutate: unknown) => ({ mutate, mutateAsync: mutate, isPending: false, isError: false })
vi.mock('../../lib/supabase', () => ({ supabase: {} }))
vi.mock('../../lib/today', () => ({ today: () => '2026-12-22' }))
vi.mock('../../lib/queries/book', async (echt) => ({ ...(await echt<object>()), usePhotoUrl: () => ({ data: undefined }) }))
vi.mock('../../lib/queries/groupData', () => ({ useGroupData: m.data }))
vi.mock('../../lib/queries/groups', () => ({
  useMyGroups: m.groups, useCreateGroup: () => mutation(m.create), useUpdateGroup: () => mutation(m.update),
  useGroupMembers: () => ({ data: members }), useAllMembers: () => ({ data: [] }), createInvite: m.invite, shareLink: m.share,
}))
vi.mock('../../lib/queries/events', () => ({
  useEvents: m.events, useSaveEvent: () => mutation(m.save), loescheTermin: m.remove, useRsvp: () => mutation(m.rsvp),
}))
import { GroupsPage } from './GroupsPage'
import { CalendarPage } from './CalendarPage'
import { ClubSeite } from './ClubFormular'
import { ToastEbene } from '../../ui/toast'

const members = [
  { userId: 'u', displayName: 'Gabriel', avatarPath: null, joinedOn: '2026-01-01' },
  { userId: 'b', displayName: 'Lea', avatarPath: null, joinedOn: '2026-01-01' },
]
const group = (id: string, name: string, createdBy = 'u') => ({ id, name, createdBy, crestColor: 'kupfer', crestIcon: 'blitz' })
const event = (over: Partial<ClubEvent> = {}): ClubEvent => ({
  id: 'e', groupId: 'g', createdBy: 'b', kind: 'training', title: 'Lauf am Fluss', startsAt: '2026-12-24T17:00:00+00:00', location: 'Brücke', note: null, going: [], ...over,
})
const groupData = (slots: Partial<SessionSlot>[] = []) => ({
  loading: false, members, plans: [], jokers: [], posts: [], streak: 0,
  weeks: [{ weekStart: '2026-12-21', posts: [], memberWeeks: [{ userId: 'u', slots }, { userId: 'b', slots: [] }] }],
})

beforeEach(() => {
  for (const f of Object.values(m)) f.mockReset()
  m.rsvp.mockResolvedValue(undefined)
  localStorage.clear()
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T10:00:00Z') })
  m.groups.mockReturnValue({ data: [group('g', 'Laufrunde')] })
  m.data.mockReturnValue(groupData())
  m.events.mockReturnValue({ data: [] })
})
afterEach(() => { vi.useRealTimers() })

function show(pfad = '/gruppen') {
  zeige(<><Routes>
    <Route path="/gruppen" element={<GroupsPage />} />
    <Route path="/gruppen/neu" element={<ClubSeite />} />
    <Route path="/gruppen/:groupId/bearbeiten" element={<ClubSeite />} />
    <Route path="/gruppen/:groupId/kalender" element={<CalendarPage />} />
  </Routes><ToastEbene /></>, { pfad, daten: [[['stempel'], []]] })
}

test('club without event offers to add one and links to the calendar', () => {
  show()
  expect(screen.getByText(de.club.noNext)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: de.events.add })).toHaveAttribute('href', '/gruppen/g/kalender?neu=1')
  expect(screen.getByRole('link', { name: de.club.calendar })).toHaveAttribute('href', '/gruppen/g/kalender')
})

test('next event can be joined and left again', async () => {
  m.events.mockReturnValue({ data: [event()] })
  show()
  expect(screen.getByRole('heading', { name: 'Lauf am Fluss' })).toBeInTheDocument()
  expect(screen.getByText('18:00 Uhr, Brücke')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.events.join }))
  expect(m.rsvp).toHaveBeenCalledWith({ eventId: 'e', going: true })
  expect(await screen.findByText(de.common.fertig)).toBeInTheDocument()
})

test('joined event shows who is in, former members are left out', async () => {
  m.events.mockReturnValue({ data: [event({ going: ['u', 'weg'] })] })
  show()
  expect(screen.getByRole('button', { name: de.events.going('Gabriel', 1) })).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.events.joined }))
  expect(m.rsvp).toHaveBeenCalledWith({ eventId: 'e', going: false })
})

test('week adds up all members, joker days do not count', () => {
  m.data.mockReturnValue(groupData([{ state: 'erledigt', date: '2026-12-21' }, { state: 'offen', date: '2026-12-23' }, { state: 'joker', date: '2026-12-24' }]))
  show()
  expect(screen.getByLabelText('1')).toBeInTheDocument()
  expect(screen.getByText(de.home.von(2))).toBeInTheDocument()
  expect(screen.getByText(de.home.ofPlanned(1, 2))).toBeInTheDocument()
})

test('only the founder can change name and crest', () => {
  m.groups.mockReturnValue({ data: [group('g', 'Laufrunde', 'b')] })
  show()
  expect(screen.queryByRole('button', { name: de.club.edit })).not.toBeInTheDocument()
})

test('the edit page sends everyone else back', () => {
  m.groups.mockReturnValue({ data: [group('g', 'Laufrunde', 'b')] })
  show('/gruppen/g/bearbeiten')
  expect(screen.queryByLabelText(de.club.name)).not.toBeInTheDocument()
})

test('founder saves a new name, colour and icon', async () => {
  show()
  await userEvent.click(screen.getByRole('button', { name: de.club.edit }))
  await userEvent.clear(screen.getByLabelText(de.club.name))
  await userEvent.type(screen.getByLabelText(de.club.name), ' Flitzer ')
  await userEvent.click(screen.getByRole('radio', { name: de.club.colors.gruen }))
  await userEvent.click(screen.getByRole('radio', { name: de.club.icons.berg }))
  await userEvent.click(screen.getByRole('button', { name: de.common.save }))
  expect(m.update).toHaveBeenCalledWith({ id: 'g', name: 'Flitzer', crestColor: 'gruen', crestIcon: 'berg' })
  expect(m.create).not.toHaveBeenCalled()
})

test('a new club gets its crest and is shown right away', async () => {
  m.create.mockResolvedValue('h')
  m.groups.mockReturnValue({ data: [group('g', 'Laufrunde'), group('h', 'Kraftraum')] })
  show('/gruppen/neu')
  await userEvent.type(screen.getByLabelText(de.club.name), 'Kraftraum')
  // die Seite fährt noch herein, darf den Fokus aber nicht an sich reißen
  await new Promise((r) => requestAnimationFrame(r))
  expect(screen.getByLabelText(de.club.name)).toHaveValue('Kraftraum')
  expect(screen.getByLabelText(de.club.name)).toHaveFocus()
  await userEvent.click(screen.getByRole('button', { name: de.club.found }))
  expect(m.create).toHaveBeenCalledWith('Kraftraum')
  expect(m.update).toHaveBeenCalledWith({ id: 'h', name: 'Kraftraum', crestColor: 'blau', crestIcon: 'blitz' })
  expect(await screen.findByRole('heading', { name: 'Kraftraum' })).toBeInTheDocument()
})

test('several clubs can be switched', async () => {
  m.groups.mockReturnValue({ data: [group('g', 'Laufrunde'), group('h', 'Kraftraum')] })
  show()
  await userEvent.click(screen.getByRole('button', { name: 'Kraftraum' }))
  expect(screen.getByRole('heading', { name: 'Kraftraum' })).toBeInTheDocument()
})

test('calendar marks days and filters by day', async () => {
  m.events.mockReturnValue({ data: [event(), event({ id: 'f', title: 'Stadtlauf', kind: 'rennen', startsAt: '2026-12-31T10:00:00+00:00' })] })
  show('/gruppen/g/kalender')
  expect(screen.getByText('Stadtlauf')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.events.dayLabel('24. Dezember', 1) }))
  expect(screen.getByText('Lauf am Fluss')).toBeInTheDocument()
  expect(screen.queryByText('Stadtlauf')).not.toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.events.all }))
  expect(screen.getByText('Stadtlauf')).toBeInTheDocument()
})

test('new event is saved with Berlin time and empty fields as null', async () => {
  show('/gruppen/g/kalender?neu=1')
  await userEvent.selectOptions(screen.getByLabelText(de.events.kind), 'rennen')
  await userEvent.type(screen.getByLabelText(de.events.title), 'Silvesterlauf')
  fireEvent.change(screen.getByLabelText(de.events.when), { target: { value: '2026-12-31T14:00' } })
  await userEvent.click(screen.getByRole('button', { name: de.common.save }))
  expect(m.save).toHaveBeenCalledWith(
    { id: undefined, kind: 'rennen', title: 'Silvesterlauf', startsAt: '2026-12-31T13:00:00.000Z', location: null, note: null }, expect.anything(),
  )
})

test('only the creator can edit and delete an event', async () => {
  m.events.mockReturnValue({ data: [event(), event({ id: 'mine', title: 'Meins', createdBy: 'u' })] })
  show('/gruppen/g/kalender')
  const edit = screen.getAllByRole('button', { name: de.events.edit })
  expect(edit).toHaveLength(1)
  await userEvent.click(edit[0])
  const form = screen.getByRole('form', { name: de.events.edit })
  expect(within(form).getByLabelText(de.events.title)).toHaveValue('Meins')
  expect(within(form).getByLabelText(de.events.when)).toHaveValue('2026-12-24T18:00')
  await userEvent.click(within(form).getByRole('button', { name: de.events.remove }))
  expect(m.remove).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ id: 'mine' }))
  expect(screen.queryByRole('form')).not.toBeInTheDocument()
})

test('after saving, the calendar shows the day of the new event', async () => {
  m.save.mockImplementation((_v, o: { onSuccess: () => void }) => o.onSuccess())
  m.events.mockReturnValue({ data: [event({ id: 'früh', title: 'Schon vorbei', startsAt: '2026-12-22T05:00:00+00:00' })] })
  show('/gruppen/g/kalender?neu=1')
  expect(screen.queryByText('Schon vorbei')).not.toBeInTheDocument()
  await userEvent.type(screen.getByLabelText(de.events.title), 'Schon vorbei')
  fireEvent.change(screen.getByLabelText(de.events.when), { target: { value: '2026-12-22T06:00' } })
  await userEvent.click(screen.getByRole('button', { name: de.common.save }))
  expect(screen.queryByRole('form')).not.toBeInTheDocument()
  expect(screen.getByText('Schon vorbei')).toBeInTheDocument()
})

test('closing the share menu is not an error, a failed invite is', async () => {
  m.invite.mockResolvedValue('https://x/einladung/t')
  m.share.mockRejectedValueOnce(new DOMException('zu', 'AbortError'))
  show()
  await userEvent.click(screen.getByRole('button', { name: de.groups.invite }))
  expect(screen.queryByText(de.common.error)).not.toBeInTheDocument()
  m.invite.mockRejectedValueOnce(new Error('net'))
  await userEvent.click(screen.getByRole('button', { name: de.groups.invite }))
  expect(await screen.findByText(de.common.error)).toBeInTheDocument()
})
