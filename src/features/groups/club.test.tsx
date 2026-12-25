import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { SessionContext } from '../auth/useSession'
import { de } from '../../i18n/de'
import type { ClubEvent } from '../../../shared/domain/club.ts'
import type { SessionSlot } from '../../../shared/domain/types.ts'

const m = vi.hoisted(() => ({
  groups: vi.fn(), data: vi.fn(), events: vi.fn(),
  create: vi.fn(), update: vi.fn(), save: vi.fn(), remove: vi.fn(), rsvp: vi.fn(), invite: vi.fn(), share: vi.fn(),
}))
const mutation = (mutate: unknown) => ({ mutate, isPending: false, isError: false })
vi.mock('../../lib/supabase', () => ({ supabase: {} }))
vi.mock('../../lib/today', () => ({ today: () => '2026-12-22' }))
vi.mock('../../lib/queries/book', () => ({ usePhotoUrl: () => ({ data: undefined }) }))
vi.mock('../../lib/queries/groupData', () => ({ useGroupData: m.data }))
vi.mock('../../lib/queries/groups', () => ({
  useMyGroups: m.groups, useCreateGroup: () => mutation(m.create), useUpdateGroup: () => mutation(m.update),
  useGroupMembers: () => ({ data: members }), createInvite: m.invite, shareLink: m.share,
}))
vi.mock('../../lib/queries/events', () => ({
  useEvents: m.events, useSaveEvent: () => mutation(m.save), useDeleteEvent: () => mutation(m.remove), useRsvp: () => mutation(m.rsvp),
}))
import { GroupsPage } from './GroupsPage'
import { CalendarPage } from './CalendarPage'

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
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T10:00:00Z') })
  m.groups.mockReturnValue({ data: [group('g', 'Laufrunde')] })
  m.data.mockReturnValue(groupData())
  m.events.mockReturnValue({ data: [] })
})
afterEach(() => { vi.useRealTimers() })

function show(path = '/gruppen') {
  render(
    <SessionContext.Provider value={{ user: { id: 'u' } as never, profile: null, loading: false, refreshProfile: async () => {} }}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/gruppen" element={<GroupsPage />} />
          <Route path="/gruppen/:groupId/kalender" element={<CalendarPage />} />
        </Routes>
      </MemoryRouter>
    </SessionContext.Provider>,
  )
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
  expect(screen.getByRole('heading', { name: de.club.next.training })).toBeInTheDocument()
  expect(screen.getByText(/Do\., 24\. Dezember, 18:00 Uhr/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.events.join }))
  expect(m.rsvp).toHaveBeenCalledWith({ eventId: 'e', going: true })
})

test('joined event shows who is in, former members are left out', async () => {
  m.events.mockReturnValue({ data: [event({ going: ['u', 'weg'] })] })
  show()
  expect(screen.getByText(de.events.going(1))).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: de.events.leave }))
  expect(m.rsvp).toHaveBeenCalledWith({ eventId: 'e', going: false })
})

test('week progress adds up all members, without plans it says so', () => {
  m.data.mockReturnValue(groupData([{ state: 'erledigt' }, { state: 'offen' }]))
  show()
  expect(screen.getByRole('progressbar', { name: de.home.groupWeek })).toHaveAttribute('aria-valuetext', de.club.progressOf(1, 2))
})

test('week without plans shows a hint instead of 0 of 0', () => {
  show()
  expect(screen.getByText(de.club.nothingPlanned)).toBeInTheDocument()
  expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
})

test('only the founder can change name and crest', async () => {
  m.groups.mockReturnValue({ data: [group('g', 'Laufrunde', 'b')] })
  show()
  expect(screen.queryByRole('button', { name: de.club.edit })).not.toBeInTheDocument()
})

test('founder saves a new name, colour and icon', async () => {
  show()
  await userEvent.click(screen.getByRole('button', { name: de.club.edit }))
  await userEvent.clear(screen.getByLabelText(de.club.name))
  await userEvent.type(screen.getByLabelText(de.club.name), ' Flitzer ')
  await userEvent.click(screen.getByRole('radio', { name: de.club.colors.blau }))
  await userEvent.click(screen.getByRole('radio', { name: de.club.icons.berg }))
  await userEvent.click(screen.getByRole('button', { name: de.common.save }))
  expect(m.update).toHaveBeenCalledWith({ id: 'g', name: 'Flitzer', crestColor: 'blau', crestIcon: 'berg' }, expect.anything())
})

test('several groups can be switched', async () => {
  m.groups.mockReturnValue({ data: [group('g', 'Laufrunde'), group('h', 'Kraftraum')] })
  show()
  await userEvent.selectOptions(screen.getByLabelText(de.groups.title), 'h')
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
  vi.spyOn(window, 'confirm').mockReturnValue(true)
  show('/gruppen/g/kalender')
  const edit = screen.getAllByRole('button', { name: de.events.edit })
  expect(edit).toHaveLength(1)
  await userEvent.click(edit[0])
  const form = screen.getByRole('form', { name: de.events.edit })
  expect(within(form).getByLabelText(de.events.title)).toHaveValue('Meins')
  expect(within(form).getByLabelText(de.events.when)).toHaveValue('2026-12-24T18:00')
  await userEvent.click(within(form).getByRole('button', { name: de.events.remove }))
  expect(m.remove).toHaveBeenCalledWith('mine', expect.anything())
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
  m.share.mockRejectedValueOnce(new Error('net'))
  await userEvent.click(screen.getByRole('button', { name: de.groups.invite }))
  expect(await screen.findByText(de.common.error)).toBeInTheDocument()
})
