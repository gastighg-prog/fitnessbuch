import { EVENT_NAMEN, fuerTag, NAMEN, schritte } from '../../shared/training/event.ts'
import { MNAME, UEBUNG } from '../../shared/training/bewegung.ts'
import { KATALOG } from '../../shared/training/katalog.ts'
import { kniff } from '../../shared/training/leichter.ts'
import { AUSWAHL, buildPlan, EXTRAS, MUSKELN } from '../../shared/training/planer.ts'
import type { BauArt, Ort, Stufe, Training } from '../../shared/training/typen.ts'
import { SPORTARTEN } from '../features/auth/ZielFragen'
import { erklaerung } from './datenschutz'
import { de } from './de'
import * as en from './en'
import * as es from './es'
import * as fr from './fr'
import { meldungen } from './mitteilungen'
import * as pt from './pt'
import { regeln } from './regeln'
import { gewaehlt } from './sprache'
import { inSprache, WOERTER } from './woerter'

const PAKETE = { en, es, fr, pt }
const jede = describe.each(Object.keys(PAKETE) as (keyof typeof PAKETE)[])

/** Alles Deutsche, was der Plan erzeugen und die App anzeigen kann. */
function ausDemPlan(): Set<string> {
  const plaene: Training[] = []
  for (const mode of ['studio', 'cali', 'beides', 'ohne'] as Ort[]) for (const stufe of ['neu', 'etwas', 'viel'] as Stufe[]) for (const min of [30, 60, 120, 180]) for (const n of [1, 2, 3, 4, 5, 6, 7]) {
    const fav = Object.keys(AUSWAHL[mode])
    for (let i = 0; i < Math.max(1, fav.length); i += 3) plaene.push(...buildPlan({ mode, stufe, min, fav: fav.slice(i, i + 3), extra: mode === 'ohne' ? EXTRAS.slice(0, 2) : [], days: [0, 1, 2, 3, 4, 5, 6].slice(0, n) }))
  }
  for (const art of Object.keys(NAMEN) as BauArt[]) for (const dauer of [30, 45, 60, 95, 200]) for (const x of [{}, { gehen: true }, { cali: true }, { nr: 1 }, { hindernis: true }]) plaene.push({ d: 0, name: NAMEN[art], namen: [], art: 'extra', min: dauer, dauer, bloecke: schritte({ art, ...x }, dauer) })
  const event = { am: '2026-12-30', name: 'Marathon' }
  for (const tag of ['2026-12-29', '2026-12-30', '2026-12-31']) plaene.push(fuerTag({ ...plaene[0], event }, tag))
  return new Set([
    ...plaene.flatMap((t) => [t.name, ...t.bloecke.flat().flatMap((z) => [z.name, z.wdh, z.tipp ?? ''])]),
    ...KATALOG.keys(), ...[...KATALOG.keys()].map(kniff), ...Object.keys(UEBUNG), ...Object.values(MNAME), ...Object.keys(MUSKELN), ...EXTRAS, ...SPORTARTEN, ...Object.values(EVENT_NAMEN), ...Object.values(NAMEN), 'Hyrox-Zirkel', 'Kraft-Zirkel',
  ])
}
// heißt überall gleich
const GLEICH = new Set(['Push', 'Pull', 'Yoga', 'Superman', 'Burpees', 'Wall Balls', 'Sprints', 'Hyrox', 'Ironman', 'Ironman 70.3'])

test('jeder Name, jede Dauer und jeder Tipp aus dem Plan ist übersetzt', () => {
  const fehlt = [...ausDemPlan()].filter((s) => s && !WOERTER[s] && !s.split(' oder ').every((x) => WOERTER[x] || GLEICH.has(x)) && !/^[\d–× ]+( (Min|Sek)\.| Meter)?$/.test(s))
  expect(fehlt).toEqual([])
})

test('Dauer, Auswahl mit "oder" und Selbstgetipptes', () => {
  expect(['1 Std. 30 Min.', '6 × 2 Min.', '30 Sek.', '25 Meter', '8–12', 'Dips oder Liegestütze', 'Mein Ding'].map((s) => inSprache(s, 'es'))).toEqual(['1 h 30 min', '6 × 2 min', '30 s', '25 m', '8–12', 'Fondos o Flexiones', 'Mein Ding'])
  expect(inSprache('Beine', 'de')).toBe('Beine')
})

jede('%s', (s) => {
  test('jede Übung hat drei Schritte und einen Fehler', () => {
    expect(Object.keys(PAKETE[s].uebungen).sort()).toEqual(Object.keys(UEBUNG).sort())
    for (const [n, x] of Object.entries(PAKETE[s].uebungen)) expect(x.split('|').filter(Boolean), n).toHaveLength(4)
  })

  test.each([['Datenschutz', PAKETE[s].erklaerung, erklaerung], ['Nutzungsregeln', PAKETE[s].regeln, regeln]] as const)('%s: gleich viele Abschnitte und Absätze wie auf Deutsch, gleiche Fristen und Adresse', (_, e, erklaerung) => {
    const zahlen = (t: string) => (t.replace(/(art|Art|DSGVO)[^)]*\)/g, '').match(/\d+|app\.proof\.support@gmail\.com/g) ?? []).sort()
    expect(e.teile.map((t) => t.text.length)).toEqual(erklaerung.teile.map((t) => t.text.length))
    e.teile.forEach((t, i) => t.text.forEach((p, k) => expect(zahlen(p), p).toEqual(zahlen(erklaerung.teile[i].text[k]))))
  })

  // jeder eingesetzte Name und jede Zahl muss auch in der Übersetzung ankommen
  test('kein Text ist leer, keiner verliert, was eingesetzt wird', () => {
    const lauf = (a: unknown, b: unknown, weg: string) => {
      if (typeof a === 'string') return expect((b as string).trim(), weg).not.toBe('')
      if (typeof a === 'function') {
        for (const zahl of [1, 2, 7]) {
          const args = Array.from({ length: a.length }, (_, i) => ['Xaver', 'Yolo'][i] && (i % 2 ? 'Yolo' : 'Xaver'))
          for (const arg of [args, args.map((x, i) => (i === 0 ? zahl : x)), args.map((x, i) => (i === 1 ? zahl : x)), args.map(() => zahl)]) {
            const ruf = (f: unknown) => { try { return String((f as (...x: unknown[]) => string)(...arg)).toLowerCase() } catch { return null } } // eine Zahl, wo ein Wochentag hingehört
            const d = ruf(a), u = ruf(b)
            if (d === null || u === null) { expect(arg, weg).not.toEqual(args); continue }
            for (const x of ['xaver', 'yolo', '7']) expect(u.includes(x), `${weg}: ${d} → ${u}`).toBe(d.includes(x))
          }
        }
        return
      }
      for (const k of Object.keys(a as object)) lauf((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${weg}.${k}`)
    }
    lauf(de, PAKETE[s].texte, s)
    lauf(meldungen.de, meldungen[s], `${s}.meldungen`)
  })
})

test('Sprache: selbst gewählt vor Handy, unbekannte werden Englisch', () => {
  const handy = (...l: string[]) => vi.spyOn(navigator, 'languages', 'get').mockReturnValue(l)
  handy('tr-TR', 'pt-BR', 'en'); expect(gewaehlt()).toBe('pt')
  handy('tr-TR'); expect(gewaehlt()).toBe('en')
  localStorage.setItem('proof.sprache', 'fr'); expect(gewaehlt()).toBe('fr')
  localStorage.setItem('proof.sprache', 'xx'); handy('de-AT'); expect(gewaehlt()).toBe('de')
  localStorage.removeItem('proof.sprache')
  vi.restoreAllMocks()
})
