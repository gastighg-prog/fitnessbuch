import { render, screen } from '@testing-library/react'
import { PendingBanner } from './PendingBanner'

test('shows waiting posts', () => {
  render(<PendingBanner count={1} dropped={null} onDismiss={() => {}} />)
  expect(screen.getByText('1 Post wartet auf Versand …')).toBeInTheDocument()
})

test('shows dropped post reason', () => {
  render(<PendingBanner count={0} dropped="Foto ist zu alt" onDismiss={() => {}} />)
  expect(screen.getByRole('alert')).toHaveTextContent('Ein Post konnte nicht gespeichert werden: Foto ist zu alt')
})

test('renders nothing when all sent', () => {
  const { container } = render(<PendingBanner count={0} dropped={null} onDismiss={() => {}} />)
  expect(container).toBeEmptyDOMElement()
})
