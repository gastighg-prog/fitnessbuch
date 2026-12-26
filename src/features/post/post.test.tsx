import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { PostForm, slotLabel } from './PostForm'
import { CameraScreen } from './CameraScreen'
import type { SessionSlot, PlanSession } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

const s = (id: string, weekday: 1 | 4 | 5, name: string): PlanSession => ({ id, userId: 'u', weekday, sport: 'kraft', name, partnerIds: [], validFrom: '2026-01-01', validTo: null })
const heute: SessionSlot = { session: s('do', 4, 'Beine'), date: '2026-12-17', state: 'offen' }
const verpasst: SessionSlot = { session: s('mo', 1, 'Push'), date: '2026-12-14', state: 'verpasst' }
const morgen: SessionSlot = { session: s('fr', 5, 'Pull'), date: '2026-12-18', state: 'offen' }
const form = (slots: SessionSlot[]) => { const onSubmit = vi.fn(); render(<PostForm slots={slots} today="2026-12-17" onSubmit={onSubmit} onRetake={() => {}} busy={false} />); return onSubmit }

test('label tells today, missed and early trainings apart', () => {
  expect([heute, verpasst, morgen].map((x) => slotLabel(x, '2026-12-17'))).toEqual(['Beine', de.post.nachholen('Push', 'Montag'), de.post.vorziehen('Pull', 'Freitag')])
})

test("today's training is preselected, the caption is sent along", async () => {
  const onSubmit = form([heute, verpasst])
  expect(screen.getByRole('button', { name: 'Beine' })).toHaveAttribute('aria-pressed', 'true')
  await userEvent.type(screen.getByLabelText(de.post.caption), 'Hart heute')
  await userEvent.click(screen.getByRole('button', { name: de.post.send }))
  expect(onSubmit).toHaveBeenCalledWith({ planSessionId: 'do', forDate: '2026-12-17', caption: 'Hart heute' })
})

test('on a rest day a missed training is suggested, a future one never', async () => {
  const onSubmit = form([verpasst, morgen])
  await userEvent.click(screen.getByRole('button', { name: de.post.send }))
  expect(onSubmit).toHaveBeenLastCalledWith({ planSessionId: 'mo', forDate: '2026-12-14', caption: null })
})

test('only future trainings left: counts as extra unless chosen', async () => {
  const onSubmit = form([morgen])
  await userEvent.click(screen.getByRole('button', { name: de.post.send }))
  expect(onSubmit).toHaveBeenLastCalledWith({ planSessionId: null, forDate: null, caption: null })
  await userEvent.click(screen.getByRole('button', { name: de.post.vorziehen('Pull', 'Freitag') }))
  await userEvent.click(screen.getByRole('button', { name: de.post.send }))
  expect(onSubmit).toHaveBeenLastCalledWith({ planSessionId: 'fr', forDate: '2026-12-18', caption: null })
})

test('camera permission denied shows help, no file input anywhere', async () => {
  const err = Object.assign(new Error('denied'), { name: 'NotAllowedError' })
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: vi.fn().mockRejectedValue(err) } })
  const { container } = render(<CameraScreen withSelfieDefault onCaptured={() => {}} />)
  expect(await screen.findByText(de.camera.denied)).toBeInTheDocument()
  expect(container.querySelector('input[type=file]')).toBeNull()
})
