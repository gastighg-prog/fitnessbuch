// @vitest-environment node
import { UEBUNG } from './bewegung.ts'
import { flach } from './bearbeiten.ts'
import { KATALOG } from './katalog.ts'
import { erleichtere, kniff, leichtere } from './leichter.ts'
import { buildPlan } from './planer.ts'
import type { PlanWunsch } from './typen.ts'

const v: PlanWunsch = { mode: 'beides', fav: ['Klimmzüge', 'Dips'], extra: [], days: [0, 2, 4], min: 60, stufe: 'etwas' }

test('jede Übung hat einen Kniff, jede leichtere gibt es wirklich und mit Bild', () => {
  for (const n of KATALOG.keys()) {
    expect(kniff(n), n).toBeTruthy()
    for (const x of leichtere(n, false)) expect(KATALOG.has(x) && x in UEBUNG && x !== n, `${n} → ${x}`).toBe(true)
  }
  for (const n of ['Klimmzüge', 'Dips', 'Liegestütze', 'Pistol Squats', 'Kniebeugen', 'Bankdrücken', 'Kreuzheben', 'Nordic Curls', 'Beinheben']) expect(leichtere(n, false).length, n).toBeGreaterThan(0)
  // auch ohne Studio kommt niemand bei Klimmzügen, Dips oder Liegestützen nicht weiter
  for (const n of ['Klimmzüge', 'Dips', 'Liegestütze', 'Pike Push-ups', 'Rudern an der Stange', 'Pistol Squats']) expect(leichtere(n, true).length, n).toBeGreaterThan(0)
})

test('leichter führt nie im Kreis zurück zur schwereren', () => {
  const unter = (n: string, weg: string[]): void => { for (const x of leichtere(n, false)) { if (weg.includes(x)) throw new Error([...weg, x].join(' → ')); unter(x, [...weg, x]) } }
  for (const n of KATALOG.keys()) unter(n, [n])
})

test('ohne Studio keine Maschinen, nichts doppelt', () => {
  expect(leichtere('Klimmzüge', false)).toEqual(['Negative Klimmzüge', 'Latzug', 'Rudern mit gebeugten Knien'])
  expect(leichtere('Klimmzüge', true)).toEqual(['Negative Klimmzüge', 'Rudern mit gebeugten Knien', 'An der Stange hängen'])
  expect(leichtere('Klimmzüge', false, ['Latzug'])).not.toContain('Latzug')
})

test('Tausch im Training: gleiche Zahl an Sätzen, der Rest bleibt; steht die leichtere schon da, kommt eine andere', () => {
  for (const t of buildPlan(v)) {
    const alt = flach(t), k = alt.find((z) => z.name.includes('Klimmzüge')), n = erleichtere(t, 'Klimmzüge', 'Latzug', v), jetzt = flach(n)
    if (!k) { expect(n).toBe(t); continue }
    expect(jetzt).toHaveLength(alt.length)
    expect(jetzt.find((z) => z.name === 'Latzug')).toMatchObject({ saetze: k.saetze, g: 'pull', m: 'pv' })
    expect(jetzt.some((z) => z.name.includes('Klimmzüge'))).toBe(false)
    expect(new Set(jetzt.map((z) => z.name)).size).toBe(jetzt.length)
    const mit = { ...t, bloecke: [...t.bloecke, [{ ...k, name: 'Latzug' }]] }
    expect(flach(erleichtere(mit, 'Klimmzüge', 'Latzug', v)).map((z) => z.name)).toContain('Negative Klimmzüge')
  }
})
