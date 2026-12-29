import type { LocalDate } from '../domain/types.ts'
import { addDays, weekStart, weekdayOf } from '../domain/week.ts'
import { buildPlan } from './planer.ts'
import type { Bau, BauArt, EventArt, EventZiel, Fest, PlanWunsch, Stufe, Training, Uebung } from './typen.ts'

/* ---------- Plan für ein Event ----------
   Grundlage (recherchiert am 26.12.2026):
   - eine einzelne Einheit nie mehr als 10 % länger als die längste der letzten Wochen, sonst steigt das Verletzungsrisiko (Garmin-RUNSAFE, 5205 Läufer, BJSM 2025)
   - vor dem Event ein bis drei Wochen mit 40 bis 60 % weniger Umfang, Tempo und Zahl der Tage bleiben (Bosquet 2007, PLOS ONE 2023)
   - Kraft bleibt drin, macht Läufer sparsamer (Llanos-Lagos 2024), aber höchstens zweimal und nie direkt vor der langen Einheit
   - längste Einheiten wie in Plänen für Einsteiger: Marathon knapp 3 Stunden, Ironman 5:30 Rad und 2:30 Lauf
   Es wird nach Zeit trainiert, nicht nach Kilometern: das passt für jedes Tempo. */

type Sportart = 'lauf' | 'rad' | 'schwimm'
interface Rezept {
  /** Wochen, in denen es vor dem Event lockerer wird, die Eventwoche zählt mit */
  taper: number
  /** längste Einheit in Minuten */
  lang: Partial<Record<Sportart, number>>
  /** so viele Wochen Vorlauf sind sinnvoll, so viele Tage pro Woche nötig */
  wochen: number
  tage: number
  /** üblicher Mindestalter-Wert der Veranstalter */
  ab?: number
}
export const REZEPT: Record<EventArt, Rezept> = {
  lauf5: { taper: 1, lang: { lauf: 45 }, wochen: 6, tage: 2 },
  lauf10: { taper: 1, lang: { lauf: 80 }, wochen: 8, tage: 2 },
  halb: { taper: 2, lang: { lauf: 120 }, wochen: 12, tage: 3, ab: 16 },
  marathon: { taper: 3, lang: { lauf: 170 }, wochen: 16, tage: 3, ab: 18 },
  tri: { taper: 1, lang: { rad: 105, lauf: 60, schwimm: 45 }, wochen: 10, tage: 3 },
  tri70: { taper: 2, lang: { rad: 200, lauf: 110, schwimm: 60 }, wochen: 18, tage: 5, ab: 18 },
  tri140: { taper: 3, lang: { rad: 330, lauf: 150, schwimm: 75 }, wochen: 26, tage: 6, ab: 18 },
  hyrox: { taper: 1, lang: { lauf: 65 }, wochen: 10, tage: 3, ab: 16 },
  hindernis: { taper: 1, lang: { lauf: 75 }, wochen: 8, tage: 3 },
  sport: { taper: 1, lang: {}, wochen: 6, tage: 2 },
  eigen: { taper: 1, lang: { lauf: 75 }, wochen: 8, tage: 2 },
}

/* ---------- Etappen ---------- */
export type Phase = 'grundlage' | 'aufbau' | 'spitze' | 'locker'
export interface Etappe { phase: Phase; ab: LocalDate; wochen: number }
const wochenZwischen = (a: LocalDate, b: LocalDate) => Math.round((Date.parse(weekStart(b)) - Date.parse(weekStart(a))) / 604_800_000)

/** Etappen von etwa vier Wochen, vom Event aus rückwärts gerechnet; die letzte ist die lockere. */
export function etappen(e: EventZiel): Etappe[] {
  const alle = Math.max(1, wochenZwischen(e.seit, e.am) + 1), locker = Math.min(REZEPT[e.art].taper, alle), rest = alle - locker
  const n = rest ? Math.max(1, Math.round(rest / 4)) : 0, grund = Math.ceil((n - 1) / 2) * +(n > 2)
  const liste: Etappe[] = []
  let ab = weekStart(e.seit)
  const dazu = (phase: Phase, wochen: number) => { liste.push({ phase, ab, wochen }); ab = addDays(ab, 7 * wochen) }
  // was nicht aufgeht, bekommen die ersten Etappen
  for (let i = 0; i < n; i++) dazu(i < grund ? 'grundlage' : n > 1 && i === n - 1 ? 'spitze' : 'aufbau', Math.floor(rest / n) + +(i < rest % n))
  dazu('locker', locker)
  return liste
}
/** Nummer der Etappe an diesem Tag; nach dem Event bleibt es die letzte. */
export function etappeAm(e: EventZiel, tag: LocalDate): number {
  const l = etappen(e)
  return Math.max(0, l.findLastIndex((x) => x.ab <= tag))
}
/** Ab wann gezählt wird: wer ab Freitag anfängt, startet mit der nächsten Woche. */
export const startTag = (heute: LocalDate): LocalDate => (weekdayOf(heute) > 4 ? addDays(weekStart(heute), 7) : heute)

/** Wievielte Woche auf dem Weg zum Event, ab 0 */
export const wocheNr = (e: Pick<EventZiel, 'seit'>, tag: LocalDate): number => Math.max(0, wochenZwischen(e.seit, tag))
export const tageBis = (e: Pick<EventZiel, 'am'>, heute: LocalDate): number => Math.round((Date.parse(e.am) - Date.parse(heute)) / 86_400_000)

/* ---------- Wie die langen Einheiten wachsen ---------- */
// auf fünf Minuten gerundet würde die Einheit unter zwei Stunden kaum noch wachsen
const runde = (min: number) => (min < 120 ? Math.floor(min) : Math.floor(min / 5) * 5)
const anfang = (e: EventZiel, s: Sportart, ziel: number) => Math.min(ziel, s === 'lauf' ? Math.max(15, e.kann) : s === 'rad' ? Math.max(45, Math.min(120, e.kann * 1.5)) : 30)

/** Dauer der längsten Einheit für jede Woche bis zum Event. */
export function laengen(e: EventZiel, s: Sportart): number[] {
  const ziel = REZEPT[e.art].lang[s] ?? 60, l = etappen(e), arbeit = l.slice(0, -1), start = anfang(e, s, ziel)
  // die letzte Woche jeder Etappe ist ruhiger; gewachsen wird nur in den anderen, spätestens zwei Wochen vor der lockeren Zeit ist Schluss
  const ruhig = arbeit.flatMap((x, k) => Array.from({ length: x.wochen }, (_, i) => x.wochen > 2 && i === x.wochen - 1 && k < arbeit.length - 1))
  const wachstum = Math.max(1, ruhig.filter((r) => !r).length - 2), mal = Math.min(1.1, (ziel / start) ** (1 / wachstum))
  let hoch = start, laengste = 0
  const wochen = ruhig.map((r) => {
    if (r) return runde(laengste * 0.75)
    // ganz am Anfang sind zehn Prozent nur eine Minute: dort dürfen es drei sein
    if (laengste) hoch = Math.min(ziel, Math.max(hoch * mal, mal >= 1.1 && hoch < 30 ? hoch + 3 : 0), Math.max(laengste * 1.1, laengste + 3))
    return (laengste = runde(hoch))
  })
  const weniger = { 1: [0.45], 2: [0.6, 0.4], 3: [0.7, 0.5, 0.35] }[l.at(-1)!.wochen] ?? [0.5]
  return [...wochen, ...weniger.map((f) => Math.max(15, runde((laengste || start) * f)))]
}

/** Passt die Zeit? 'kurz' heißt: so lang wie nötig wird die längste Einheit bis dahin nicht. */
export function pruefe(e: EventZiel, tage?: number): { zeit: 'gut' | 'knapp' | 'kurz'; tage: boolean } {
  const wochen = wochenZwischen(e.seit, e.am), r = REZEPT[e.art], s: Sportart = r.lang.rad ? 'rad' : 'lauf', ziel = r.lang[s]
  const da = ziel ? Math.max(...laengen(e, s)) / ziel : 1
  return { zeit: wochen < r.wochen * 0.5 || da < 0.6 ? 'kurz' : wochen < r.wochen * 0.8 || da < 0.8 ? 'knapp' : 'gut', tage: tage === undefined || tage >= r.tage }
}

/* ---------- Einheiten ---------- */
export const NAMEN: Record<BauArt, string> = {
  lang: 'Langer Lauf', locker: 'Lockerer Lauf', intervall: 'Intervalle', tempo: 'Tempolauf', radlang: 'Lange Radtour', radtempo: 'Rad-Intervalle', radlocker: 'Lockere Radtour',
  schwimm: 'Schwimmen', koppel: 'Rad und Lauf', zirkel: 'Zirkel', spiel: 'Spiel', sprint: 'Sprints und Sprünge', kondition: 'Kondition',
}
const SPORT: Record<BauArt, string[]> = {
  lang: ['Laufen'], locker: ['Laufen'], intervall: ['Laufen'], tempo: ['Laufen'], radlang: ['Radfahren'], radtempo: ['Radfahren'], radlocker: ['Radfahren'],
  schwimm: ['Schwimmen'], koppel: ['Radfahren', 'Laufen'], zirkel: ['Laufen'], spiel: [], sprint: ['Laufen'], kondition: ['Laufen'],
}
/** Anstrengung: 1 leicht, 2 mittel, 3 hart */
const LAST: Record<BauArt | 'kraft' | 'ruhe', number> = { lang: 3, locker: 1, intervall: 3, tempo: 3, radlang: 3, radtempo: 3, radlocker: 1, schwimm: 1, koppel: 3, zirkel: 3, spiel: 3, sprint: 2, kondition: 3, kraft: 2, ruhe: 0 }

const teil = (name: string, wdh: string, tipp = '', saetze = 1): Uebung => ({ name, saetze, wdh, g: '', tipp })
const min = (n: number) => `${Math.max(5, Math.round(n))} Min.`
const zwischen = (v: number, a: number, b: number) => Math.max(a, Math.min(b, Math.round(v)))
const REDEN = 'So ruhig, dass du dich dabei unterhalten kannst.', ESSEN = ' Nimm etwas zu trinken und zu essen mit.'

/** Schritte einer Einheit für genau so viele Minuten. */
export function schritte({ art, gehen, cali, nr = 0, sport, hindernis }: Bau, dauer: number): Uebung[][] {
  const lauf = (n: number, tipp = REDEN) => (gehen ? teil('Laufen und Gehen', min(n), '3 Minuten laufen, 1 Minute gehen, immer im Wechsel.') : teil('Locker laufen', min(n), tipp))
  const rest = dauer - 20
  switch (art) {
    case 'lang': return [[lauf(dauer, REDEN + (dauer >= 90 ? ESSEN : ''))]]
    case 'locker': return [[lauf(dauer)]]
    case 'intervall': { const n = zwischen(rest / 4, 3, 8); return [[teil('Einlaufen', '10 Min.')], [teil('Schnell laufen', `${n} × 2 Min.`, 'Dazwischen jeweils 2 Minuten ganz locker traben.')], [teil('Auslaufen', min(dauer - 10 - n * 4))]] }
    case 'tempo': return [[teil('Einlaufen', '10 Min.')], [rest > 22 ? teil('Zügig laufen', `2 × ${Math.round((rest - 3) / 2)} Min.`, 'Nur noch kurze Sätze gehen. Dazwischen 3 Minuten traben.') : teil('Zügig laufen', min(rest), 'So schnell, dass nur noch kurze Sätze gehen.')], [teil('Auslaufen', '10 Min.')]]
    case 'radlang': return [[teil('Locker Rad fahren', min(dauer), 'Leichter Gang, schnelle Beine.' + (dauer >= 90 ? ESSEN : ''))]]
    case 'radlocker': return [[teil('Locker Rad fahren', min(dauer), REDEN)]]
    case 'radtempo': { const n = zwischen(rest / 7, 2, 6); return [[teil('Einfahren', '10 Min.')], [teil('Kräftig fahren', `${n} × 4 Min.`, 'Dazwischen jeweils 3 Minuten locker rollen.')], [teil('Ausfahren', min(dauer - 10 - n * 7))]] }
    case 'schwimm': return [[teil('Einschwimmen', '5 Min.')], [nr ? teil('Ruhig durchschwimmen', min(dauer - 10), 'Lang und gleichmäßig, ohne Hetze.') : teil('Technik und kurze Bahnen', min(dauer - 10), 'Immer 50 Meter sauber schwimmen, dann kurz verschnaufen.')], [teil('Ausschwimmen', '5 Min.')]]
    case 'koppel': { const l = zwischen(dauer * 0.22, 10, 40); return [[teil('Rad fahren', min(dauer - l), 'Das letzte Stück so zügig wie beim Event.')], [teil('Direkt danach laufen', min(l), 'Schuhe wechseln und sofort los. Die Beine fühlen sich erst komisch an, das ist normal.')]] }
    case 'zirkel': {
      const n = zwischen(rest / 11, 2, 5), wo = hindernis ? 'hindernis' : cali ? 'cali' : nr ? 'studio2' : 'studio'
      const stationen: Record<string, [string, string, string?][]> = {
        studio: [['SkiErg oder Rudergerät', '2 Min.'], ['Wall Balls', '15'], ['Ausfallschritte', '20', 'Mit Gewicht auf der Schulter.'], ['Hanteln tragen', '1 Min.']],
        studio2: [['Schlitten schieben', '25 Meter', 'Kein Schlitten da? Dann Beinpresse, 15-mal.'], ['Schlitten ziehen', '25 Meter', 'Kein Schlitten da? Dann Rudern, 15-mal.'], ['Burpees mit Weitsprung', '10'], ['Hanteln tragen', '1 Min.']],
        cali: [['Burpees mit Weitsprung', '10'], ['Squats', '20'], ['Ausfallschritte', '20'], ['Rucksack tragen', '1 Min.', 'Schwer packen, aufrecht gehen.']],
        hindernis: [['An der Stange hängen', '30 Sek.'], ['Klimmzüge', '5', 'Leichter: nur langsam ablassen.'], ['Bärengang', '20 Meter'], ['Burpees', '10']],
      }
      return [[teil('Einlaufen', '10 Min.')], [teil('Laufen', '3 Min.', 'Zügig, aber so, dass du danach noch arbeiten kannst.', n), ...stationen[wo].map(([name, wdh, tipp]) => teil(name, wdh, tipp, n))], [teil('Auslaufen und dehnen', '10 Min.')]]
    }
    case 'spiel': return [[teil(sport || 'Spielen', min(dauer), 'Dein Training im Verein zählt auch.')]]
    case 'sprint': return [[teil('Aufwärmen', '10 Min.', 'Traben, Kniebeugen, Einbeinstand, kleine Sprünge. Das schützt Knie und Knöchel.')], [teil('Sprints', `${zwischen(rest / 4, 5, 10)} × 20 Meter`, 'Volles Tempo, dazwischen eine Minute ganz erholen.')], [teil('Schnell die Richtung wechseln', '6 × 10 Meter hin und zurück')], [teil('Sprünge', '3 × 6', 'Hoch springen, weich landen.')], [teil('Auslaufen', '10 Min.')]]
    case 'kondition': { const n = zwischen(rest / 7, 2, 4); return [[teil('Einlaufen', '10 Min.')], [teil('Zügig laufen', `${n} × 4 Min.`, 'Dazwischen jeweils 3 Minuten traben.')], [teil('Auslaufen', min(dauer - 10 - n * 7))]] }
  }
}

/** Dieselbe Einheit mit anderer Dauer. */
export const mitDauer = <T extends Training>(t: T, dauer: number): T => ({ ...t, min: dauer, dauer, zeit: dauer, bloecke: t.bau ? schritte(t.bau, dauer) : t.bloecke })

/** So sieht ein Training an diesem Tag aus: die Dauer dieser Woche, kurz vor dem Event nur noch Leichtes, dann das Event, danach Erholung. */
export function fuerTag<T extends Training>(t: T, tag: LocalDate): T {
  // eine Woche nach dem Event geht der Verein normal weiter
  if (t.fest && t.event && tageBis(t.event, tag) < -7) return t
  if (t.event && tag >= t.event.am) {
    const da = tag === t.event.am
    return { ...t, art: 'extra', name: da ? t.event.name : 'Erholen', bau: undefined, warm: 0, zahl: 0, min: da ? 0 : 20, dauer: da ? 0 : 20, bloecke: [[da ? teil(t.event.name, 'Heute', 'Fang ruhig an. Du hast alles dafür getan.') : teil('Spazieren oder dehnen', '20 Min.')]] }
  }
  const bis = t.event ? tageBis(t.event, tag) : 9
  if (bis < 3 && (t.art === 'kraft' || t.min > 30)) return { ...t, art: 'extra', name: 'Beine lockern', bau: undefined, warm: 0, zahl: 0, min: 20, dauer: 20, bloecke: [[teil('Ganz locker bewegen', '20 Min.', 'Spazieren, rollen oder traben. Heute wird niemand mehr fitter, nur müder.')]] }
  if (!t.wochen) return t
  const n = t.wochen.min[Math.max(0, wochenZwischen(t.wochen.ab, tag))] ?? Math.max(...t.wochen.min)
  return n === t.min ? t : mitDauer(t, n)
}

/* ---------- Woche zusammenstellen ---------- */
type Kasten = BauArt | 'kraft' | 'ruhe'
/** Was bei so vielen Tagen in die Woche kommt, das Wichtigste zuerst. */
function kaesten(e: EventZiel, phase: Phase): Kasten[] {
  const art = e.art === 'eigen' ? ({ ausdauer: 'lauf10', kraft: 'eigen', beides: 'hindernis' } as const)[e.fokus ?? 'beides'] : e.art, frueh = phase === 'grundlage'
  switch (art) {
    case 'lauf5': case 'lauf10': return frueh ? ['lang', 'locker', 'kraft', 'locker', 'kraft', 'locker'] : ['lang', 'intervall', 'kraft', 'locker', phase === 'aufbau' ? 'kraft' : 'locker', 'locker']
    case 'halb': return frueh ? ['lang', 'locker', 'kraft', 'locker', 'kraft', 'locker'] : ['lang', phase === 'spitze' ? 'tempo' : 'intervall', 'kraft', 'locker', 'locker', 'locker']
    case 'marathon': return frueh ? ['lang', 'locker', 'kraft', 'locker', 'locker', 'kraft'] : ['lang', phase === 'spitze' ? 'tempo' : 'intervall', 'locker', 'kraft', 'locker', 'locker']
    case 'tri': case 'tri70': case 'tri140': return frueh ? ['radlang', 'schwimm', 'lang', 'radlocker', 'locker', 'kraft'] : [phase === 'spitze' ? 'koppel' : 'radlang', 'schwimm', 'lang', 'radtempo', 'intervall', 'schwimm']
    case 'hyrox': return frueh ? ['lang', 'kraft', 'zirkel', 'kraft', 'locker', 'locker'] : ['zirkel', 'intervall', 'kraft', 'lang', phase === 'spitze' ? 'zirkel' : 'kraft', 'locker']
    case 'hindernis': return frueh ? ['lang', 'kraft', 'zirkel', 'kraft', 'locker', 'locker'] : ['zirkel', 'lang', 'kraft', 'intervall', 'kraft', 'locker']
    case 'sport': return ['spiel', 'sprint', 'kraft', frueh ? 'locker' : 'kondition', 'spiel', 'kraft']
    case 'eigen': return ['kraft', 'kraft', 'kraft', 'locker', 'kraft', 'locker']
  }
}
const HOECHSTENS: Record<Stufe, number> = { neu: 4, etwas: 5, viel: 6 }
/** Welche Einheit des Plans ein festes Training schon abdeckt */
const deckt = (e: EventZiel, f: Fest): Kasten | undefined => ({ Laufen: 'locker', Radfahren: 'radlocker', Schwimmen: 'schwimm' } as Record<string, Kasten>)[f.name] ?? (e.art === 'sport' ? 'spiel' : undefined)
/** So viele feste Trainings helfen auch für dieses Event */
export const passend = (e: EventZiel, fest: Fest[]): number => fest.filter((f) => { const k = deckt(e, f); return !!k && kaesten(e, 'aufbau').concat(kaesten(e, 'grundlage')).includes(k) }).length

/** Alle Reihenfolgen prüfen (höchstens 5040) und die mit der besten Erholung nehmen; Langes gern am Wochenende. */
function verteile(kisten: { k: Kasten; min: number }[], tage: number[], am: number | null, fest: { d: number; k: Kasten }[]): number[] {
  const wochenende = tage.some((d) => d > 4), nah = (a: number, b: number) => b - a === 1 || a - b === 6
  const einzeln = (x: { k: Kasten; min: number }, d: number) => {
    let w = wochenende && d < 5 && /lang|koppel/.test(x.k) ? 6 + x.min / 12 : 0
    // die zwei Tage vor dem Event nur noch Leichtes
    if (am !== null && LAST[x.k] > 1) { if (nah(d, am)) w += 14; else if (nah((d + 1) % 7, am)) w += 8; else if (x.k === 'kraft' && nah((d + 2) % 7, am)) w += 4 }
    return w
  }
  const paar = (a: Kasten, b: Kasten) => (a === b ? 1 : 0) + Math.max(0, LAST[a] + LAST[b] - 3) ** 2 + (a === 'kraft' && /lang|koppel|intervall|tempo/.test(b) ? 2 : 0)
  let best: number[] = [], wert = Infinity
  const lauf = (weg: number[], frei: number[], summe: number) => {
    if (summe >= wert) return
    if (!frei.length) { best = weg; wert = summe; return }
    const i = weg.length
    for (const k of frei) {
      // gleiche Kästen nur in einer Reihenfolge probieren
      if (frei.some((y) => y < k && kisten[y].k === kisten[k].k)) continue
      let s = summe + einzeln(kisten[k], tage[i])
      for (const f of fest) { if (nah(f.d, tage[i])) s += paar(f.k, kisten[k].k); if (nah(tage[i], f.d)) s += paar(kisten[k].k, f.k) }
      weg.forEach((v, j) => { if (nah(tage[j], tage[i])) s += paar(kisten[v].k, kisten[k].k); if (nah(tage[i], tage[j])) s += paar(kisten[k].k, kisten[v].k) })
      lauf([...weg, k], frei.filter((y) => y !== k), s)
    }
  }
  lauf([], kisten.map((_, i) => i), 0)
  return best
}

/** Wochenplan für die Etappe, in der `heute` liegt; ohne die festen Trainings, die fügt planFuer dazu. */
export function eventPlan(w: PlanWunsch, heute: LocalDate): Training[] {
  const fest = w.fest ?? [], e = w.ziel!.event!, r = REZEPT[e.art], l = etappen(e), nr = etappeAm(e, heute), et = l[nr], stufe = w.stufe ?? 'etwas', tage = [...w.days].sort((a, b) => a - b)
  const vorher = l.slice(0, nr).reduce((a, x) => a + x.wochen, 0), locker = et.phase === 'locker', gehen = e.kann < 25
  // in der lockeren Zeit bleibt die Mischung wie zuletzt, nur kürzer
  const phase = locker ? (l[nr - 1]?.phase ?? 'aufbau') : et.phase, kurz = locker ? 0.6 : 1
  let liste = kaesten(e, phase).map((k) => (gehen && (k === 'intervall' || k === 'tempo') ? 'locker' : w.mode === 'ohne' && k === 'kraft' && e.fokus !== 'kraft' ? 'ruhe' : k))
  if (w.mode === 'ohne') liste = [...liste.filter((k) => k !== 'ruhe'), ...liste.filter((k) => k === 'ruhe')]
  for (const f of fest) { const i = liste.lastIndexOf(deckt(e, f)!); if (i >= 0) liste.splice(i, 1) }
  // ein Tag in der Woche bleibt immer frei von Training
  const voll = Math.min(tage.length, HOECHSTENS[stufe] + +!!r.lang.rad, Math.max(0, 6 - fest.length))
  const auswahl: Kasten[] = [...liste.slice(0, voll)]
  while (auswahl.length < tage.length) auswahl.push('ruhe')

  const reihe = (s: 'lauf' | 'rad' | 'schwimm') => laengen(e, s).slice(vorher, vorher + et.wochen), zeit = (hoechstens: number, mindestens: number) => zwischen(Math.min(w.min, hoechstens) * kurz, Math.min(mindestens, 30), hoechstens)
  const mitte = r.lang.lauf ? reihe('lauf')[0] : 40
  const minuten = (k: Kasten): { min: number; wochen?: number[] } => {
    const wachsend = k === 'lang' ? reihe('lauf') : k === 'radlang' || k === 'koppel' ? reihe('rad') : k === 'schwimm' ? reihe('schwimm') : null
    if (wachsend) return { min: wachsend[0], wochen: wachsend }
    if (k === 'locker') return { min: zwischen(Math.min(w.min, Math.max(20, mitte * 0.6), mitte, locker ? 35 : 60), 15, 60) }
    return { min: k === 'ruhe' ? 20 : k === 'kraft' ? (e.fokus === 'kraft' && !locker ? w.min : zeit(45, 30)) : k === 'spiel' ? zeit(90, 45) : k === 'zirkel' ? zeit(75, 45) : zeit(60, 40) }
  }
  const kisten = auswahl.map((k) => ({ k, ...minuten(k) }))
  const tagX = locker ? weekdayOf(e.am) - 1 : null
  const folge = verteile(kisten, tage, tagX, fest.map((f) => ({ d: f.d, k: deckt(e, f) ?? 'spiel' }))), zaehler: Partial<Record<Kasten, number>> = {}
  const name = e.name || EVENT_NAMEN[e.art], ende = { event: { am: e.am, name } }
  // zwei Krafttage in der Woche sollen sich unterscheiden
  const kraftZahl = auswahl.filter((k) => k === 'kraft').length
  const kraft = kraftZahl ? buildPlan({ mode: w.mode === 'ohne' ? 'cali' : w.mode, fav: w.fav, extra: [], days: [0, 2, 4, 6].slice(0, kraftZahl), min: kisten.find((x) => x.k === 'kraft')!.min, stufe, ziel: { art: e.fokus === 'kraft' ? 'kraft' : 'muskeln' } }) : []
  return tage.map((d, i): Training => {
    const x = kisten[folge[i]], k = x.k, n = (zaehler[k] = (zaehler[k] ?? -1) + 1)
    if (k === 'kraft') return { ...kraft[n], d, ...ende }
    if (k === 'ruhe') return { d, name: 'Lockerer Tag', namen: [], art: 'locker', min: 20, dauer: 20, bloecke: [[teil('Spazieren oder dehnen', '20 Min.')]], ...ende }
    const bau: Bau = { art: k, ...(gehen && /lang|locker/.test(k) && !k.startsWith('rad') ? { gehen } : {}), ...(k === 'zirkel' && w.mode === 'cali' ? { cali: true } : {}), ...(n % 2 ? { nr: 1 } : {}), ...(k === 'spiel' ? { sport: e.sport } : {}), ...(k === 'zirkel' && e.art !== 'hyrox' ? { hindernis: true } : {}) }
    const titel = k === 'spiel' ? e.sport || NAMEN.spiel : k === 'zirkel' ? (e.art === 'hyrox' ? 'Hyrox-Zirkel' : 'Kraft-Zirkel') : NAMEN[k]
    return { d, name: titel, namen: k === 'spiel' && e.sport ? [e.sport] : SPORT[k], art: 'extra', min: x.min, dauer: x.min, bau, bloecke: schritte(bau, x.min), ...(x.wochen ? { wochen: { ab: et.ab, min: x.wochen } } : {}), ...ende }
  })
}

export const EVENT_NAMEN: Record<EventArt, string> = {
  lauf5: '5-km-Lauf', lauf10: '10-km-Lauf', halb: 'Halbmarathon', marathon: 'Marathon', tri: 'Triathlon', tri70: 'Ironman 70.3', tri140: 'Ironman', hyrox: 'Hyrox', hindernis: 'Hindernislauf', sport: 'Turnier', eigen: 'Mein Event',
}

/** Der passende Plan zum Ziel. Feste Trainings stehen, wo sie sind, der Rest kommt drumherum. */
export function planFuer(w: PlanWunsch, heute: LocalDate): Training[] {
  const fest = w.fest ?? [], e = w.ziel?.art === 'event' ? w.ziel.event : undefined
  const eigen = { ...w, days: w.days.filter((d) => !fest.some((f) => f.d === d)), extra: w.extra.filter((x) => !fest.some((f) => f.name === x)) }
  const plan = !eigen.days.length ? [] : e ? eventPlan(eigen, heute) : buildPlan(eigen)
  return [...plan, ...fest.map((f): Training => {
    const bau: Bau = { art: 'spiel', sport: f.name }
    return { d: f.d, name: f.name, namen: [f.name], art: 'extra', fest: true, min: f.min, dauer: f.min, bau, bloecke: schritte(bau, f.min), ...(e ? { event: { am: e.am, name: e.name || EVENT_NAMEN[e.art] } } : {}) }
  })].sort((a, b) => a.d - b.d)
}
