// @vitest-environment node
import { AUSWAHL, buildPlan, dauerText, stufeVon } from './planer.ts'
import type { Ort, Stufe } from './typen.ts'

const ORTE: Ort[] = ['studio', 'cali', 'beides', 'ohne'], STUFEN: Stufe[] = ['neu', 'etwas', 'viel']
const TAGE = [[2], [0, 3], [0, 2, 4], [0, 1, 3, 4], [0, 1, 2, 3, 4], [0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6]]

test('jeder Plan hält die Regeln ein', () => {
  for (const mode of ORTE) for (const stufe of STUFEN) for (const days of TAGE) for (const min of [30, 45, 60, 90, 150]) for (const extra of [[], ['Laufen'], ['Laufen', 'Schwimmen']]) {
    if (mode === 'ohne' && !extra.length) continue
    const fav = Object.keys(AUSWAHL[mode]).slice(0, 3), plan = buildPlan({ mode, fav, extra, days, min, stufe }), was = JSON.stringify([mode, stufe, days, min, extra])
    if (plan.map((t) => t.d).sort().join() !== days.join()) throw new Error('Tage ' + was)
    if (/undefined|null|NaN/.test(JSON.stringify(plan))) throw new Error('Lücke ' + was)
    const alle = plan.flatMap((t) => t.bloecke.flat().map((z) => z.name)).join('|')
    for (const f of fav) if (plan.some((t) => t.art === 'kraft') && !alle.includes(f)) throw new Error(`${f} fehlt ${was}`)
    for (const t of plan) {
      const l = t.bloecke.flat().filter((z) => z.g).map((z) => z.name)
      if (new Set(l).size !== l.length) throw new Error(`doppelt ${l} ${was}`)
      if (t.dauer > min + 3) throw new Error(`zu lang ${t.dauer} ${was}`)
    }
    if (stufe === 'neu' && plan.filter((t) => t.art === 'kraft').length > 3) throw new Error('zu viele Krafttage ' + was)
  }
})

test('Erfahrung aus Monaten und Jahren', () => {
  expect(stufeVon({ seit: 'neu', monate: 9, jahre: 9 })).toBe('neu')
  expect(stufeVon({ seit: 'monate', monate: 2, jahre: 9 })).toBe('neu')
  expect(stufeVon({ seit: 'monate', monate: 3, jahre: 9 })).toBe('etwas')
  expect(stufeVon({ seit: 'jahre', monate: 1, jahre: 1 })).toBe('etwas')
  expect(stufeVon({ seit: 'jahre', monate: 1, jahre: 2 })).toBe('viel')
})

test('Dauer als Text', () => { expect([30, 60, 95].map(dauerText)).toEqual(['30 Min.', '1 Std.', '1 Std. 35 Min.']) })
