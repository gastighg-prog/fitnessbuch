import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { de } from '../i18n/de'
import { HalteKnopf, Knopf } from './Knopf'
import { PlusMenue } from './PlusMenue'

test('turns while working, cannot be pressed twice, then says what happened and calms down', async () => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
  let fertig = (_: string) => {}
  const tun = vi.fn(() => new Promise<string>((r) => { fertig = r }))
  render(<Knopf tun={tun}>Einladen</Knopf>)
  const knopf = screen.getByRole('button')
  fireEvent.click(knopf); fireEvent.click(knopf)
  expect(tun).toHaveBeenCalledOnce()
  expect(knopf).toHaveAttribute('aria-busy', 'true')
  expect(screen.getByRole('status')).toHaveTextContent(de.common.loading)
  await act(async () => fertig('Link kopiert'))
  expect(screen.getByRole('status')).toHaveTextContent('Link kopiert')
  await act(async () => { vi.advanceTimersByTime(1700) })
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  vi.useRealTimers()
})

test.each([['false', async () => false], ['an error', async () => { throw new Error('net') }]])('shakes after %s and can be tried again', async (_n, tun) => {
  render(<Knopf tun={tun}>Senden</Knopf>)
  await userEvent.click(screen.getByRole('button'))
  await vi.waitFor(() => expect(screen.getByRole('button')).toHaveClass('nudge'))
  expect(screen.getByRole('button')).not.toHaveAttribute('aria-busy')
})

test('says what is missing, leads there and does not submit, not even with Enter', async () => {
  const senden = vi.fn((e: React.FormEvent) => e.preventDefault())
  render(<form onSubmit={senden}><input aria-label="Ort" /><input aria-label="Name" required /><Knopf type="submit" fehlt="Name fehlt">Speichern</Knopf></form>)
  await userEvent.click(screen.getByRole('button', { name: 'Name fehlt' }))
  expect(screen.getByLabelText('Name')).toHaveFocus()
  await userEvent.type(screen.getByLabelText('Ort'), 'x{Enter}')
  expect(senden).not.toHaveBeenCalled()
})

test('hold button: letting go early does nothing, holding does it once, also with the keyboard', () => {
  vi.useFakeTimers()
  const tun = vi.fn()
  render(<HalteKnopf tun={tun}>Löschen</HalteKnopf>)
  const knopf = screen.getByRole('button')
  fireEvent.pointerDown(knopf); act(() => { vi.advanceTimersByTime(900) }); fireEvent.pointerUp(knopf); act(() => { vi.advanceTimersByTime(2000) })
  fireEvent.click(knopf)
  expect(tun).not.toHaveBeenCalled()
  fireEvent.pointerDown(knopf); act(() => { vi.advanceTimersByTime(1300) }); fireEvent.pointerUp(knopf)
  expect(tun).toHaveBeenCalledOnce()
  fireEvent.keyDown(knopf, { key: 'Enter' }); act(() => { vi.advanceTimersByTime(1300) }); fireEvent.keyUp(knopf, { key: 'Enter' })
  expect(tun).toHaveBeenCalledTimes(2)
  vi.useRealTimers()
})

test('plus menu opens, closes beside it and with Escape, and runs the chosen action', async () => {
  const tun = vi.fn()
  render(<><PlusMenue befehle={[{ icon: 'plus', text: 'Training', tun }]} /><p>daneben</p></>)
  const plus = () => screen.getByRole('button', { name: de.header.neu })
  await userEvent.click(plus())
  expect(screen.getByRole('menuitem', { name: 'Training' })).toHaveFocus()
  await userEvent.keyboard('{Escape}')
  expect(plus()).toHaveAttribute('aria-expanded', 'false')
  await userEvent.click(plus()); await userEvent.click(screen.getByText('daneben'))
  expect(plus()).toHaveAttribute('aria-expanded', 'false')
  await userEvent.click(plus()); await userEvent.click(screen.getByRole('menuitem', { name: 'Training' }))
  expect(tun).toHaveBeenCalledOnce()
  expect(plus()).toHaveAttribute('aria-expanded', 'false')
})
