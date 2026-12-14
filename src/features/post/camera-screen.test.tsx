import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CameraScreen } from './CameraScreen'
import { de } from '../../i18n/de'

vi.mock('../../lib/image', () => ({ drawToJpeg: vi.fn(async () => new Blob(['img'])) }))

const stream = (label: string) => ({ label, getTracks: () => [{ stop: vi.fn() }] }) as unknown as MediaStream

test('selfie preview shows front camera during the countdown', async () => {
  const back = stream('back')
  const front = stream('front')
  const gum = vi.fn().mockResolvedValueOnce(back).mockResolvedValueOnce(front)
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia: gum } })
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined)
  const onCaptured = vi.fn()
  const { container } = render(<CameraScreen withSelfieDefault onCaptured={onCaptured} />)
  const shutter = await screen.findByRole('button', { name: de.camera.shutter })
  await act(async () => { await new Promise((r) => setTimeout(r, 0)) })
  await userEvent.click(shutter)
  await screen.findByText(de.camera.smile)
  expect((container.querySelector('video') as HTMLVideoElement).srcObject).toBe(front)
  await act(async () => { await new Promise((r) => setTimeout(r, 1100)) })
  expect(onCaptured).toHaveBeenCalledWith({ back: expect.any(Blob), front: expect.any(Blob) })
})
