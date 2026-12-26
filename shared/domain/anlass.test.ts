// @vitest-environment node
import { anlass } from './anlass.ts'
import type { Stand, Tag } from './tage.ts'

const woche = (staende: Stand[]): Tag[] => staende.map((stand, d) => ({ d, stand, date: `2026-12-2${d + 1}`, am: '' }))

test('zwei verpasste Trainings', () => {
  expect(anlass(woche(['verpasst', 'verpasst', 'pause', 'pause', 'offen', 'pause', 'pause']), '2026-12-25', false)).toEqual({ art: 'verpasst', n: 2 })
  expect(anlass(woche(['verpasst', 'fertig', 'pause', 'pause', 'offen', 'pause', 'pause']), '2026-12-25', false)).toBeNull()
})
test('Serie reißt, wenn jeder restliche Tag gebraucht wird', () => {
  expect(anlass(woche(['fertig', 'pause', 'pause', 'pause', 'pause', 'offen', 'offen']), '2026-12-26', false)).toEqual({ art: 'serie' })
  expect(anlass(woche(['fertig', 'pause', 'pause', 'pause', 'offen', 'offen', 'pause']), '2026-12-25', false)).toBeNull()
})
test('schweigt bei Foto, Joker oder Pause', () => {
  expect(anlass(woche(['verpasst', 'verpasst', 'pause', 'pause', 'fertig', 'pause', 'pause']), '2026-12-25', false)).toBeNull()
  expect(anlass(woche(['verpasst', 'verpasst', 'pause', 'pause', 'offen', 'joker', 'pause']), '2026-12-25', false)).toBeNull()
  expect(anlass(woche(['verpasst', 'verpasst', 'pause', 'pause', 'offen', 'pause', 'pause']), '2026-12-25', true)).toBeNull()
})
