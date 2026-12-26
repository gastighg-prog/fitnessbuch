// @vitest-environment node
import { ausschnitt, BEWEGUNG, figurBild, MNAME, UEBUNG } from './bewegung.ts'
import { KATALOG } from './katalog.ts'

test('jede Übung aus dem Katalog hat Figur, Muskeln und drei Schritte', () => {
  for (const n of KATALOG.keys()) {
    const u = UEBUNG[n]
    expect(u, n).toBeDefined()
    expect(BEWEGUNG[u.b], n).toBeDefined()
    expect(u.s, n).toHaveLength(3)
    expect(u.m.every((m) => MNAME[m]), n).toBe(true)
  }
})

test('jede Haltung lässt sich zeichnen und bleibt über dem Boden', () => {
  for (const n of Object.keys(UEBUNG)) {
    for (const t of [0, 0.3, 0.5, 0.8, 1]) {
      const bild = figurBild(n, t)
      expect(bild, n).not.toMatch(/NaN|undefined|Infinity/)
      for (const [, d] of bild.matchAll(/ d="([^"]+)"/g)) for (const [, y] of d.matchAll(/-?[\d.]+ (-?[\d.]+)/g)) expect(Number(y), `${n} bei ${t}`).toBeLessThan(180)
    }
    const [, , b, h] = ausschnitt(n)
    expect(b).toBeGreaterThan(40)
    expect(h).toBeGreaterThan(20)
  }
})
