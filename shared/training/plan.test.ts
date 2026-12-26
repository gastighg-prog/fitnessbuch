// @vitest-environment node
import type { PlanSession } from '../domain/types.ts'
import { addDays, weekStart } from '../domain/week.ts'
import { buildPlan } from './planer.ts'
import { dauerplan, planFenster, wochenplan, type Einheit, type NeueZeile } from './plan.ts'

const MO = '2026-12-21', FR = '2026-12-25', SO = '2026-12-27'
let nr = 0
const ausZeile = (r: NeueZeile): PlanSession => ({
  id: `n${++nr}`, userId: 'u', weekday: r.weekday as PlanSession['weekday'], sport: r.sport, name: r.name, partnerIds: r.partner_ids,
  validFrom: r.valid_from, validTo: r.valid_to, details: JSON.parse(JSON.stringify(r.details)) as PlanSession['details'],
})
/** Macht mit den Zeilen dasselbe wie change_plan in der Datenbank */
function anwenden(alle: PlanSession[], a: ReturnType<typeof planFenster>): PlanSession[] {
  return alle.filter((s) => !a.remove.includes(s.id)).map((s) => (a.close.includes(s.id) ? { ...s, validTo: a.closeOn } : s)).concat(a.rows.map(ausZeile))
}
const start = () => anwenden([], planFenster([], '2026-12-01', null,
  buildPlan({ mode: 'beides', fav: [], extra: [], days: [0, 1, 4, 5], min: 45 }).map((t) => ({ ...t, mit: [] }))))
const kurz = (l: Einheit[]) => l.map((t) => `${t.d}:${t.name}:${t.min}`).join(' ')
const rest = (l: Einheit[], ab: number) => l.filter((t) => t.d >= ab)

test('ohne Änderung bleibt jede Zeile stehen', () => {
  const p = start(), a = planFenster(p, FR, null, dauerplan(p))
  expect(a).toMatchObject({ close: [], remove: [], rows: [] })
})

test('nur heute kürzer: nächste Woche gilt wieder der alte Plan', () => {
  const p = start(), vorher = kurz(wochenplan(p, MO))
  const neu = rest(wochenplan(p, MO), 4).map((t) => (t.d === 4 ? { ...t, min: 10 } : t))
  const q = anwenden(p, planFenster(p, FR, SO, neu))
  expect(wochenplan(q, MO).find((t) => t.d === 4)?.min).toBe(10)
  expect(kurz(wochenplan(q, MO)).replace(':10', ':45')).toBe(vorher)
  expect(kurz(wochenplan(q, addDays(MO, 7)))).toBe(vorher)
  expect(kurz(dauerplan(q))).toBe(vorher)
})

test('auf einen anderen Tag schieben gilt nur diese Woche', () => {
  const p = start(), neu = rest(wochenplan(p, MO), 4).map((t) => (t.d === 4 ? { ...t, d: 6 } : t))
  const q = anwenden(p, planFenster(p, FR, SO, neu))
  expect(wochenplan(q, MO).map((t) => t.d)).toEqual([0, 1, 5, 6])
  expect(wochenplan(q, addDays(MO, 7)).map((t) => t.d)).toEqual([0, 1, 4, 5])
})

test('zwei Wochen Pause, danach geht es normal weiter', () => {
  const p = start(), bis = addDays(FR, 13), q = anwenden(p, planFenster(p, FR, bis, []))
  expect(wochenplan(q, MO).map((t) => t.d)).toEqual([0, 1])
  expect(wochenplan(q, addDays(MO, 7))).toEqual([])
  expect(wochenplan(q, addDays(MO, 21)).map((t) => t.d)).toEqual([0, 1, 4, 5])
})

test('Änderung mitten im Urlaubsplan lässt Urlaub und Dauerplan stehen', () => {
  const p = start(), bis = addDays(FR, 13), urlaub = dauerplan(p).map((t) => ({ ...t, min: 30 }))
  let q = anwenden(p, planFenster(p, FR, bis, urlaub))
  q = anwenden(q, planFenster(q, FR, SO, rest(wochenplan(q, MO), 4).map((t) => (t.d === 5 ? { ...t, min: 15 } : t))))
  expect(rest(wochenplan(q, MO), 4).map((t) => t.min)).toEqual([30, 15])
  expect(wochenplan(q, addDays(MO, 7)).map((t) => t.min)).toEqual([30, 30, 30, 30])
  expect(wochenplan(q, addDays(MO, 21)).map((t) => t.min)).toEqual([45, 45, 45, 45])
  // vorzeitig beenden
  q = anwenden(q, planFenster(q, FR, null, dauerplan(q)))
  expect(rest(wochenplan(q, MO), 4).map((t) => t.min)).toEqual([45, 45])
  expect(wochenplan(q, addDays(MO, 7)).map((t) => t.min)).toEqual([45, 45, 45, 45])
})

test('viele zufällige Änderungen: nie zwei Einheiten an einem Tag, Vergangenes bleibt', () => {
  let p = start(), saat = 7
  const zufall = (n: number) => (saat = (saat * 1103515245 + 12345) % 2147483648) % n
  for (let i = 0, heute = MO; i < 300; i++, heute = addDays(heute, zufall(3))) {
    const ws = weekStart(heute), davor = kurz(wochenplan(p, addDays(ws, -7))), d = (new Date(`${heute}T00:00:00Z`).getUTCDay() + 6) % 7
    const art = zufall(4), bis = [addDays(ws, 6), addDays(heute, 6 + zufall(20)), null, addDays(heute, zufall(4))][art]
    const basis = art === 0 ? rest(wochenplan(p, ws), d) : dauerplan(p)
    const neu = basis.filter(() => zufall(5) > 0).map((t) => ({ ...t, min: 20 + zufall(8) * 5 }))
    p = anwenden(p, planFenster(p, heute, bis, neu))
    expect(kurz(wochenplan(p, addDays(ws, -7)))).toBe(davor)
    for (let w = 0; w < 6; w++) {
      const l = wochenplan(p, addDays(ws, 7 * w)).map((t) => t.d)
      expect(new Set(l).size, `Schritt ${i}, Woche ${w}: ${l}`).toBe(l.length)
    }
  }
})

test('Einheiten ohne Übungen (von früher) bekommen Ersatzwerte', () => {
  const [e] = dauerplan([{ id: 'x', userId: 'u', weekday: 2, sport: 'laufen', name: '5 km', partnerIds: ['b'], validFrom: MO, validTo: null }])
  expect(e).toMatchObject({ d: 1, name: '5 km', art: 'extra', min: 45, mit: ['b'], bloecke: [] })
})
