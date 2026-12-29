import { alle } from './alle'

test('holt über die Grenze von 1000 Zeilen hinaus, bis nichts mehr kommt', async () => {
  const zeilen = Array.from({ length: 2300 }, (_, i) => i), anfragen: number[][] = []
  const hole = async (von: number, bis: number) => { anfragen.push([von, bis]); return { data: zeilen.slice(von, bis + 1), error: null } }
  expect(await alle(hole)).toEqual(zeilen)
  expect(anfragen).toEqual([[0, 999], [1000, 1999], [2000, 2999]])
})

test('genau 1000 Zeilen: eine leere Seite beendet es; ein Fehler kommt an', async () => {
  const voll = Array.from({ length: 1000 }, (_, i) => i)
  expect(await alle(async (von, bis) => ({ data: voll.slice(von, bis + 1), error: null }))).toHaveLength(1000)
  await expect(alle(async () => ({ data: null, error: new Error('weg') }))).rejects.toThrow('weg')
})
