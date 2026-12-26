import { render, screen } from '@testing-library/react'
import { PendingBanner } from './PendingBanner'
import { de } from '../../i18n/de'

test('shows waiting posts', () => {
  render(<PendingBanner count={2} dropped={null} onDismiss={() => {}} />)
  expect(screen.getByRole('status')).toHaveTextContent(de.post.wartet(2))
})

test('shows why a post was dropped', () => {
  render(<PendingBanner count={0} dropped="Foto ist zu alt" onDismiss={() => {}} />)
  expect(screen.getByRole('alert')).toHaveTextContent('Foto ist zu alt')
})

test('renders nothing when all sent', () => {
  const { container } = render(<PendingBanner count={0} dropped={null} onDismiss={() => {}} />)
  expect(container).toBeEmptyDOMElement()
})
