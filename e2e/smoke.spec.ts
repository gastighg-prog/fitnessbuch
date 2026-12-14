import { test, expect, type Page } from '@playwright/test'

// Voraussetzung: lokales Supabase läuft (npx supabase start) inkl. Mailpit auf :54324

async function codeFor(email: string): Promise<string> {
  for (let i = 0; i < 30; i++) {
    const res = await fetch('http://127.0.0.1:54324/api/v1/messages?limit=50')
    const list = (await res.json()) as { messages: { ID: string; To: { Address: string }[] }[] }
    const hit = list.messages.find((m) => m.To.some((t) => t.Address === email))
    if (hit) {
      const msg = (await (await fetch(`http://127.0.0.1:54324/api/v1/message/${hit.ID}`)).json()) as { Text: string; HTML: string }
      const m = (msg.Text + msg.HTML).match(/\b(\d{6})\b/)
      if (m) return m[1]
    }
    await new Promise((r) => setTimeout(r, 500))
  }
  throw new Error('no code mail')
}

async function login(page: Page, email: string, name: string, path = '/') {
  await page.goto(path)
  await page.getByLabel('E-Mail').fill(email)
  await page.getByRole('button', { name: 'Code schicken' }).click()
  await page.getByLabel('Code').fill(await codeFor(email))
  await page.getByRole('button', { name: 'Anmelden' }).click()
  await page.getByLabel('Name').fill(name)
  await page.getByRole('button', { name: 'Speichern' }).click()
}

test('two friends: plan, post, see photo in the shared book', async ({ browser }) => {
  const stamp = Date.now()
  const a = await (await browser.newContext()).newPage()
  page_errors(a)
  await login(a, `anna${stamp}@test.de`, 'Anna')

  // Gruppe anlegen und Einladungslink kopieren
  await a.getByRole('link', { name: 'Gruppen' }).click()
  await a.getByLabel('Name der neuen Gruppe').fill('Laufrunde')
  await a.getByRole('button', { name: 'Gruppe anlegen' }).click()
  await a.getByRole('button', { name: 'Einladen' }).click()
  await expect(a.getByText('Link kopiert')).toBeVisible()
  const invite = await a.evaluate(() => navigator.clipboard.readText())
  expect(invite).toMatch(/\/einladung\/[0-9a-f]{32}$/)

  // Plan: heute eine Einheit
  await a.getByRole('link', { name: 'Plan' }).click()
  const weekdayRaw = new Intl.DateTimeFormat('de-DE', { timeZone: 'Europe/Berlin', weekday: 'long' }).format(new Date())
  const day = a.locator('section', { has: a.getByRole('heading', { name: weekdayRaw, exact: true }) })
  await day.getByRole('button', { name: '+ Einheit' }).click()
  await day.getByLabel('Name der Einheit').fill('Push')
  await a.getByRole('button', { name: 'Speichern' }).click()
  await expect(a.getByText('Plan gespeichert. Gilt ab heute.')).toBeVisible()

  // Posten mit Fake-Kamera
  await a.getByRole('link', { name: 'Start' }).click()
  await a.getByRole('button', { name: '📷 Training posten' }).click()
  await a.getByRole('button', { name: 'Foto aufnehmen' }).click()
  await expect(a.getByLabel('Welche Einheit war das?')).toHaveValue(/\|/)
  await a.getByLabel('Bildunterschrift (optional)').fill('Erster Post')
  await a.getByRole('button', { name: 'Posten' }).click()
  await expect(a.getByRole('button', { name: 'Foto von Anna: Push' })).toBeVisible()

  // Freund tritt über den Link bei und sieht das Foto
  const b = await (await browser.newContext()).newPage()
  page_errors(b)
  await login(b, `ben${stamp}@test.de`, 'Ben', new URL(invite).pathname)
  await expect(b.getByRole('button', { name: 'Foto von Anna: Push' })).toBeVisible()
  await b.waitForTimeout(500)
  await b.screenshot({ path: 'test-results/screens/home-ben.png', fullPage: true })
  await b.getByRole('button', { name: 'Foto von Anna: Push' }).click()
  await expect(b.getByText('Erster Post')).toBeVisible()
  await expect(b.getByRole('dialog').locator('img').first()).toHaveJSProperty('complete', true)
  await b.screenshot({ path: 'test-results/screens/photo-ben.png' })
})

function page_errors(p: Page) {
  p.on('pageerror', (e) => { throw e })
}
