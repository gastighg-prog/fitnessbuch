// @vitest-environment node
import { aendereUebung, flach, mitZeit, neuesTraining, neueUebung, ordne } from './bearbeiten.ts'
import { buildPlan } from './planer.ts'
import type { PlanWunsch } from './typen.ts'

const v: PlanWunsch = { mode: 'beides', fav: ['Klimmzüge', 'Dips'], extra: [], days: [0, 1, 4, 5], min: 60, stufe: 'etwas' }
const plan = buildPlan(v), t = plan[0]

test('Reihenfolge ändern löst nur getrennte Paare auf', () => {
  const l = flach(t), paar = t.bloecke[0]
  expect(paar).toHaveLength(2)
  expect(ordne(t, l).bloecke.filter((b) => b.length > 1)).toHaveLength(t.bloecke.filter((b) => b.length > 1).length)
  const neu = ordne(t, [l[1], l[0], ...l.slice(2)])
  expect(neu.bloecke[0]).toEqual([l[1]])
  expect(flach(neu)).toHaveLength(l.length)
  expect(neu.eigen).toBe(true)
})

test('weniger Übungen brauchen weniger Zeit', () => {
  expect(ordne(t, flach(t).slice(0, 2)).min).toBeLessThan(t.min)
  const z = flach(t)[0]
  expect(aendereUebung(t, z, { ...z, saetze: 8 }).min).toBeGreaterThan(aendereUebung(t, z, { ...z, saetze: 1 }).min)
})

test('andere Zeit behält Name und Tag, jede Zeit geht', () => {
  for (const x of plan) for (let min = 30; min <= 180; min += 15) {
    const n = mitZeit(x, min, v)
    expect([n.name, n.d]).toEqual([x.name, x.d])
    expect(flach(n).length).toBeGreaterThan(1)
    expect(n.min).toBeLessThanOrEqual(min + 3)
  }
})

test('neues Training, auch für Leute ohne Krafttraining', () => {
  expect(neuesTraining('Klettern', 3, v)).toMatchObject({ d: 3, name: 'Klettern', min: 45 })
  expect(mitZeit(neuesTraining('Klettern', 3, v), 90, v)).toMatchObject({ min: 90, bloecke: [[{ wdh: '1 Std. 30 Min.' }]] })
  for (const mode of ['studio', 'cali', 'beides', 'ohne'] as const) expect(flach(neuesTraining(null, 6, { ...v, mode, fav: [] })).length).toBeGreaterThan(2)
})

test('eigene Übung bekommt eigene Gruppe', () => {
  expect(neueUebung('Seilklettern', 'eigen', v)).toMatchObject({ g: 'eigen', wdh: '8–12', saetze: 3 })
  expect(neueUebung('Dips', 'd', v)).toMatchObject({ g: 'push' })
})
