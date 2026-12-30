// @vitest-environment node
import type { PlanSession } from '../domain/types.ts'
import { addDays, weekStart } from '../domain/week.ts'
import { buildPlan } from './planer.ts'
import { abWann, dauerplan, ersetzeTage, ersetzeUeberall, gleich, nimmDazu, nurDieseWoche, planFenster, tauscheTage, wendeAn, wochenplan, type Einheit, type NeueZeile } from './plan.ts'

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

const NAECHSTE = addDays(MO, 7)
const am = (p: PlanSession[], d: number, wo = MO) => wochenplan(p, wo).find((t) => t.d === d)

test('ein Training auf Dauer ändern lässt die anderen Zeilen in Ruhe', () => {
  const p = start(), a = ersetzeTage(p, FR, [{ am: FR, neu: { ...am(p, 4)!, min: 60 } }])
  expect([a.close.length, a.remove.length, a.rows.length]).toEqual([1, 0, 1])
  const q = anwenden(p, a)
  expect([am(q, 4)?.min, am(q, 4, NAECHSTE)?.min, am(q, 5, NAECHSTE)?.min]).toEqual([60, 60, 45])
})

test('Trainings tauschen und löschen, auch das von nächster Woche', () => {
  const p = start(), fr = am(p, 4)!, sa = am(p, 5)!
  let q = anwenden(p, tauscheTage(p, FR, null, 4, 5))
  expect([am(q, 4)?.name, am(q, 5)?.name]).toEqual([sa.name, fr.name])
  q = anwenden(q, ersetzeTage(q, FR, [{ am: NAECHSTE, neu: null }]))
  expect(wochenplan(q, NAECHSTE).map((t) => t.d)).toEqual([1, 4, 5])
  expect(wochenplan(q, MO).map((t) => t.d)).toEqual([0, 1, 4, 5])
})

test('im Urlaubsplan geändert gilt nur bis zum Ende des Urlaubs', () => {
  const bis = addDays(FR, 13)
  let q = start()
  q = anwenden(q, planFenster(q, FR, bis, dauerplan(q).map((t) => ({ ...t, min: 30 }))))
  q = anwenden(q, ersetzeTage(q, FR, [{ am: FR, neu: { ...am(q, 4)!, min: 20 } }]))
  q = anwenden(q, nimmDazu(q, FR, bis, { ...am(q, 4)!, d: 6 }))
  expect([am(q, 4)?.min, am(q, 6)?.d, am(q, 4, addDays(MO, 21))?.min, am(q, 6, addDays(MO, 21))]).toEqual([20, 6, 45, undefined])
})

test('nur diese Woche: vergangene Tage im neuen Plan erzeugen keine Zeilen', () => {
  const p = start(), a = nurDieseWoche(p, FR, wochenplan(p, MO).map((t) => (t.d === 4 ? { ...t, min: 10 } : t)))
  expect(a.rows.every((r) => r.weekday > 4)).toBe(true)
  const q = anwenden(p, a)
  expect([am(q, 4)?.min, am(q, 4, NAECHSTE)?.min]).toEqual([10, 45])
})

test('wendeAn macht dasselbe wie die Datenbank', () => {
  const p = start(), a = ersetzeTage(p, FR, [{ am: FR, neu: null }])
  expect(kurz(wochenplan(wendeAn(p, a, 'u'), NAECHSTE))).toBe(kurz(wochenplan(anwenden(p, a), NAECHSTE)))
  expect([abWann(FR, false), abWann(FR, true)]).toEqual([FR, '2026-12-26'])
})

test('zufällige Änderungen in jeder Reihenfolge: nie zwei Trainings an einem Tag', () => {
  let saat = 11
  const z = (n: number) => { saat = (saat * 1103515245 + 12345) % 2147483648; return Math.floor((saat / 2147483648) * n) }
  const gilt = (p: PlanSession[], tag: string) => p.filter((s) => s.weekday === ((new Date(`${tag}T12:00:00Z`).getUTCDay() + 6) % 7) + 1 && s.validFrom <= tag && (s.validTo === null || s.validTo >= tag))
  for (let lauf = 0; lauf < 200; lauf++) {
    let p = start(), sonder: string | null = null
    const spur: string[] = []
    for (let i = 0; i < 8; i++) {
      const ab = addDays(FR, Math.floor(i / 3)), mo = weekStart(ab), amTag = (d: number) => { const x = addDays(mo, d); return x < ab ? addDays(x, 7) : x }
      const da = (d: number) => gilt(p, amTag(d))[0], alsE = (s: PlanSession, d: number): Einheit => ({ ...s.details!, art: 'kraft', d, name: s.name, mit: [], namen: [], min: 1, dauer: 1, bloecke: [] })
      const was = z(6), d = z(7), e = z(7)
      if (was === 0) { const w = wochenplan(p, mo), v = w[z(Math.max(1, w.length))]; if (v && !w.some((t) => t.d === e)) { spur.push(`diese Woche ${v.d}->${e}`); p = anwenden(p, nurDieseWoche(p, ab, w.map((t) => (t === v ? { ...t, d: e } : t)))) } }
      else if (was === 1) { if (!da(d)) { spur.push(`neu ${d}`); p = anwenden(p, nimmDazu(p, ab, sonder, alsE(start()[0], d))) } }
      else if (was === 2) { if (da(d) && d !== e) { spur.push(`tausch ${d}<->${e}`); p = anwenden(p, tauscheTage(p, ab, sonder, d, e)) } }
      else if (was === 3) { sonder = addDays(ab, 3 + z(12)); spur.push(`bis ${sonder}`); p = anwenden(p, planFenster(p, ab, sonder, z(2) ? [] : dauerplan(p))) }
      else if (was === 4) { if (sonder) { spur.push('beenden'); p = anwenden(p, planFenster(p, ab, sonder, dauerplan(p))); sonder = null } }
      else { if (da(d)) { spur.push(`weg ${d}`); p = anwenden(p, ersetzeTage(p, ab, [{ am: amTag(d), neu: null }])) } }
      for (let k = 0; k < 40; k++) { const tag = addDays(ab, k), l = gilt(p, tag); expect(l.length, `${tag}: ${l.map((s) => `${s.name} ${s.validFrom}..${s.validTo}`).join(' + ')} nach ${spur.join(', ')}`).toBeLessThan(2) }
    }
  }
})

test('verschieben nach einer Woche mit Ausnahme verliert kein Training', () => {
  const p0 = start(), w = wochenplan(p0, MO)
  // diese Woche liegt das von Freitag auf Sonntag, danach wandert das von Montag auf Freitag
  let p = anwenden(p0, nurDieseWoche(p0, FR, w.map((t) => (t.d === 4 ? { ...t, d: 6 } : t))))
  p = anwenden(p, tauscheTage(p, FR, null, 0, 4))
  expect(wochenplan(p, NAECHSTE).map((t) => `${t.d}${t.name}`)).toEqual([`0${w[2].name}`, `1${w[1].name}`, `4${w[0].name}`, `5${w[3].name}`])
  // ein neues Training am freien Freitag verdrängt nächste Woche nichts
  let q = anwenden(p0, nurDieseWoche(p0, FR, w.map((t) => (t.d === 4 ? { ...t, d: 6 } : t))))
  q = anwenden(q, nimmDazu(q, FR, null, { ...w[0], d: 4, name: 'Klettern' }))
  expect([wochenplan(q, MO).filter((t) => t.d === 4).map((t) => t.name), wochenplan(q, NAECHSTE).filter((t) => t.d === 4).map((t) => t.name)]).toEqual([['Klettern'], [w[2].name]])
})

test('hin und zurück tauschen hinterlässt keine Reste', () => {
  const p = start(), q = anwenden(p, tauscheTage(p, FR, null, 4, 6))
  expect(tauscheTage(p, FR, null, 2, 3)).toMatchObject({ close: [], remove: [], rows: [] })
  expect(kurz(wochenplan(anwenden(q, tauscheTage(q, FR, null, 6, 4)), NAECHSTE))).toBe(kurz(wochenplan(p, NAECHSTE)))
})

test('überall ändern: normaler und vorübergehender Plan, Vergangenes bleibt, Rückgängig stellt alles wieder her', () => {
  const p = start(), urlaub = anwenden(p, planFenster(p, FR, SO, rest(wochenplan(p, MO), 4).map((t) => ({ ...t, min: 20 }))))
  const vorher: [Einheit, Einheit][] = [], a = ersetzeUeberall(urlaub, FR, (t) => { if (t.d === 0) return t; const n = { ...t, min: t.min + 1 }; vorher.push([n, t]); return n })
  const q = anwenden(urlaub, a)
  expect(wochenplan(q, MO).map((t) => t.min)).toEqual([45, 45, 21, 21])
  expect(wochenplan(q, addDays(MO, 7)).map((t) => t.min)).toEqual([45, 46, 46, 46])
  expect(dauerplan(q)).toHaveLength(4)
  const z = anwenden(q, ersetzeUeberall(q, FR, (t) => vorher.find(([n]) => gleich(n, t))?.[1] ?? t))
  for (const w of [MO, addDays(MO, 7)]) expect(kurz(wochenplan(z, w))).toBe(kurz(wochenplan(urlaub, w)))
  expect(ersetzeUeberall(p, FR, (t) => t)).toMatchObject({ close: [], remove: [], rows: [] })
})
