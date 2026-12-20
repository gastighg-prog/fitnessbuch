import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressRing, StreakTile } from './HomeTiles'
import { de } from '../../i18n/de'

test('ring shows done of planned', () => {
  render(<MemoryRouter><ProgressRing done={3} planned={4} /></MemoryRouter>)
  expect(screen.getByText(de.home.ofPlanned(3, 4))).toBeInTheDocument()
})

test('ring without plan links to plan', () => {
  const { container } = render(<MemoryRouter><ProgressRing done={0} planned={0} /></MemoryRouter>)
  expect(screen.getByRole('link', { name: de.home.noPlanShort })).toHaveAttribute('href', '/plan')
  expect(container.textContent).not.toContain('NaN')
})

test('streak of one week is singular', () => {
  render(<StreakTile weeks={1} />)
  expect(screen.getByText('Woche')).toBeInTheDocument()
})
