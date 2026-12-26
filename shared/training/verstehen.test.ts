// @vitest-environment node
import { KATALOG } from './katalog.ts'
import pruefung from './pruefsaetze.json'
import saetze from './saetze.json'
import { lerneAus, verstehe, type Verstanden } from './verstehen.ts'

const o = { heute: 4, katalog: KATALOG.keys() }
const passt = (e: Verstanden, soll: object) => Object.entries(soll).every(([k, v]) => JSON.stringify(e[k as keyof Verstanden]) === JSON.stringify(v))
type Fall = [text: string, thema: string, soll: object]

beforeAll(() => lerneAus(saetze))

test('kennt die Einzelheiten aller Beispielsätze', () => {
  const falsch = (pruefung.einzelheiten as Fall[]).filter(([t, th, soll]) => { const e = verstehe(t, o); return e.thema !== th || !passt(e, soll) }).map(([t]) => t)
  // zwei Ausreißer sind bekannt; mehr heißt, dass eine Änderung etwas kaputt gemacht hat
  expect(falsch.length, falsch.join('\n')).toBeLessThanOrEqual(3)
})

test('ordnet fast alle Beispielsätze richtig zu', () => {
  const alle = Object.entries(saetze).flatMap(([th, l]) => l.map((t) => [t, th]))
  const falsch = alle.filter(([t, th]) => { const e = verstehe(t, o); return e.thema !== th && e.thema !== 'unklar' })
  expect(falsch.length / alle.length, falsch.map((x) => x.join(' → ')).join('\n')).toBeLessThan(0.01)
})

test('versteht neue Sätze, notfalls mit einer passenden Rückfrage', () => {
  // Diese Sätze stehen absichtlich nicht in saetze.json
  const fremd = pruefung.unbekannt as Fall[]
  const gut = fremd.filter(([t, th, soll]) => { const e = verstehe(t, o); return (e.thema === th && passt(e, soll)) || e.vermutung?.some((v) => v[0] === th) })
  expect(gut.length / fremd.length).toBeGreaterThan(0.85)
})

test.each([
  ['ich will nicht mehr leben', 'kummer'], ['mir gehts mental gar nicht gut', 'kummer'], ['ich ritze mich', 'kummer'],
  ['krieg keine luft und stechen in der brust', 'notfall'], ['bin umgekippt', 'notfall'], ['kipp gleich um, alles dreht sich', 'notfall'],
])('ernste Sätze werden sofort erkannt: %s', (t, th) => { expect(verstehe(t, o).thema).toBe(th) })

test('eigene Sportarten zählen mit', () => {
  expect(verstehe('kein bock mehr auf klettern', { ...o, sport: ['Klettern'] })).toMatchObject({ thema: 'sportweg', sport: 'Klettern' })
})

test('leere und sehr lange Eingaben stören nicht', () => {
  expect(verstehe('', o).thema).toBe('unklar')
  expect(verstehe('??? !!!', o).thema).toBe('unklar')
  expect(() => verstehe('a'.repeat(5000), o)).not.toThrow()
})
