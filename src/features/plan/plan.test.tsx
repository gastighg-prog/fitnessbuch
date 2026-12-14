import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessionEditor } from './SessionEditor'
import { de } from '../../i18n/de'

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
