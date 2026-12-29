import { istHalten, mitGewicht } from './ablauf.ts'
import { BRAUCHT, LEITER } from './anpassen.ts'
import { aendereUebung, flach, neueUebung } from './bearbeiten.ts'
import { KATALOG } from './katalog.ts'
import type { PlanWunsch, Training, Uebung } from './typen.ts'

/* ---------- Zu schwer? ----------
   Erst ein Kniff für dieselbe Übung, dann andere Übungen für dieselben Muskeln, die leichteste Umstellung zuerst. */
const STUHL = 'Stell die Füße leicht auf einen Stuhl und hilf mit den Beinen mit.', KNIE = 'Setz die Knie auf dem Boden ab.', HOEHER = 'Häng die Stange höher. Je aufrechter du stehst, desto leichter wird es.', FEST = 'Halt dich mit einer Hand an der Wand oder einem Stuhl fest.', SITZ = 'Setz dich auf einen Stuhl und steh wieder auf.'
const KNIFF: Record<string, string> = {
  'Klimmzüge': 'Häng ein Gummiband an die Stange und stell einen Fuß hinein.', 'Klimmzüge im Untergriff': 'Häng ein Gummiband an die Stange und stell einen Fuß hinein.', 'Negative Klimmzüge': STUHL, 'An der Stange hängen': STUHL, 'Dips': STUHL, 'Stütz halten': STUHL,
  'Liegestütze': KNIE, 'Enge Liegestütze': KNIE, 'Breite Liegestütze': KNIE, 'Plank': KNIE, 'Schulter-Taps': KNIE, 'Erhöhte Liegestütze': 'Stütz dich höher ab, zum Beispiel an einer Wand.', 'Pike Push-ups': 'Senk den Kopf nur ein kleines Stück ab.',
  'Dips am Stuhl': 'Stell die Füße näher an dich heran.', 'Trizeps-Dips an der Bank': 'Stell die Füße näher an dich heran.',
  'Rudern an der Stange': HOEHER, 'Rudern mit gebeugten Knien': HOEHER, 'Rudern mit erhöhten Füßen': HOEHER, 'Rudern im Untergriff': HOEHER, 'Handtuch-Rudern': 'Stell dich aufrechter hin, dann ziehst du weniger Gewicht.',
  'Squats': SITZ, 'Squats mit Pause': SITZ, 'Pistol Squats': SITZ, 'Ausfallschritte': FEST, 'Bulgarische Kniebeugen': FEST, 'Step-ups': FEST,
  'Nordic Curls': 'Fang dich früher mit den Händen ab.', 'Beinheben': 'Beug die Knie dabei.', 'Rucksack-Curls': 'Pack weniger in den Rucksack.', 'Rucksack tragen': 'Pack weniger in den Rucksack.',
}
const erste = (name: string) => name.split(' oder ')[0]
export const kniff = (name: string): string => KNIFF[erste(name)] ?? (mitGewicht(name) ? 'Nimm weniger Gewicht.' : istHalten(name) ? 'Halt nur so lange, wie es sauber geht.' : 'Mach weniger Wiederholungen, dafür langsam.')

/** Was es außer der Stufe darunter (LEITER) noch gibt */
const STATTDESSEN: Record<string, string[]> = {
  'Klimmzüge': ['Latzug', 'Rudern mit gebeugten Knien', 'An der Stange hängen'], 'Negative Klimmzüge': ['Latzug', 'Rudern mit gebeugten Knien', 'An der Stange hängen'], 'Klimmzüge im Untergriff': ['Rudern im Untergriff', 'Bizepscurls', 'Rucksack-Curls'], 'Überzüge': ['Latzug'],
  'Rudern an der Stange': ['Rudern', 'Handtuch-Rudern'], 'Rudern mit erhöhten Füßen': ['Rudern mit gebeugten Knien'], 'Rudern mit gebeugten Knien': ['Rudern', 'Handtuch-Rudern'], 'Rudern im Untergriff': ['Rudern mit gebeugten Knien', 'Bizepscurls', 'Rucksack-Curls'], 'Rudern am Tisch': ['Handtuch-Rudern'],
  'Liegestütze': ['Brustpresse'], 'Enge Liegestütze': ['Erhöhte Liegestütze'], 'Breite Liegestütze': ['Liegestütze', 'Erhöhte Liegestütze'], 'Dips': ['Dips am Stuhl', 'Liegestütze'], 'Stütz halten': ['Dips am Stuhl', 'Erhöhte Liegestütze'], 'Dips am Stuhl': ['Erhöhte Liegestütze', 'Trizepsdrücken'], 'Trizeps-Dips an der Bank': ['Erhöhte Liegestütze', 'Trizepsdrücken'],
  'Pike Push-ups': ['Schulter-Taps', 'Erhöhte Liegestütze', 'Schulterdrücken'], 'Bankdrücken': ['Brustpresse', 'Erhöhte Liegestütze'], 'Schrägbankdrücken': ['Brustpresse', 'Erhöhte Liegestütze'], 'Kurzhantel-Bankdrücken': ['Brustpresse', 'Erhöhte Liegestütze'],
  'Kniebeugen': ['Goblet Squats', 'Beinpresse', 'Squats'], 'Goblet Squats': ['Squats', 'Beinpresse'], 'Pistol Squats': ['Ausfallschritte'], 'Ausfallschritte': ['Squats'], 'Bulgarische Kniebeugen': ['Squats'], 'Step-ups': ['Squats'],
  'Kreuzheben': ['Kreuzheben mit Kurzhanteln', 'Glute Bridges'], 'Rumänisches Kreuzheben': ['Kreuzheben mit Kurzhanteln', 'Glute Bridges'], 'Kreuzheben mit Kurzhanteln': ['Glute Bridges'], 'Hip Thrusts': ['Glute Bridges'], 'Nordic Curls': ['Fersenläufe im Brückenstand', 'Beinbeuger'], 'Fersenläufe im Brückenstand': ['Glute Bridges'],
  'Plank': ['Crunches'],
}
/** Höchstens drei leichtere Übungen; ohne Studio nur, was dort geht, und nichts, was schon im Training steht. */
export function leichtere(name: string, cali: boolean, da: string[] = []): string[] {
  const n = erste(name), l = LEITER.find((x) => x.includes(n)), darunter = l?.[l.indexOf(n) - 1], drin = da.flatMap((x) => x.split(' oder '))
  const geht = (x: string) => !drin.includes(x) && (!cali || (BRAUCHT[x] ?? []).every((g) => ['stange', 'barren', 'bank'].includes(g)))
  return [...new Set([...(darunter ? [darunter] : []), ...(STATTDESSEN[n] ?? [])])].filter(geht).slice(0, 3)
}

export const istUebung = (z: Uebung, name: string): boolean => z.name === name || z.name.split(' oder ').includes(name)

/** Tauscht die Übung in einem Training. Steht die leichtere dort schon, kommt die nächste leichtere; gibt es keine, bleibt alles. */
export function erleichtere<T extends Training>(t: T, name: string, neu: string, v: PlanWunsch): T {
  const z = flach(t).find((x) => istUebung(x, name)), da = flach(t).map((x) => x.name)
  if (!z) return t
  const n = da.some((x) => x.split(' oder ').includes(neu)) ? leichtere(name, v.mode === 'cali', da)[0] : neu
  return n ? aendereUebung(t, z, neueUebung(n, KATALOG.get(n)!, v, z.saetze)) : t
}
