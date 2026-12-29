import { mitDauer } from './event.ts'
import { buildPlan, dauerText, EXTRAS, FESTER_SPORT, GRUPPE, saetze } from './planer.ts'
import type { PlanWunsch, Training, Uebung } from './typen.ts'

export const flach = (t: Pick<Training, 'bloecke'>): Uebung[] => t.bloecke.flat().filter((z) => z.g)
const rest = (t: Training) => t.bloecke.filter((b) => b[0] && !b[0].g)

/** Zeit aus den Übungen: je Satz 40 Sekunden, dazu die Pausen. */
export function zeitAusUebungen<T extends Training>(t: T): T {
  const dauer = (t.warm ?? 0) + t.bloecke.reduce((a, b, i) => a + (b[0]?.g ? Math.max(...b.map((z) => z.saetze)) * b.length * (0.7 + (i ? 1.25 : 1.75)) + 1 : parseInt(b[0]?.wdh ?? '0') || 0), 0)
  const min = Math.max(5, Math.round(dauer / 5) * 5)
  return { ...t, zahl: flach(t).length, dauer, min, zeit: min }
}

/** Neue Reihenfolge: Paare bleiben nur, wenn beide noch direkt nacheinander kommen. */
export function ordne<T extends Training>(t: T, liste: Uebung[]): T {
  const paare = t.bloecke.filter((b) => b.length > 1 && b[0].g), neu: Uebung[][] = []
  for (let i = 0; i < liste.length; i++) {
    if (paare.some((b) => b[0] === liste[i] && b[1] === liste[i + 1])) neu.push([liste[i], liste[++i]])
    else neu.push([liste[i]])
  }
  return zeitAusUebungen({ ...t, bloecke: [...neu, ...rest(t)], eigen: true })
}

/** Eine Übung ändern oder gegen eine andere tauschen. */
export function aendereUebung<T extends Training>(t: T, alt: Uebung, neu: Uebung): T {
  return zeitAusUebungen({ ...t, bloecke: t.bloecke.map((b) => b.map((z) => (z === alt ? neu : z))), eigen: true })
}

export function neueUebung(name: string, m: string, v: PlanWunsch, anzahl = 3): Uebung {
  return { m, name, saetze: anzahl, wdh: m === 'eigen' ? '8–12' : saetze(name, m, false, v.stufe ?? 'etwas', true, 3)[1], g: GRUPPE[m] ?? 'eigen', tipp: '' }
}

const nurKraft = (v: PlanWunsch): PlanWunsch => ({ ...v, ziel: v.ziel?.art === 'kraft' ? v.ziel : undefined, mode: v.mode === 'ohne' ? 'cali' : v.mode, extra: [] })

/** Gleiches Training, nur mit mehr oder weniger Zeit gerechnet. */
export function mitZeit<T extends Training>(t: T, min: number, v: PlanWunsch): T {
  // von Hand eingestellt wächst die Einheit nicht mehr von selbst
  if (t.bau) return { ...mitDauer(t, min), wochen: undefined }
  if (t.art !== 'kraft') return { ...t, min, dauer: min, zeit: min, eigen: false, bloecke: t.bloecke.length ? [[{ ...t.bloecke[0][0], wdh: dauerText(min) }]] : [] }
  const plan = buildPlan({ ...(v.mode === 'ohne' || v.ziel?.art === 'event' ? nurKraft(v) : v), min })
  const n = plan.find((x) => x.d === t.d && x.name === t.name) ?? plan.find((x) => x.name === t.name) ?? buildPlan({ ...nurKraft(v), days: [t.d], min })[0]
  return { ...t, zeit: min, eigen: false, bloecke: n.bloecke, min: n.min, dauer: n.dauer, warm: n.warm, zahl: n.zahl }
}

/** Neues Training für einen Tag: Kraft nach den Regeln des Plans, alles andere nur mit Zeit. Wer einen Sport auf einen Tag legt, meint diesen Tag. */
export function neuesTraining(name: string | null, d: number, v: PlanWunsch): Training {
  if (name === null) return { ...buildPlan({ ...nurKraft(v), days: [d], min: v.min })[0], zeit: v.min }
  return { name, namen: [name], art: 'extra', fest: true, d, min: 45, zeit: 45, dauer: 45, bloecke: [[{ name: 'Locker anfangen, dann steigern', saetze: 1, wdh: '45 Min.', g: '' }]] }
}
export const SPORTARTEN = [...new Set([...EXTRAS, ...FESTER_SPORT])]
