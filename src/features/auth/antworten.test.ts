// @vitest-environment node
import { alsVorlieben, alterPruefen, ausVorlieben, LEER, planAus } from './antworten'

const HEUTE = new Date(2026, 11, 26)

test('Alter: genau 13 darf, einen Tag jünger nicht', () => {
  expect(alterPruefen(['26', '12', '2013'], HEUTE)).toBe('ok')
  expect(alterPruefen(['27', '12', '2013'], HEUTE)).toBe('jung')
  expect(alterPruefen(['31', '02', '2008'], HEUTE)).toBe('falsch')
  expect(alterPruefen(['01', '01', '2030'], HEUTE)).toBe('falsch')
  expect(alterPruefen(['01', '', '2008'], HEUTE)).toBe('leer')
})

test('aus den Antworten wird ein Plan, Partner bleiben beim Neubau', () => {
  const v = alsVorlieben({ ...LEER, mode: 'studio', fav: ['Bankdrücken'], days: [4, 0, 2], min: 45, seit: 'jahre', jahre: 3 })
  expect([v.days, v.stufe]).toEqual([[0, 2, 4], 'viel'])
  const plan = planAus(v)
  expect(plan.map((t) => t.d)).toEqual([0, 2, 4])
  expect(planAus({ ...v, min: 60 }, [{ ...plan[0], mit: ['jonas'] }]).map((t) => t.mit)).toEqual([['jonas'], [], []])
  // eigener Sport kommt aus dem Plan zurück in die Fragen, ohne doppelt zu sein
  const fest = [{ name: 'Tennis', d: 2, min: 90 }], zurueck = ausVorlieben({ ...v, extra: ['Tennis', 'Laufen'] }, 'G', fest)
  expect([zurueck.fest, zurueck.days, zurueck.extra]).toEqual([fest, [0, 4], ['Laufen']])
  expect(alsVorlieben({ ...zurueck, fest: [{ name: 'Schach-Boxen', d: 2, min: 90 }] }).sport).toEqual(['Schach-Boxen'])
  expect(alsVorlieben(ausVorlieben(v, 'G'))).toMatchObject({ mode: 'studio', stufe: 'viel', fav: ['Bankdrücken'], days: [0, 2, 4], min: 45 })
})
