import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PostForm, slotLabel } from './PostForm'
import { CameraScreen } from './CameraScreen'
import type { SessionSlot, PlanSession } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

const s = (id: string, weekday: 1 | 3 | 4, name: string): PlanSession => ({ id, userId: 'u', weekday, sport: 'kraft', name, partnerIds: [], validFrom: '2026-01-01', validTo: null })
const slots: SessionSlot[] = [
  { session: s('do', 4, 'Beine'), date: '2026-12-17', state: 'offen' },
  { session: s('mo', 1, 'Push'), date: '2026-12-14', state: 'verpasst' },
]

test('slot label marks Ausweichtermin for other days', () => {
  expect(slotLabel(slots[0], '2026-12-17')).toBe('Do · Beine')
  expect(slotLabel(slots[1], '2026-12-17')).toBe('Ausweichtermin für Mo · Push')
})

test('form offers open slots and Extra-Training, today preselected', async () => {
  const onSubmit = vi.fn()
  render(<PostForm slots={slots} today="2026-12-17" onSubmit={onSubmit} busy={false} />)
  expect(screen.getByRole('option', { name: 'Ausweichtermin für Mo · Push' })).toBeInTheDocument()
  expect(screen.getByRole('option', { name: de.post.extra })).toBeInTheDocument()
  await userEvent.type(screen.getByLabelText(de.post.caption), 'Hart heute')
  await userEvent.click(screen.getByRole('button', { name: de.post.send }))
  expect(onSubmit).toHaveBeenCalledWith({ planSessionId: 'do', forDate: '2026-12-17', caption: 'Hart heute' })
})

test('choosing extra training sends nulls', async () => {
  const onSubmit = vi.fn()
  render(<PostForm slots={[]} today="2026-12-17" onSubmit={onSubmit} busy={false} />)
  await userEvent.click(screen.getByRole('button', { name: de.post.send }))
  expect(onSubmit).toHaveBeenCalledWith({ planSessionId: null, forDate: null, caption: null })
})

test('camera permission denied shows help, no file input anywhere', async () => {
  const err = Object.assign(new Error('denied'), { name: 'NotAllowedError' })
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn().mockRejectedValue(err) } })
  const { container } = render(<CameraScreen withSelfieDefault onCaptured={() => {}} />)
  expect(await screen.findByText(de.camera.denied)).toBeInTheDocument()
  expect(container.querySelector('input[type=file]')).toBeNull()
})
