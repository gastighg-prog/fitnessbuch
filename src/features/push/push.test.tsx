import { render, screen } from '@testing-library/react'
import { InstallHint, isIosBrowser } from './InstallHint'
import { NudgeButton } from './NudgeButton'
import { urlBase64ToUint8Array } from './usePush'
import { de } from '../../i18n/de'
import type { SessionSlot, PlanSession } from '../../../shared/domain/types.ts'

const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const ANDROID = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36'

test('isIosBrowser true for iPhone Safari not installed', () => {
  expect(isIosBrowser(IPHONE, false)).toBe(true)
  expect(isIosBrowser(IPHONE, true)).toBe(false)
  expect(isIosBrowser(ANDROID, false)).toBe(false)
})

test('install hint renders instructions on iOS browser', () => {
  render(<InstallHint ua={IPHONE} standalone={false} />)
  expect(screen.getByText(de.push.installTitle)).toBeInTheDocument()
})

test('install hint hidden when installed', () => {
  const { container } = render(<InstallHint ua={IPHONE} standalone />)
  expect(container).toBeEmptyDOMElement()
})

const s: PlanSession = { id: 'p', userId: 'f', weekday: 1, sport: 'laufen', name: 'Lauf', partnerIds: [], validFrom: '2026-01-01', validTo: null }
const slot = (state: SessionSlot['state'], date = '2026-12-14'): SessionSlot => ({ session: s, date, state })

test('nudge button only for open session today', () => {
  const { rerender, container } = render(<NudgeButton todaySlots={[slot('offen')]} onNudge={vi.fn()} state="idle" />)
  expect(screen.getByRole('button', { name: de.push.nudge })).toBeEnabled()
  rerender(<NudgeButton todaySlots={[slot('erledigt')]} onNudge={vi.fn()} state="idle" />)
  expect(container).toBeEmptyDOMElement()
})

test('nudge button disabled after nudge', () => {
  render(<NudgeButton todaySlots={[slot('offen')]} onNudge={vi.fn()} state="done" />)
  expect(screen.getByRole('button', { name: de.push.nudged })).toBeDisabled()
})

test('vapid key decode', () => {
  expect(Array.from(urlBase64ToUint8Array('AQID'))).toEqual([1, 2, 3])
})
