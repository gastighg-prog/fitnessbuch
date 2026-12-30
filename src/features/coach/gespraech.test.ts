// @vitest-environment node
import saetze from '../../../shared/training/saetze.json'
import type { PlanSession, Post } from '../../../shared/domain/types.ts'
import { ersetzeTage, ersetzeUeberall, nimmDazu, nurDieseWoche, planFenster, tauscheTage, dauerplan, wendeAn, wochenplan, type Einheit, type PlanAenderung } from '../../../shared/training/plan.ts'
import { buildPlan } from '../../../shared/training/planer.ts'
import { lerneAus } from '../../../shared/training/verstehen.ts'
import { addDays } from '../../../shared/domain/week.ts'

vi.mock('../../lib/supabase', () => ({ supabase: {} }))
import { rechne, type Meine, type PlanHandlung } from '../../lib/meine'
import { STANDARD_VORLIEBEN, type Vorlieben } from '../../lib/queries/vorlieben'
import { Gespraech } from './gespraech'

lerneAus(saetze)
const FR = '2026-12-25', MO = '2026-12-21'

/** Ein ganzer Mensch mit Plan im Speicher: was der Coach ändert, steht danach in plans */
function mensch(o: { heute?: string; fertig?: boolean; joker?: number; tage?: number[]; extra?: string[] } = {}) {
  const heute = o.heute ?? FR, tage = o.tage ?? [0, 1, 4, 5]
  let v: Vorlieben = { ...STANDARD_VORLIEBEN, fav: ['Klimmzüge', 'Bankdrücken', 'Dips'], days: tage, extra: o.extra ?? [] }, nr = 0, jokerFrei = o.joker ?? 2
  let plans: PlanSession[] = [], posts: Post[] = []
  const jokers: { id: string; userId: string; planSessionId: string; forDate: string; reason: 'pause' }[] = [], gemerkt: string[] = [], ziele: string[] = []
  const schreib = (a: PlanAenderung) => { plans = wendeAn(plans, a, 'u').map((s) => (s.id.startsWith('neu-') ? { ...s, id: `p${++nr}` } : s)); return Promise.resolve(true) }
  void schreib(planFenster([], '2026-11-30', null, buildPlan(v).map((t) => ({ ...t, mit: [] }))))
  if (o.fertig) posts = [{ id: 'x', userId: 'u', takenOn: heute, forDate: heute, planSessionId: plans.find((s) => s.weekday === 5)!.id, createdAt: `${heute}T10:00:00Z` }]
  const m = (): Meine => rechne('u', heute, plans, posts, jokers, v)
  const handlung = (): PlanHandlung => {
    const ab = m().fertig ? addDays(heute, 1) : heute
    const vor = (t: Partial<Vorlieben>) => { v = { ...v, ...t }; return Promise.resolve() }
    return {
      ab, vorlieben: vor, tage: (w) => schreib(ersetzeTage(plans, ab, w)), ueberall: (fn) => schreib(ersetzeUeberall(plans, ab, fn)), dazu: (t, ende = null) => schreib(nimmDazu(plans, ab, ende, t)), tausche: (v1, n) => schreib(tauscheTage(plans, ab, null, v1, n)), woche: (neu, von = ab) => schreib(nurDieseWoche(plans, von < ab ? von : ab, neu)),
      bisTag: async (name, bis, neu, offen = false) => { await schreib(planFenster(plans, ab, bis, neu)); await vor({ sonder: { name, bis, offen } }); return true },
      immer: async (neu, t = {}) => { await schreib(planFenster(plans, ab, null, neu)); await vor({ ...t, sonder: null }); return true },
      beenden: async () => { const bis = m().sonder?.bis; if (bis) await schreib(planFenster(plans, ab, bis, dauerplan(plans))); await vor({ sonder: null }); return true },
    }
  }
  const g = new Gespraech({
    m, handlung, protokolle: () => [], geh: (w) => ziele.push(w), gesicht: () => {}, hatFigur: () => true, merkeSatz: (s) => gemerkt.push(s), warte: () => Promise.resolve(),
    joker: () => ({
      frei: (d) => jokerFrei > 0 && (d === heute || d === addDays(heute, 1)),
      setze: (t) => { jokerFrei--; jokers.push({ id: `j${jokerFrei}`, userId: 'u', planSessionId: t.slot!.session.id, forDate: t.date, reason: 'pause' }); return Promise.resolve(true) },
      nimmWeg: (t) => { jokers.splice(jokers.findIndex((j) => j.forDate === t.date), 1); return Promise.resolve(true) },
    }),
  })
  g.start()
  const ruhe = async () => { for (let i = 0; i < 60; i++) await Promise.resolve() }
  return {
    g, m, gemerkt, ziele, ruhe, sag: async (t: string) => { void g.schreib(t); await ruhe() },
    klick: async (t: string) => { const i = g.wahl.findIndex(([x]) => x === t); if (i < 0) throw new Error(`Knopf "${t}" fehlt: ${g.wahl.map((w) => w[0]).join(', ')}`); g.waehle(i); await ruhe() },
    woche: (start = MO): Einheit[] => wochenplan(plans, start), text: () => g.log.map((e) => ('text' in e ? e.text : e.art)).join(' | '),
  }
}

test('kein Bock: 10 Minuten nur heute, nächste Woche wieder normal', async () => {
  const x = mensch()
  await x.sag('kb heute'); await x.klick('Deal, 10 Minuten')
  expect([x.woche().find((t) => t.d === 4)?.min, x.woche('2026-12-28').find((t) => t.d === 4)?.min]).toEqual([10, 45])
  await x.klick('Training starten')
  expect(x.ziele).toEqual(['training'])
})

test('montags keine Zeit mehr: neuer Plan auf Dauer, Handarbeit an anderen Tagen bleibt', async () => {
  const x = mensch()
  await x.sag('montags geht nicht mehr'); await x.klick('Mittwoch')
  expect(x.woche('2026-12-28').map((t) => t.d)).toEqual([0, 1, 4, 5]) // noch nichts geändert
  await x.klick('So übernehmen')
  expect(x.woche('2026-12-28').map((t) => t.d)).toEqual([1, 2, 4, 5])
  expect(x.m().vorlieben.days.sort()).toEqual([1, 2, 4, 5])
})

test('Knie schonen, dann wieder fit: alles wie vorher, Grund steht nirgends', async () => {
  const x = mensch(), namen = (l: Einheit[]) => l.map((t) => t.bloecke.flat().map((z) => z.name).join()).join('|'), vorher = namen(x.woche())
  await x.sag('mein knie tut weh'); await x.klick('Es zieht nur ein bisschen'); await x.klick('So übernehmen')
  expect(namen(x.woche().filter((t) => t.d === 5))).not.toContain('Kniebeugen')
  expect(x.m().sonder).toEqual({ name: 'Angepasster Plan', bis: '2026-12-31', offen: false })
  expect(JSON.stringify(x.m().vorlieben)).not.toMatch(/knie|schon/i)
  await x.sag('knie ist wieder gut'); await x.klick('Ganz normal')
  expect(namen(x.woche())).toBe(vorher)
  expect(x.m().sonder).toBeNull()
})

test('krank: Pause ohne Trainings, danach geht es weiter', async () => {
  const x = mensch()
  await x.sag('bin krank'); await x.klick('Eine Woche Pause')
  expect(x.woche().map((t) => t.d)).toEqual([0, 1])
  expect(x.woche('2026-12-28').map((t) => t.d)).toEqual([4, 5])
  expect(x.woche('2027-01-04').map((t) => t.d)).toEqual([0, 1, 4, 5])
  expect(x.text()).toContain('Weiter geht es am 1. Januar.')
})

test('ohne Joker sagt er das, statt so zu tun', async () => {
  const x = mensch({ joker: 0 })
  await x.sag('kein bock'); await x.klick('Heute wirklich nicht')
  expect(x.text()).toContain('Deine Joker für diesen Monat sind weg')
  expect(x.m().jetzt.stand).toBe('offen')
})

test('verpasstes Training wird in derselben Woche nachgeholt', async () => {
  const x = mensch()
  await x.sag('verschieb montag auf sonntag')
  expect(x.woche().map((t) => t.d)).toEqual([1, 4, 5, 6])
  expect(x.woche('2026-12-28').map((t) => t.d)).toEqual([0, 1, 4, 5])
  expect(x.m().tage[0].stand).toBe('pause')
})

test('heute schon trainiert: Änderungen fassen heute nicht an', async () => {
  const x = mensch({ fertig: true })
  await x.sag('ab jetzt nur noch 30 min pro training'); await x.klick('So übernehmen')
  expect(x.m().fertig).toBe(true)
  expect(x.woche('2026-12-28').every((t) => t.min <= 33)).toBe(true)
})

test('unbekannte Sätze werden gemerkt, alles was nach Gesundheit oder Kontaktdaten klingt nicht', async () => {
  const x = mensch()
  for (const t of ['xqz blubb wuff', 'mein blutzucker blubb', 'ruf mich an 01701234567', 'schreib mir a@b.de']) await x.sag(t)
  expect(x.gemerkt).toEqual(['xqz blubb wuff'])
})

test('hundert Gespräche mit zufälligen Knöpfen: nie eine Sackgasse, der Plan bleibt heil', async () => {
  let saat = 7
  const zufall = (n: number) => { saat = (saat * 1103515245 + 12345) % 2147483648; return Math.floor((saat / 2147483648) * n) }
  const alle = Object.values(saetze as Record<string, string[]>).flat()
  for (let i = 0; i < 100; i++) {
    const x = mensch({ heute: addDays(MO, zufall(7)), joker: zufall(3), extra: i % 3 ? [] : ['Laufen'], tage: [[0, 1, 4, 5], [2], [0, 2, 4], [0, 1, 2, 3, 4, 5, 6]][i % 4] })
    if (zufall(2)) await x.sag(alle[zufall(alle.length)])
    for (let k = 0; k < 9; k++) {
      if (x.ziele.length) break
      const w = x.g.wahl
      if (!w.length) throw new Error(`Sackgasse nach: ${x.text().slice(-300)}`)
      const t = w[zufall(w.length)][0]
      if (/anrufen|Kummer|Telefon/.test(t)) break
      await x.klick(t)
    }
    for (const start of [MO, '2026-12-28', '2027-02-01']) {
      const tage = x.woche(start).map((t) => t.d)
      expect(new Set(tage).size, `doppelte Tage nach ${x.text().slice(-400)}`).toBe(tage.length)
    }
  }
})
