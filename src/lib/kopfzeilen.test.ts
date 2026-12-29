// @vitest-environment node
import html from '../../index.html?raw'
import vercel from '../../vercel.json'

// Vercel erlaubt nur Skripte, deren Prüfsumme in vercel.json steht. Wer das Skript in index.html ändert, trägt dort die neue ein, sonst blockiert der Browser es.
test('die Prüfsumme des Skripts in index.html steht in vercel.json', async () => {
  const skripte = [...html.replace(/\r\n/g, '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
  expect(skripte).toHaveLength(1)
  const summe = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(skripte[0])))))
  const regel = vercel.headers.find((h) => h.source === '/(.*)')!.headers.find((h) => h.key === 'Content-Security-Policy')!.value
  expect(regel).toContain(`'sha256-${summe}'`)
})
