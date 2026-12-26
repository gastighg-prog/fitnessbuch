// @vitest-environment node
import { ablauf, bewegt, mitGewicht, vorgabe } from './ablauf.ts'
import { buildPlan } from './planer.ts'
import type { Training, Uebung } from './typen.ts'

const z = (name: string, saetze: number, wdh = '8–12'): Uebung => ({ name, saetze, wdh, g: 'push' })
const t = (bloecke: Uebung[][]): Training => ({ d: 0, name: 'x', art: 'kraft', namen: [], min: 45, dauer: 45, bloecke })

test('Paare laufen im Wechsel, auch mit verschieden vielen Sätzen', () => {
  expect(ablauf(t([[z('A', 3), z('B', 2)], [z('C', 1)]])).map((x) => x.z.name + x.s)).toEqual(['A1', 'B1', 'A2', 'B2', 'A3', 'C1'])
  for (const p of buildPlan({ mode: 'beides', fav: ['Dips'], extra: ['Laufen'], days: [0, 2, 4, 5], min: 60 })) expect(ablauf(p).length).toBeGreaterThan(0)
})

test('erstes Mal: untere Grenze ohne Gewicht', () => {
  expect(vorgabe(z('Bankdrücken', 3), [])).toEqual({ letztes: null, mehr: false, kg: 0, wdh: 8 })
})

test('alle Sätze oben geschafft gibt mehr Gewicht, sonst bleibt es', () => {
  const satz = (wdh: number, kg = 40) => ({ name: 'Bankdrücken', kg, wdh })
  expect(vorgabe(z('Bankdrücken', 2), [{ sets: [satz(12), satz(12)] }])).toEqual({ letztes: { kg: 40, wdh: 12 }, mehr: true, kg: 42.5, wdh: 8 })
  expect(vorgabe(z('Bankdrücken', 2), [{ sets: [satz(12), satz(9)] }])).toMatchObject({ mehr: false, kg: 40, wdh: 12 })
  expect(vorgabe(z('Bankdrücken', 3), [{ sets: [satz(12), satz(12)] }]).mehr).toBe(false)
  // das neueste Training mit der Übung zählt
  expect(vorgabe(z('Bankdrücken', 1), [{ sets: [{ name: 'Dips', kg: 0, wdh: 5 }] }, { sets: [satz(10, 50)] }, { sets: [satz(12, 90)] }])).toMatchObject({ kg: 50 })
})

test('Halten zählt nicht als bewegtes Gewicht', () => {
  expect(bewegt([{ name: 'A', kg: 10, wdh: 10 }, { name: 'Plank', kg: 0, wdh: 60, halt: true }])).toBe(100)
  expect([mitGewicht('Bankdrücken oder Dips'), mitGewicht('Dips')]).toEqual([true, false])
})
