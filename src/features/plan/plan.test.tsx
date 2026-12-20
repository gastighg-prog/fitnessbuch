import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router-dom'
import { SessionContext } from '../auth/useSession'
import { SessionEditor } from './SessionEditor'
import { de } from '../../i18n/de'

const NO_DATA = { data: [] as never[] }
vi.mock('../../lib/today', () => ({ today: () => '2026-12-22' }))
vi.mock('../../lib/queries/groups', () => ({ useAllMembers: () => NO_DATA }))
vi.mock('../../lib/queries/plan', async (orig) => ({
  ...(await orig<typeof import('../../lib/queries/plan')>()),
  usePlansOf: () => NO_DATA,
  useTemplates: () => NO_DATA,
  useSavePlan: () => ({ mutate: vi.fn(), isPending: false, isError: false }),
}))

import { PageHeader } from '../../ui/PageHeader'
import { PlanPage } from './PlanPage'

const partners = [{ userId: 'f', displayName: 'Freund' }]

test('partner choice lists only given group members', () => {
  render(<SessionEditor draft={{ weekday: 1, sport: 'kraft', name: 'Push', partnerIds: [] }} partners={partners} onChange={() => {}} onRemove={() => {}} />)
  expect(screen.getByLabelText('Freund')).toBeInTheDocument()
  expect(screen.getAllByRole('checkbox')).toHaveLength(1)
})

test('editing name and partner calls onChange', async () => {
  const onChange = vi.fn()
  render(<SessionEditor draft={{ weekday: 1, sport: 'kraft', name: '', partnerIds: [] }} partners={partners} onChange={onChange} onRemove={() => {}} />)
  await userEvent.click(screen.getByLabelText('Freund'))
  expect(onChange).toHaveBeenLastCalledWith({ weekday: 1, sport: 'kraft', name: '', partnerIds: ['f'] })
  await userEvent.selectOptions(screen.getByLabelText(de.plan.sport), 'schwimmen')
  expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ sport: 'schwimmen' }))
})

test('plus link opens plan with new session', () => {
  render(<MemoryRouter><PageHeader title="X" plus /></MemoryRouter>)
  expect(screen.getByRole('link', { name: de.header.planTraining })).toHaveAttribute('href', '/plan?neu=1')
})

function Search() {
  return <output data-testid="search">{useLocation().search}</output>
}

test('neu=1 adds exactly one empty session for today', async () => {
  render(
    <SessionContext.Provider value={{ user: { id: 'u' } as never, profile: null, loading: false, refreshProfile: async () => {} }}>
      <MemoryRouter initialEntries={['/plan?neu=1']}><PlanPage /><Search /></MemoryRouter>
    </SessionContext.Provider>,
  )
  const tuesday = screen.getByRole('heading', { name: de.plan.weekdays[1] }).closest('section')!
  expect(await within(tuesday).findAllByLabelText(de.plan.name)).toHaveLength(1)
  expect(screen.getAllByLabelText(de.plan.name)).toHaveLength(1)
  await waitFor(() => expect(screen.getByTestId('search').textContent).toBe(''))
  expect(screen.getAllByLabelText(de.plan.name)).toHaveLength(1)
  expect(within(tuesday).getByLabelText(de.plan.name)).toHaveFocus()

  // zweites Plus auf der Plan-Seite legt genau eine weitere Einheit an
  await userEvent.click(screen.getByRole('link', { name: de.header.planTraining }))
  await waitFor(() => expect(screen.getByTestId('search').textContent).toBe(''))
  expect(within(tuesday).getAllByLabelText(de.plan.name)).toHaveLength(2)
})
