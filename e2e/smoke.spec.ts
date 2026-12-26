import { expect, test, type Page } from '@playwright/test'
import { aufrufe, db, konto, lege, leeren, tag, wisch, wochentag } from './hilfe.mjs'

const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
const heute = tag(0), heuteName = TAGE[wochentag(heute) - 1]
const fehlerFrei = (p: Page) => p.on('pageerror', (e) => { throw e })
/** Nur der sichtbare Schritt der Anmeldung */
const schritt = (p: Page) => p.locator('.schritt:not([inert])')
const weiter = (p: Page) => p.getByRole('button', { name: 'Weiter', exact: true }).click()
const bereich = (p: Page, name: string) => p.locator('.nav').getByRole('link', { name, exact: true }).click()

async function neuDabei(p: Page, name: string, mail: string, pfad = '/') {
  fehlerFrei(p)
  await p.goto(pfad)
  await p.getByRole('button', { name: 'Los geht’s' }).click()
  await schritt(p).getByLabel('Dein Name').fill(name); await weiter(p)
  await schritt(p).getByLabel('Tag').fill('14'); await schritt(p).getByLabel('Monat').fill('03'); await schritt(p).getByLabel('Jahr').fill('2008'); await weiter(p)
  await schritt(p).getByRole('button', { name: /^Calisthenics/ }).click(); await weiter(p)
  await schritt(p).getByRole('button', { name: 'Dips', exact: true }).click(); await weiter(p)
  await p.getByRole('button', { name: 'Ohne Extras weiter' }).click()
  await schritt(p).getByRole('button', { name: heuteName }).click(); await weiter(p)
  await p.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
  await schritt(p).getByLabel('E-Mail').fill(mail); await weiter(p)
  await schritt(p).getByLabel('Mindestens 8 Zeichen').fill('training123')
  await p.getByRole('button', { name: 'Konto erstellen' }).click()
  await p.getByRole('button', { name: 'Proof öffnen' }).click()
}

test.beforeEach(() => leeren())

test('zwei Freunde: anmelden, Club, Training, Foto, Stempel', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage()
  // ohne Teilen-Menü des Systems landet der Link in der Zwischenablage
  await a.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'share', { value: undefined }) })
  await neuDabei(a, 'Anna', 'anna@test.de')
  await expect(a.getByText('wird dein erstes Foto.')).toBeVisible()

  await bereich(a, 'Club')
  await a.locator('#club').getByRole('button', { name: 'Club gründen' }).click()
  await a.getByLabel('Name des Clubs').fill('Laufrunde')
  await a.getByRole('dialog').getByRole('button', { name: 'Club gründen' }).click()
  await a.locator('#club').getByRole('button', { name: 'Einladen' }).click()
  await expect(a.getByText(/Link kopiert/)).toBeVisible()
  const einladung = await a.evaluate(() => navigator.clipboard.readText())
  expect(einladung).toMatch(/\/einladung\/[0-9a-f]{32}$/)

  // Trainings-Modus: ein Satz, dann alles überspringen
  await bereich(a, 'Home')
  await a.locator('#home').getByRole('button', { name: 'Starten' }).click()
  await a.getByRole('button', { name: 'Satz geschafft' }).click()
  await a.getByRole('button', { name: 'Pause beenden' }).click()
  const foto = a.locator('#tm').getByRole('button', { name: 'Foto machen' })
  while (!(await foto.isVisible())) await a.locator('#tm').getByRole('button', { name: /^(Übung überspringen|Erledigt)$/ }).click()
  await foto.click()
  await a.getByRole('button', { name: 'Foto aufnehmen' }).click()
  await a.getByLabel('Schreib was dazu').fill('Erster Post')
  await a.getByRole('button', { name: 'Posten' }).click()
  await expect(a.getByText('ist im Kasten.').first()).toBeVisible()
  await expect(a.getByText('Woche geschafft.')).toBeVisible()
  await expect.poll(async () => (await db()).posts.length).toBe(1)
  expect((await db()).training_logs[0].sets).toHaveLength(1)

  // Freund kommt über den Link, sieht das Foto und stempelt
  const b = await (await browser.newContext()).newPage()
  await neuDabei(b, 'Ben', 'ben@test.de', new URL(einladung).pathname)
  await b.getByRole('button', { name: /^Foto von Anna/ }).first().click()
  await expect(b.getByRole('dialog', { name: 'Foto' }).getByText('Erster Post')).toBeVisible()
  await b.getByRole('button', { name: 'RESPEKT' }).click()
  await expect.poll(async () => (await db()).stamps.map((s: { kind: string }) => s.kind)).toEqual(['respekt'])
  expect((await aufrufe()).map((x: { art: string }) => x.art)).toEqual(['foto', 'stempel'])

  await a.reload()
  await expect(a.getByText('Ben findet, dein Foto verdient Respekt.')).toBeAttached()
})

test('Konto von früher ohne Plan: Fragen kommen einmal, Später überspringt sie', async ({ page }) => {
  fehlerFrei(page)
  const sitzung = await konto({ email: 'g@test.de', password: 'x', name: 'Gabriel' })
  await page.addInitScript((s) => localStorage.setItem('sb-localhost-auth-token', s), JSON.stringify(sitzung))
  await page.goto('/')
  await expect(page.getByText('trainierst du?')).toBeVisible()
  await page.getByRole('button', { name: 'Später' }).click()
  await expect(page.locator('#home').getByText('ist Pause.')).toBeVisible()
  await page.reload()
  await expect(page.locator('#home').getByText('ist Pause.')).toBeVisible()
})

test('ohne Netz: Foto bleibt sichtbar und geht später raus', async ({ page, context }) => {
  fehlerFrei(page)
  const sitzung = await konto({ email: 'g@test.de', password: 'x', name: 'Gabriel' }), uid = sitzung.user.id
  await lege({ plan_sessions: [{ id: 'p', user_id: uid, weekday: wochentag(heute), sport: 'kraft', name: 'Push', partner_ids: [], valid_from: tag(-7), valid_to: null, details: {} }], training_prefs: [{ user_id: uid, data: {} }] })
  await page.addInitScript((s) => localStorage.setItem('sb-localhost-auth-token', s), JSON.stringify(sitzung))
  await page.goto('/')
  await expect(page.locator('#home').getByText('Push')).toBeVisible()
  await bereich(page, 'Foto machen')
  await page.getByRole('button', { name: 'Foto aufnehmen' }).click()
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Posten' }).click()
  await expect(page.locator('#home').getByText('ist im Kasten.')).toBeVisible()
  expect((await db()).posts).toHaveLength(0)
  await context.setOffline(false)
  await page.evaluate(() => dispatchEvent(new Event('online')))
  await expect.poll(async () => (await db()).posts.length).toBe(1)
  await expect(page.locator('#home').getByText('ist im Kasten.')).toBeVisible()
})

test('wischen: Bereiche, Tage und zurück aus den Einstellungen', async ({ page }) => {
  fehlerFrei(page)
  const sitzung = await konto({ email: 'g@test.de', password: 'x', name: 'Gabriel' })
  await lege({ training_prefs: [{ user_id: sitzung.user.id, data: {} }] })
  await page.addInitScript((s) => localStorage.setItem('sb-localhost-auth-token', s), JSON.stringify(sitzung))
  await page.goto('/')
  await expect(page.locator('#home h1')).toBeVisible()
  await wisch(page, [330, 480], [60, 485])
  await expect(page).toHaveURL(/\/plan$/)
  await wisch(page, [60, 700], [330, 700])
  await expect(page).toHaveURL(/:5190\/$/)
  await page.goto('/account/einstellungen/datenschutz')
  await expect(page.getByRole('dialog', { name: 'Datenschutz' })).toBeVisible()
  await page.waitForTimeout(450)
  await wisch(page, [40, 400], [330, 400])
  await expect(page).toHaveURL(/\/account\/einstellungen$/)
})
