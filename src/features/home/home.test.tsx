import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ProgressRing } from './HomeTiles'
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
