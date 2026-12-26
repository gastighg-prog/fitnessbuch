// @vitest-environment node
import { addDays, weekStart } from '../domain/week.ts'
import { etappeAm, etappen, eventPlan, fuerTag, laengen, mitDauer, planFuer, pruefe, REZEPT, tageBis } from './event.ts'
import { buildPlan } from './planer.ts'
import type { EventArt, EventZiel, Ort, PlanWunsch, Stufe } from './typen.ts'

const MO = '2026-12-28', ARTEN = Object.keys(REZEPT) as EventArt[]
const event = (art: EventArt, wochen: number, teil: Partial<EventZiel> = {}): EventZiel => ({ art, name: '', am: addDays(MO, wochen * 7 + 6), seit: MO, kann: 45, ...teil })
const wunsch = (e: EventZiel, teil: Partial<PlanWunsch> = {}): PlanWunsch => ({ mode: 'beides', fav: [], extra: [], days: [1, 3, 5, 6], min: 60, stufe: 'etwas', ziel: { art: 'event', event: e }, ...teil })

test('Etappen füllen die Zeit bis zum Event lückenlos, am Ende wird es lockerer', () => {
  for (const art of ARTEN) for (let w = 0; w < 45; w++) {
    const e = event(art, w), l = etappen(e)
    expect(l.reduce((a, x) => a + x.wochen, 0), `${art} ${w}`).toBe(w + 1)
    l.reduce((ab, x) => { expect(x.ab).toBe(ab); return addDays(ab, x.wochen * 7) }, MO)
    expect(l.at(-1)!.phase).toBe('locker')
    for (const x of l.slice(0, -1)) if (l.length > 2) expect(x.wochen, `${art} ${w}`).toBeLessThanOrEqual(6)
  }
  const e = event('marathon', 19)
  expect(etappen(e).map((x) => x.phase)).toEqual(['grundlage', 'grundlage', 'aufbau', 'spitze', 'locker'].slice(-etappen(e).length))
  expect(etappeAm(e, MO)).toBe(0)
  expect(etappeAm(e, e.am)).toBe(etappen(e).length - 1)
  expect(etappeAm(e, addDays(e.am, 60))).toBe(etappen(e).length - 1)
})

test('keine lange Einheit springt um mehr als zehn Prozent über die längste davor', () => {
  for (const art of ARTEN) for (const sport of ['lauf', 'rad', 'schwimm'] as const) for (const kann of [0, 10, 30, 60, 120, 300]) for (const w of [0, 1, 3, 8, 16, 30, 44]) {
    const l = laengen(event(art, w, { kann }), sport), ziel = REZEPT[art].lang[sport] ?? 60
    expect(l).toHaveLength(w + 1)
    l.reduce((hoch, x) => { expect(x, `${art} ${sport} ${kann} ${w}: ${l}`).toBeLessThanOrEqual(Math.max(hoch * 1.1, hoch + 3)); return Math.max(hoch, x) }, l[0])
    expect(Math.max(...l)).toBeLessThanOrEqual(ziel)
    if (w > 5) expect(l.at(-1)!).toBeLessThan(Math.max(...l) * 0.65 + 5)
  }
})

test('jeder Plan hat genau die gewählten Tage und keine Lücken', () => {
  for (const art of ARTEN) for (const mode of ['studio', 'cali', 'ohne'] as Ort[]) for (const stufe of ['neu', 'viel'] as Stufe[]) for (const days of [[2], [0, 3], [1, 3, 5], [0, 1, 3, 5, 6], [0, 1, 2, 3, 4, 5, 6]]) {
    const e = event(art, 15, { kann: stufe === 'neu' ? 10 : 60, sport: 'Fußball', fokus: 'beides' })
    for (const x of etappen(e)) {
      const plan = eventPlan(wunsch(e, { mode, stufe, days, fav: mode === 'studio' ? ['Kreuzheben'] : [] }), x.ab), was = JSON.stringify([art, mode, stufe, days, x.phase])
      expect(plan.map((t) => t.d), was).toEqual(days)
      if (/undefined|null|NaN/.test(JSON.stringify(plan))) throw new Error('Lücke ' + was)
      expect(plan.every((t) => t.min >= 15 && t.bloecke.length > 0), was).toBe(true)
      expect(plan.filter((t) => t.art === 'kraft').length, was).toBeLessThanOrEqual(mode === 'ohne' ? 0 : 2)
      if (days.length === 7) expect(plan.some((t) => t.art === 'locker'), 'ruhiger Tag ' + was).toBe(true)
    }
  }
})

test('Marathon heißt mehr laufen als Gewichte heben, das Lange liegt am Wochenende', () => {
  const plan = eventPlan(wunsch(event('marathon', 20)), MO), laufen = plan.filter((t) => t.namen.includes('Laufen'))
  expect(laufen).toHaveLength(3)
  expect(plan.filter((t) => t.art === 'kraft')).toHaveLength(1)
  expect(plan.find((t) => t.name === 'Langer Lauf')!.d).toBeGreaterThan(4)
})

test('am großen Tag steht das Event, davor nur Leichtes, danach Erholung', () => {
  const e = event('halb', 12, { name: 'Stadtlauf' }), plan = eventPlan(wunsch(e, { days: [0, 1, 2, 3, 4, 5, 6] }), weekStart(e.am))
  const am = (tag: string) => fuerTag(plan.find((t) => t.d === (new Date(tag + 'T00:00:00Z').getUTCDay() + 6) % 7)!, tag)
  expect(am(e.am)).toMatchObject({ name: 'Stadtlauf' })
  expect(am(addDays(e.am, -1)).min).toBeLessThanOrEqual(30)
  expect(am(addDays(e.am, -2)).min).toBeLessThanOrEqual(30)
  expect(am(addDays(e.am, 1))).toMatchObject({ name: 'Erholen', min: 20 })
  expect(tageBis(e, MO)).toBe(90)
})

test('die Dauer wächst jede Woche von selbst, auch die Schritte stimmen', () => {
  const lang = eventPlan(wunsch(event('marathon', 20, { kann: 60 })), MO).find((t) => t.name === 'Langer Lauf')!
  const w = [0, 1, 2, 3].map((i) => fuerTag(lang, addDays(MO, i * 7 + lang.d)))
  expect(w[1].min).toBeGreaterThan(w[0].min)
  expect(w[3].min).toBeLessThan(w[2].min) // ruhige Woche
  expect(w[1].bloecke[0][0].wdh).toBe(`${w[1].min} Min.`)
  // nach der Etappe, solange die nächste nicht begonnen ist: nicht mehr als bisher
  expect(fuerTag(lang, addDays(MO, 70)).min).toBe(Math.max(...w.map((t) => t.min)))
  expect(mitDauer(lang, 35)).toMatchObject({ min: 35, bloecke: [[{ wdh: '35 Min.' }]] })
})

test('ehrliche Antwort, ob die Zeit reicht', () => {
  expect(pruefe(event('marathon', 24, { kann: 60 }), 4)).toEqual({ zeit: 'gut', tage: true })
  expect(pruefe(event('marathon', 5, { kann: 20 })).zeit).toBe('kurz')
  expect(pruefe(event('lauf5', 8, { kann: 20 }), 1)).toEqual({ zeit: 'gut', tage: false })
})

test('Ziele ohne Event: stärker heißt schwerer, fitter heißt mehr Ausdauer', () => {
  const w: PlanWunsch = { mode: 'studio', fav: [], extra: [], days: [0, 2, 4, 5], min: 60, stufe: 'viel' }
  const erste = (ziel?: PlanWunsch['ziel']) => planFuer({ ...w, ziel }, MO).find((t) => t.art === 'kraft')!.bloecke[0][0].wdh
  expect(erste({ art: 'muskeln' })).toBe('5–8')
  expect(erste({ art: 'kraft' })).toBe('3–5')
  const fit = planFuer({ ...w, ziel: { art: 'fit' } }, MO)
  expect(fit.filter((t) => t.art === 'extra')).toHaveLength(2)
  expect(planFuer({ ...w, ziel: { art: 'muskeln' } }, MO)).toEqual(buildPlan(w))
})
