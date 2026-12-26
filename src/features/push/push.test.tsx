import { render, screen } from '@testing-library/react'
vi.mock('../../lib/supabase', () => ({ supabase: {} }))
import { InstallHint, isIosBrowser } from './InstallHint'
import { urlBase64ToUint8Array } from './usePush'
import { de } from '../../i18n/de'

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

test('vapid key decode', () => {
  expect(Array.from(urlBase64ToUint8Array('AQID'))).toEqual([1, 2, 3])
})
