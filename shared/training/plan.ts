import type { LocalDate, PlanSession, Sport, Weekday } from '../domain/types.ts'
import { addDays, weekDays, weekStart, weekdayOf } from '../domain/week.ts'
import type { Training } from './typen.ts'

/** Ein Training mit seiner Einheit in der Datenbank */
export interface Einheit extends Training { id?: string; mit: string[] }

const SPORT: Record<string, Sport> = { Laufen: 'laufen', Schwimmen: 'schwimmen', Radfahren: 'rad' }
const sportVon = (t: Training): Sport => (t.art === 'kraft' ? 'kraft' : SPORT[t.name] ?? SPORT[t.namen[0]] ?? 'sonstiges')

/** Einheiten von früher haben keine Übungen; sie bekommen nur eine Zeit. */
export function alsEinheit(s: PlanSession): Einheit {
  const { bloecke, ...rest } = s.details ?? {}
  return {
    art: s.sport === 'kraft' ? 'kraft' : 'extra', namen: [s.name], min: 45, dauer: 45, zahl: 0, warm: 0, ...rest,
    bloecke: bloecke ?? [], id: s.id, d: s.weekday - 1, name: s.name, mit: s.partnerIds,
  }
}

export interface NeueZeile {
  weekday: number; sport: Sport; name: string; partner_ids: string[]
  valid_from: LocalDate; valid_to: LocalDate | null; details: object
}
export interface PlanAenderung { close: string[]; closeOn: LocalDate; remove: string[]; rows: NeueZeile[] }

function inhalt(t: Einheit): object {
  const { id: _i, d: _d, name: _n, mit: _m, ...rest } = t
  return JSON.parse(JSON.stringify(rest)) as object // ohne undefined, wie es aus der Datenbank zurückkommt
}
// Schlüssel sortiert, weil jsonb die Reihenfolge nicht behält
const fest = (x: unknown): string => JSON.stringify(x, (_k, v: unknown) =>
  v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v)
const kennung = (t: Einheit) => fest([t.d, t.name, [...t.mit].sort(), inhalt(t)])
const zeile = (t: Einheit, von: LocalDate, bis: LocalDate | null): NeueZeile =>
  ({ weekday: t.d + 1, sport: sportVon(t), name: t.name, partner_ids: t.mit, valid_from: von, valid_to: bis, details: inhalt(t) })

/** Gibt es zwischen den beiden Tagen einen Termin dieser Einheit? */
function trifft(s: PlanSession, ab: LocalDate, bis: LocalDate | null): boolean {
  const von = s.validFrom > ab ? s.validFrom : ab
  const ende = [s.validTo, bis].filter((x): x is LocalDate => x !== null).sort()[0]
  if (ende === undefined) return true
  for (let d = von, i = 0; d <= ende && i < 7; d = addDays(d, 1), i++) if (weekdayOf(d) === s.weekday) return true
  return false
}

/**
 * Ersetzt den eigenen Plan zwischen `ab` und `bis` (null = für immer) durch `neu`.
 * Davor und danach bleibt alles, wie es ist: eine Woche Urlaub mitten im Plan endet von selbst.
 */
export function planFenster(eigene: PlanSession[], ab: LocalDate, bis: LocalDate | null, neu: Einheit[]): PlanAenderung {
  const offen = [...neu]
  const r: PlanAenderung = { close: [], closeOn: addDays(ab, -1), remove: [], rows: [] }
  for (const s of eigene.filter((x) => (x.validTo === null || x.validTo >= x.validFrom) && trifft(x, ab, bis))) {
    const e = alsEinheit(s), deckt = s.validFrom <= ab && (s.validTo === null || (bis !== null && s.validTo >= bis))
    const i = deckt ? offen.findIndex((t) => kennung(t) === kennung(e)) : -1
    if (i >= 0) { offen.splice(i, 1); continue }
    if (s.validFrom < ab) r.close.push(s.id)
    else r.remove.push(s.id)
    // was nach dem Fenster galt, gilt danach wieder
    if (bis !== null && (s.validTo === null || s.validTo > bis)) r.rows.push(zeile(e, s.validFrom > bis ? s.validFrom : addDays(bis, 1), s.validTo))
  }
  r.rows.push(...offen.map((t) => zeile(t, ab, bis)))
  return r
}

/** Der dauerhafte Plan, auch wenn gerade vorübergehend etwas anderes gilt. */
export function dauerplan(eigene: PlanSession[]): Einheit[] {
  return eigene.filter((s) => s.validTo === null).map(alsEinheit).sort((a, b) => a.d - b.d)
}

/** Was an den Tagen dieser Woche gilt. */
export function wochenplan(eigene: PlanSession[], start: LocalDate): Einheit[] {
  return weekDays(start).flatMap((date) => eigene
    .filter((s) => s.weekday === (weekdayOf(date) as Weekday) && s.validFrom <= date && (s.validTo === null || s.validTo >= date))
    .map(alsEinheit))
}

/** Ab wann eine Änderung gilt: heute, oder morgen, wenn heute schon trainiert ist. */
export const abWann = (heute: LocalDate, fertig: boolean): LocalDate => (fertig ? addDays(heute, 1) : heute)

/** Das Training, das am Tag `am` gilt, wird zu `neu` am selben Wochentag (null = löschen). */
export interface TagWechsel { am: LocalDate; neu: Einheit | null }

/** Ändert einzelne Trainings ab `ab`. Jedes behält sein Ende: im Dauerplan für immer, in einem vorübergehenden Plan bis zu dessen Ende. */
export function ersetzeTage(eigene: PlanSession[], ab: LocalDate, wechsel: TagWechsel[]): PlanAenderung {
  const r: PlanAenderung = { close: [], closeOn: addDays(ab, -1), remove: [], rows: [] }
  for (const { am, neu } of wechsel) {
    const s = eigene.find((x) => x.weekday === weekdayOf(am) && x.validFrom <= am && (x.validTo === null || x.validTo >= am))
    if (!s) continue
    const teil = planFenster([s], s.validFrom > ab ? s.validFrom : ab, s.validTo, neu ? [neu] : [])
    r.close.push(...teil.close); r.remove.push(...teil.remove); r.rows.push(...teil.rows)
  }
  return r
}

export const gleich = (a: Einheit, b: Einheit): boolean => kennung(a) === kennung(b)

/** Ändert jedes Training, das ab `ab` noch vorkommt, im normalen und in einem vorübergehenden Plan. `fn` gibt dasselbe Training zurück, wenn es bleiben soll. */
export function ersetzeUeberall(eigene: PlanSession[], ab: LocalDate, fn: (t: Einheit) => Einheit): PlanAenderung {
  const r: PlanAenderung = { close: [], closeOn: addDays(ab, -1), remove: [], rows: [] }
  for (const s of eigene) {
    const von = s.validFrom > ab ? s.validFrom : ab
    if ((s.validTo !== null && s.validTo < von) || !trifft(s, von, s.validTo)) continue
    const alt = alsEinheit(s), neu = fn(alt)
    if (neu === alt) continue
    const teil = planFenster([s], von, s.validTo, [neu])
    r.close.push(...teil.close); r.remove.push(...teil.remove); r.rows.push(...teil.rows)
  }
  return r
}

/**
 * Baut jeden Abschnitt zwischen `ab` und `bis` um, in dem durchgehend derselbe Plan gilt (Rest dieser Woche, Urlaub, danach …).
 * Nötig, wenn ein Training den Wochentag wechselt oder dazukommt: sonst träfe es in einem späteren Abschnitt auf ein anderes.
 */
export function aendereWochen(eigene: PlanSession[], ab: LocalDate, bis: LocalDate | null, fn: (plan: Einheit[]) => Einheit[]): PlanAenderung {
  const lebt = eigene.filter((s) => (s.validTo === null || (s.validTo >= s.validFrom && s.validTo >= ab)) && (bis === null || s.validFrom <= bis))
  // Zeilen, deren Wochentag bis zu ihrem Ende nicht mehr kommt, zählen nicht mit
  const kommt = (weekday: number, von: LocalDate, ende: LocalDate | null) => ende === null || addDays(von, (weekday - weekdayOf(von) + 7) % 7) <= ende
  const grenzen = [...new Set([ab, ...lebt.flatMap((s) => [s.validFrom, s.validTo === null ? ab : addDays(s.validTo, 1)]).filter((d) => d > ab && (bis === null || d <= bis))])].sort()
  const soll: { t: Einheit; von: LocalDate; bis: LocalDate | null }[] = []
  grenzen.forEach((von, i) => {
    const ende = grenzen[i + 1] ? addDays(grenzen[i + 1], -1) : bis
    for (const t of fn(lebt.filter((s) => s.validFrom <= von && (s.validTo === null || s.validTo >= von) && kommt(s.weekday, von, s.validTo)).map(alsEinheit))) {
      // gleiches Training im vorigen Abschnitt: verlängern statt neu anlegen
      const davor = soll.find((x) => x.bis !== null && addDays(x.bis, 1) === von && kennung(x.t) === kennung(t))
      if (davor) davor.bis = ende
      else soll.push({ t, von, bis: ende })
    }
  })
  const r: PlanAenderung = { close: [], closeOn: addDays(ab, -1), remove: [], rows: [] }
  for (const s of lebt) {
    const e = alsEinheit(s), ragt = bis !== null && (s.validTo === null || s.validTo > bis), von = s.validFrom > ab ? s.validFrom : ab
    const i = soll.findIndex((x) => x.von === von && x.bis === (ragt ? bis : s.validTo) && kennung(x.t) === kennung(e))
    if (i >= 0) { soll.splice(i, 1); continue }
    if (s.validFrom < ab) r.close.push(s.id)
    else r.remove.push(s.id)
    if (ragt) r.rows.push(zeile(e, addDays(bis, 1), s.validTo))
  }
  r.rows.push(...soll.filter((x) => kommt(x.t.d + 1, x.von, x.bis)).map((x) => zeile(x.t, x.von, x.bis)))
  return r
}

/** Neues Training dort, wo der Wochentag frei ist; bis `ende`, sonst für immer. */
export const nimmDazu = (eigene: PlanSession[], ab: LocalDate, ende: LocalDate | null, neu: Einheit): PlanAenderung =>
  aendereWochen(eigene, ab, ende, (plan) => (plan.some((t) => t.d === neu.d) ? plan : [...plan, neu]))

/** Training auf einen anderen Wochentag legen; was dort steht, kommt auf den alten. */
export const tauscheTage = (eigene: PlanSession[], ab: LocalDate, ende: LocalDate | null, von: number, nach: number): PlanAenderung =>
  aendereWochen(eigene, ab, ende, (plan) => plan.map((t) => (t.d === von ? { ...t, d: nach } : t.d === nach ? { ...t, d: von } : t)))

/** Nur bis Sonntag: `neu` sind die Trainings, die von `ab` bis dahin gelten sollen. */
export function nurDieseWoche(eigene: PlanSession[], ab: LocalDate, neu: Einheit[]): PlanAenderung {
  const bis = addDays(weekStart(ab), 6)
  return planFenster(eigene, ab, bis, neu.filter((t) => t.d + 1 >= weekdayOf(ab)))
}

/** Was nach der Änderung in der Datenbank steht; die Kennungen der neuen Zeilen sind vorläufig. */
export function wendeAn(eigene: PlanSession[], a: PlanAenderung, userId: string): PlanSession[] {
  return [
    ...eigene.filter((s) => !a.remove.includes(s.id)).map((s) => (a.close.includes(s.id) ? { ...s, validTo: a.closeOn } : s)),
    ...a.rows.map((r, i): PlanSession => ({
      id: `neu-${i}`, userId, weekday: r.weekday as Weekday, sport: r.sport, name: r.name, partnerIds: r.partner_ids,
      validFrom: r.valid_from, validTo: r.valid_to, details: r.details as PlanSession['details'],
    })),
  ]
}
