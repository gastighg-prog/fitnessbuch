import type { Einheit } from '../../../shared/training/plan.ts'
import { buildPlan } from '../../../shared/training/planer.ts'
import { neueUebung } from '../../../shared/training/bearbeiten.ts'
import { speichereLauf, starteLauf, tausche } from './stand'

const v = { mode: 'cali' as const, fav: ['Klimmzüge'], extra: [], days: [0], min: 45, stufe: 'etwas' as const }
const t: Einheit = { ...buildPlan(v)[0], mit: [] }
/** so kommt es aus der Datenbank zurück: gleiche Werte, andere Reihenfolge der Felder */
const ausDb = (x: Einheit) => ({ ...x, bloecke: x.bloecke.map((b) => b.map((z) => Object.fromEntries(Object.entries(z).reverse()) as unknown as typeof z)) })
beforeEach(() => localStorage.clear())

test('Tausch mitten im Training: gemachte Sätze bleiben, nach einem Neustart geht es weiter', () => {
  const vorher = starteLauf(t), i = vorher.l.findIndex((x) => x.z.name === 'Klimmzüge' && x.s === 2)
  const l = { ...vorher, i, log: vorher.l.slice(0, i).map((x) => ({ name: x.z.name, kg: 0, wdh: 5 })) }
  const n = tausche(l, 'Klimmzüge', neueUebung('Negative Klimmzüge', 'pv', v))
  expect(n.l).toHaveLength(l.l.length)
  expect(n.l[i]).toMatchObject({ s: 2, z: { name: 'Negative Klimmzüge', saetze: l.l[i].z.saetze } })
  expect(n.log).toEqual(l.log)
  speichereLauf(n)
  // der Plan ist schon geändert, oder das Handy hatte kein Netz und er ist noch der alte
  expect(starteLauf(ausDb(n.t)).id).toBe(l.id)
  expect(starteLauf(ausDb(t)).id).toBe(l.id)
  // wirklich ein anderes Training: von vorn
  expect(starteLauf({ ...t, bloecke: t.bloecke.slice(1) }).id).not.toBe(l.id)
})
