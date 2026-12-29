// @vitest-environment node
import { addDays } from '../domain/week.ts'
import { umbau } from './anpassen.ts'
import { fuerTag, passend, planFuer, REZEPT } from './event.ts'
import { festeVon, hinweis, MUSKELN } from './planer.ts'
import type { EventArt, Fest, Ort, PlanWunsch, Stufe, Ziel } from './typen.ts'

const MO = '2026-12-28'
const sport = (name: string, ...tage: number[]): Fest[] => tage.map((d) => ({ name, d, min: 90 }))
const wunsch = (teil: Partial<PlanWunsch>): PlanWunsch => ({ mode: 'studio', fav: [], extra: [], days: [0, 5], min: 60, stufe: 'etwas', ...teil })
const event = (art: EventArt): Ziel => ({ art: 'event', event: { art, name: '', am: addDays(MO, 90), seit: MO, kann: 45, sport: 'Tennis' } })
const ZIELE: (Ziel | undefined)[] = [undefined, { art: 'kraft' }, { art: 'fit' }, ...(Object.keys(REZEPT) as EventArt[]).map(event)]

test('fester Sport bleibt an seinem Tag, der Plan füllt nur die anderen', () => {
  for (const ziel of ZIELE) for (const mode of ['studio', 'cali', 'ohne'] as Ort[]) for (const stufe of ['neu', 'viel'] as Stufe[]) for (const extra of [[], ['Laufen'], ['Fußball']])
    for (const fest of [sport('Tennis', 1), sport('Fußball', 1, 3), [...sport('Boxen', 0, 2, 4), ...sport('Mein Ding', 6)], sport('Schwimmen', 0, 1, 2, 3, 4, 5)]) for (const days of [[], [2], [0, 5], [1, 3, 5, 6], [0, 1, 2, 3, 4, 5, 6]]) {
      const plan = planFuer(wunsch({ ziel, mode, stufe, extra, days, fest }), MO), was = JSON.stringify([ziel?.event?.art ?? ziel?.art, mode, stufe, extra, days, fest.map((f) => f.name + f.d)])
      const alle = [...new Set([...days, ...fest.map((f) => f.d)])].sort()
      if (plan.map((t) => t.d).join() !== alle.join()) throw new Error('Tage ' + was)
      if (JSON.stringify(festeVon(plan)) !== JSON.stringify([...fest].sort((a, b) => a.d - b.d))) throw new Error('Sport verändert ' + was)
      if (/undefined|null|NaN/.test(JSON.stringify(plan)) || plan.some((t) => !t.bloecke.length)) throw new Error('Lücke ' + was)
      if (alle.length === 7 && !plan.some((t) => t.art === 'locker')) throw new Error('kein ruhiger Tag ' + was)
      if (plan.some((t) => !t.fest && t.art === 'extra' && fest.some((f) => f.name === t.name) && t.name === 'Fußball')) throw new Error('doppelt ' + was)
    }
})

test('schwere Beine liegen nicht neben dem Fußball, wenn es anders geht', () => {
  const plan = planFuer(wunsch({ days: [2, 5], fest: sport('Fußball', 1, 3) }), MO), beine = plan.filter((t) => !t.fest && t.namen.some((n) => MUSKELN[n]?.includes('beine')))
  expect(plan.map((t) => t.name)).toEqual(['Fußball', 'Oberkörper', 'Fußball', 'Unterkörper'])
  expect(beine.map((t) => t.d)).toEqual([5])
  // auch bei drei Tagen kommt zwischen zwei Tennistagen der Oberkörper dran
  expect(planFuer(wunsch({ days: [0, 2, 4], fest: sport('Tennis', 1, 3) }), MO)[2].name).toBe('Oberkörper')
})

test('eigener Sport zählt als Ausdauer: wer fitter werden will, bekommt dafür Kraft', () => {
  const kraft = (fest: Fest[]) => planFuer(wunsch({ ziel: { art: 'fit' }, days: [0, 2, 4, 6].filter((d) => !fest.some((f) => f.d === d)).slice(0, 4 - fest.length), fest }), MO).filter((t) => t.art === 'kraft').length
  expect([kraft([]), kraft(sport('Tennis', 1, 3))]).toEqual([2, 2])
})

test('Turnier: das Training im Verein ist das Spiel, dazu kommen Sprints und Kraft', () => {
  const ziel = event('sport'), plan = planFuer(wunsch({ ziel, days: [0, 5], fest: sport('Tennis', 1, 3) }), MO)
  expect(plan.filter((t) => t.name === 'Tennis')).toHaveLength(2)
  expect(plan.filter((t) => !t.fest).map((t) => t.name).sort()).toEqual(['Ganzkörper', 'Sprints und Sprünge'])
  expect([passend(ziel.event!, sport('Tennis', 1, 3)), passend(event('marathon').event!, sport('Tennis', 1)), passend(event('tri').event!, sport('Schwimmen', 1))]).toEqual([2, 0, 1])
})

test('am Tag des Events steht das Event, eine Woche später geht der Verein weiter', () => {
  const ziel = event('halb'), am = ziel.event!.am, d = 5, t = planFuer(wunsch({ ziel, days: [0], fest: sport('Fußball', d) }), MO).find((x) => x.fest)!
  expect(fuerTag(t, am).name).toBe('Halbmarathon')
  expect(fuerTag(t, addDays(am, 3)).name).toBe('Erholen')
  expect(fuerTag(t, addDays(am, 10))).toMatchObject({ name: 'Fußball', min: 90 })
})

test('Verletzung: auch der eigene Sport macht Pause', () => {
  const t = planFuer(wunsch({ fest: sport('Tennis', 1) }), MO).find((x) => x.fest)!
  expect([umbau(t, { wo: 'Schulter' }).t.name, umbau(t, { wo: 'Rücken' }).t.name, umbau(t, { wo: 'Knie' }).t.name, umbau(t, { cali: true }).t.name]).toEqual(['Radfahren', 'Radfahren', 'Schwimmen', 'Tennis'])
})

test('nur der eigene Sport: der Rat redet nicht von Muskelgruppen', () => {
  const w = wunsch({ days: [], fest: sport('Tennis', 1, 3) })
  expect(hinweis(w, planFuer(w, MO))).toBe('ohne')
})
