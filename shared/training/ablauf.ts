import type { Training, Uebung } from './typen.ts'

/** Ein gemachter Satz. Bei Übungen zum Halten steht in wdh die Zeit in Sekunden. */
export interface Satz { name: string; kg: number; wdh: number; halt?: boolean }
export interface Schritt { z: Uebung; s: number }

export const istHalten = (name: string): boolean => /Plank|Stütz halten|hängen|Hanteln tragen|Rucksack tragen|Superman/.test(name)

/** Übungen, bei denen das Gewicht zählt. Alle anderen fangen beim eigenen Körpergewicht an. */
const MIT_GEWICHT = new Set(['Bankdrücken', 'Schrägbankdrücken', 'Kurzhantel-Bankdrücken', 'Bodendrücken', 'Brustpresse', 'Rudern', 'Einarmiges Rudern', 'Schulterdrücken', 'Latzug', 'Überzüge', 'Kniebeugen', 'Goblet Squats', 'Beinpresse',
  'Kreuzheben', 'Rumänisches Kreuzheben', 'Kreuzheben mit Kurzhanteln', 'Bizepscurls', 'Hammercurls', 'Trizepsdrücken', 'Trizepsdrücken über Kopf', 'Face Pulls', 'Vorgebeugtes Seitheben', 'Beinbeuger', 'Hip Thrusts', 'Wadenheben', 'Seitheben', 'Hanteln tragen'])
export const mitGewicht = (name: string): boolean => MIT_GEWICHT.has(name.split(' oder ')[0])

/** Reihenfolge der Sätze: Paare im Wechsel, danach die nächste Übung. */
export function ablauf(t: Training): Schritt[] {
  return t.bloecke.flatMap((b) => Array.from({ length: Math.max(...b.map((z) => z.saetze)) }, (_, s) => b.filter((z) => s < z.saetze).map((z) => ({ z, s: s + 1 }))).flat())
}

/** Pause in Sekunden: je schwerer, desto länger */
export const pauseNach = (wdh: string): number => { const [, oben] = grenzen(wdh); return /Sek/.test(wdh) || oben > 8 ? 75 : oben > 5 ? 120 : 165 }

const grenzen = (wdh: string): [number, number] => { const [u = 10, o] = (wdh.match(/\d+/g) ?? []).map(Number); return [u, o ?? u] }

/** Was beim letzten Mal war und womit es heute losgeht: alle Sätze an der oberen Grenze geschafft heißt mehr Gewicht. */
export function vorgabe(z: Uebung, protokolle: { sets: Satz[] }[]): { letztes: { kg: number; wdh: number } | null; mehr: boolean; kg: number; wdh: number } {
  const [unten, oben] = grenzen(z.wdh)
  const saetze = protokolle.map((p) => p.sets.filter((s) => s.name === z.name)).find((l) => l.length)
  if (!saetze) return { letztes: null, mehr: false, kg: 0, wdh: unten }
  const kg = Math.max(...saetze.map((s) => s.kg)), oft = saetze.filter((s) => s.kg === kg), wdh = Math.max(...oft.map((s) => s.wdh))
  const mehr = kg > 0 && !istHalten(z.name) && saetze.length >= z.saetze && saetze.every((s) => s.kg === kg && s.wdh >= oben)
  return { letztes: { kg, wdh }, mehr, kg: mehr ? kg + 2.5 : kg, wdh: mehr ? unten : wdh }
}

export const bewegt = (saetze: Satz[]): number => Math.round(saetze.reduce((a, q) => a + (q.halt ? 0 : q.kg * q.wdh), 0))
