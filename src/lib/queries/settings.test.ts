vi.mock('../supabase', () => ({ supabase: {} }))
import { settingsOrDefault } from './settings'

test('falls back to defaults while offline', () => {
  expect(settingsOrDefault(undefined)).toEqual({ dualPhotoDefault: true, jokerLimitPerMonth: 2 })
  expect(settingsOrDefault({ dualPhotoDefault: false, jokerLimitPerMonth: 3 })).toEqual({ dualPhotoDefault: false, jokerLimitPerMonth: 3 })
})
