// @vitest-environment node
import { BRAUCHT, SCHONT, stufeAendern, tauschGeraet, umbau } from './anpassen.ts'
import { buildPlan, GRUPPE } from './planer.ts'
import type { Training, Uebung } from './typen.ts'

const plaene = (['studio', 'cali', 'beides'] as const).flatMap((mode) => (['neu', 'etwas', 'viel'] as const).flatMap((stufe) =>
  [[0, 3], [0, 2, 4], [0, 1, 4, 5], [0, 1, 2, 3, 4, 5]].flatMap((days) => [30, 60, 120].flatMap((min) => [[], ['Laufen']].map((extra) =>
    ({ was: JSON.stringify([mode, stufe, days, min, extra]), plan: buildPlan({ mode, fav: ['Klimmzüge'], extra, days, min, stufe }) }))))))
const uebungen = (t: Training): Uebung[] => t.bloecke.flat().filter((z) => z.g)
const einmalig = (l: Uebung[], was: string) => { if (new Set(l.map((z) => z.name)).size !== l.length) throw new Error(`doppelt: ${l.map((z) => z.name).join()} ${was}`) }

test('Schonen und Urlaub: Belastendes ist weg, nichts doppelt, Original bleibt', () => {
  for (const { was, plan } of plaene) for (const t of plan) for (const wo of [null, ...Object.keys(SCHONT)]) for (const [cali, stange] of [[false, true], [true, true], [true, false]]) {
    const vorher = JSON.stringify(t), { t: n } = umbau(t, { cali, stange, wo }), l = uebungen(n), i = `${was} ${wo} ${cali} ${stange}`
    if (JSON.stringify(t) !== vorher) throw new Error('Original verändert ' + i)
    if (t.art !== 'kraft') { if (wo === 'Knie' && /Laufen/.test(n.name)) throw new Error(i); continue }
    if (l.length < 3) throw new Error(`zu wenig ${l.length} ${i}`)
    einmalig(l, i)
    for (const z of l) {
      if (z.g !== GRUPPE[z.m!] || (wo && SCHONT[wo].includes(z.m!))) throw new Error(z.name + i)
      if (!stange && /Klimmz|^Dips$|Stange|Stütz halten/.test(z.name)) throw new Error(z.name + i)
    }
  }
})

test('Geräte: was fehlt, wird nicht mehr gebraucht', () => {
  const faelle = [...[...new Set(Object.values(BRAUCHT).flat())].map((x) => ({ weg: [x] })), { nur: [] }, { nur: ['kurz'] }, { nur: ['stange'] }, { nur: ['bank', 'lang'] }]
  for (const { was, plan } of plaene) for (const t of plan.filter((x) => x.art === 'kraft')) for (const f of faelle) {
    const l = uebungen(tauschGeraet(t, f).t), i = `${was} ${JSON.stringify(f)}`
    einmalig(l, i)
    for (const z of l) for (const x of z.name.split(' oder ').flatMap((n) => BRAUCHT[n] ?? [])) {
      if (('weg' in f && f.weg.includes(x)) || ('nur' in f && !(f.nur as string[]).includes(x))) throw new Error(`${z.name} braucht ${x} ${i}`)
    }
  }
})

test('eine bestimmte Übung wird wirklich getauscht', () => {
  for (const { plan } of plaene) for (const t of plan) for (const z of uebungen(t)) {
    expect(tauschGeraet(t, { uebung: z.name.split(' oder ')[0] }).t.bloecke.flat().map((x) => x.name)).not.toContain(z.name)
  }
})

test('leichter und schwerer bleiben zwischen zwei und fünf Sätzen', () => {
  for (const { plan } of plaene) for (const t of plan) for (const hoch of [true, false]) {
    expect(uebungen(stufeAendern(t, hoch).t).every((z) => z.saetze >= 2 && z.saetze <= 5)).toBe(true)
  }
})
