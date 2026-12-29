/** Mehr Zeilen gibt die Datenbank auf einmal nicht heraus, den Rest lässt sie wortlos weg. */
const SEITE = 1000

/** Holt alle Zeilen, Seite für Seite. Die Abfrage braucht eine feste Reihenfolge, sonst fehlen Zeilen oder kommen doppelt. */
export async function alle<T>(hole: (von: number, bis: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const liste: T[] = []
  for (;;) {
    const { data, error } = await hole(liste.length, liste.length + SEITE - 1)
    if (error) throw error
    liste.push(...data!)
    if (data!.length < SEITE) return liste
  }
}
