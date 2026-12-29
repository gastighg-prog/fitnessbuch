import { expect, test, type Page } from '@playwright/test'
import { APP, aufrufe, datei, DB, db, GEBAUT, konto, lege, leeren, mailcode, tag, wisch, wochentag } from './hilfe.mjs'

const TAGE = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag']
const heute = tag(0), heuteName = TAGE[wochentag(heute) - 1]
const fehlerFrei = (p: Page) => p.on('pageerror', (e) => { throw e })
/** Nur der sichtbare Schritt der Anmeldung */
const schritt = (p: Page) => p.locator('.schritt:not([inert])')
const weiter = (p: Page) => p.getByRole('button', { name: 'Weiter', exact: true }).click()
const bereich = (p: Page, name: string) => p.locator('.nav').getByRole('link', { name, exact: true }).click()

async function neuesKonto(p: Page, name: string, mail: string, pfad = '/') {
  fehlerFrei(p)
  await p.goto(pfad)
  await p.getByRole('button', { name: 'Los geht’s' }).click()
  await schritt(p).getByLabel('Dein Name').fill(name); await weiter(p)
  await schritt(p).getByLabel('Tag').fill('14'); await schritt(p).getByLabel('Monat').fill('03'); await schritt(p).getByLabel('Jahr').fill('2008'); await weiter(p)
  await schritt(p).getByRole('button', { name: /^Muskeln aufbauen/ }).click(); await weiter(p)
  await p.getByRole('button', { name: 'Nein, weiter' }).click()
  await schritt(p).getByRole('button', { name: /^Calisthenics/ }).click(); await weiter(p)
  await schritt(p).getByRole('button', { name: 'Dips', exact: true }).click(); await weiter(p)
  await p.getByRole('button', { name: 'Ohne Extras weiter' }).click()
  await schritt(p).getByRole('button', { name: heuteName }).click(); await weiter(p)
  await p.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
  await schritt(p).getByLabel('E-Mail').fill(mail); await weiter(p)
  await schritt(p).getByLabel('Mindestens 8 Zeichen').fill('training123')
  await p.getByRole('button', { name: 'Konto erstellen' }).click()
}
async function neuDabei(...a: Parameters<typeof neuesKonto>) {
  await neuesKonto(...a)
  await a[0].getByRole('button', { name: 'Proof öffnen' }).click()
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

test('Code per Mail: App zwischendurch neu geladen, falscher und richtiger Code, danach normal anmelden', async ({ page: p }) => {
  await mailcode()
  await neuesKonto(p, 'Mia', 'mia@test.de')
  await expect(schritt(p).getByText('mia@test.de')).toBeVisible()
  await p.reload()
  await schritt(p).getByLabel('Code aus der Mail').pressSequentially('999999')
  await expect(p.getByRole('alert')).toHaveText('Der Code stimmt nicht oder ist abgelaufen.')
  await schritt(p).getByLabel('Code aus der Mail').pressSequentially('123456')
  await p.getByRole('button', { name: 'Proof öffnen' }).click()
  await expect(p.getByText('wird dein erstes Foto.')).toBeVisible()

  await p.evaluate(() => localStorage.clear())
  await p.goto('/')
  await p.getByRole('button', { name: 'Anmelden' }).click()
  await p.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
  await schritt(p).getByLabel('E-Mail').fill('mia@test.de'); await weiter(p)
  await schritt(p).getByLabel('Passwort', { exact: true }).fill('training123')
  await p.getByRole('button', { name: 'Anmelden', exact: true }).click()
  await expect(p.getByText('wird dein erstes Foto.')).toBeVisible()
})

test('Konto von früher ohne Plan: Fragen kommen einmal, Später überspringt sie', async ({ page }) => {
  fehlerFrei(page)
  const sitzung = await konto({ email: 'g@test.de', password: 'x', name: 'Gabriel' })
  await page.addInitScript((s) => localStorage.setItem('sb-localhost-auth-token', s), JSON.stringify(sitzung))
  await page.goto('/')
  await expect(page.getByText('dein Ziel?')).toBeVisible()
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
  await expect(page).toHaveURL(`${APP}/`)
  await page.goto('/account/einstellungen/datenschutz')
  await expect(page.getByRole('dialog', { name: 'Datenschutz' })).toBeVisible()
  await page.waitForTimeout(450)
  await wisch(page, [40, 400], [330, 400])
  await expect(page).toHaveURL(/\/account\/einstellungen$/)
})

test('Account löschen: Fotos, Daten und Reste auf dem Handy sind weg, ein anderer bleibt', async ({ page }) => {
  fehlerFrei(page)
  const sitzung = await konto({ email: 'weg@test.de', password: 'x', name: 'Wegda' }), uid = sitzung.user.id, bleibt = (await konto({ email: 'da@test.de', password: 'x', name: 'Dada' })).user.id
  const foto = `${uid}/p1/back.jpg`, post = (id: string, user_id: string, back_path: string) => ({ id, client_id: id, user_id, taken_on: heute, plan_session_id: null, for_date: null, back_path, front_path: null, caption: null, created_at: `${heute}T08:00:00Z` })
  await datei(foto, Buffer.from('foto')); await datei(`${uid}/avatar/a.jpg`, Buffer.from('bild')); await datei(`${bleibt}/p2/back.jpg`, Buffer.from('foto'))
  await lege({ training_prefs: [{ user_id: uid, data: {} }], posts: [post('p1', uid, foto), post('p2', bleibt, `${bleibt}/p2/back.jpg`)] })
  await page.addInitScript(([s, u]) => { if (localStorage.getItem('test.da')) return; localStorage.setItem('test.da', '1'); localStorage.setItem('sb-localhost-auth-token', s); localStorage.setItem('proof.protokolle', JSON.stringify([{ id: 'x', user_id: u }, { id: 'y', user_id: 'jemand' }])) }, [JSON.stringify(sitzung), uid])
  await page.route('**/rest/v1/training_logs*', (r) => (r.request().method() === 'POST' ? r.abort() : r.continue()))
  await page.goto('/account/einstellungen')
  await page.getByRole('button', { name: /^Account löschen/ }).click()
  const halten = page.getByRole('button', { name: 'Zum Löschen halten' })
  // kurz tippen reicht nicht
  await halten.click()
  expect((await db()).posts).toHaveLength(2)
  await halten.hover(); await page.mouse.down()
  await expect(page).toHaveURL(/\/login$/)
  const jetzt = await db(), da = async (p: string) => (await fetch(`${DB}/storage/v1/object/sign/photos/${p}`, { method: 'POST', body: '{}' })).ok
  expect(jetzt.posts.map((p: { id: string }) => p.id)).toEqual(['p2'])
  expect(jetzt.profiles.map((p: { id: string }) => p.id)).toEqual([bleibt])
  expect([await da(foto), await da(`${uid}/avatar/a.jpg`), await da(`${bleibt}/p2/back.jpg`)]).toEqual([false, false, true])
  expect(await page.evaluate(() => [localStorage.getItem('sb-localhost-auth-token'), localStorage.getItem('proof.protokolle')])).toEqual([null, JSON.stringify([{ id: 'y', user_id: 'jemand' }])])
  // die Erklärung lässt sich auch ohne Account lesen
  await page.goto('/datenschutz')
  await expect(page.getByRole('heading', { name: 'Datenschutzerklärung' })).toBeVisible()
})

test('iPhone mit Home-Balken: der Knopf liegt nie auf der Frage, Ausgefülltes wird nicht gelb', async ({ page }) => {
  fehlerFrei(page)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 59, bottom: 34 } })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Los geht’s' })).toBeVisible()
  // unterste Kante der Frage, oberste Kante des Knopfs (ohne Knopf: Oberkante des Home-Balkens)
  const luft = () => page.evaluate(() => {
    const frage = document.querySelector('.schritt.on')!.getBoundingClientRect(), fuss = document.querySelector('.foot')!
    return (fuss.classList.contains('gone') ? innerHeight - 34 : fuss.getBoundingClientRect().top) - frage.bottom
  })
  const pruef = async (name: string) => expect.poll(luft, name).toBeGreaterThanOrEqual(10)
  await pruef('start'); await page.getByRole('button', { name: 'Los geht’s' }).click()
  await pruef('name')

  await cdp.send('DOM.enable'); await cdp.send('CSS.enable')
  const { root } = await cdp.send('DOM.getDocument'), { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: '#aName' })
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['autofill'] })
  await expect.poll(() => page.locator('#aName').evaluate((e) => e.matches(':autofill'))).toBe(true)
  // der Browser gibt seine Farbe mit !important vor; sichtbar bleibt unsere nur als Schatten darüber
  const feld = await page.locator('#aName').evaluate((e) => ({ schatten: getComputedStyle(e).boxShadow, schrift: getComputedStyle(e).webkitTextFillColor, tinte: getComputedStyle(document.querySelector('.anm')!).color }))
  expect(feld.schatten).toContain('inset'); expect(feld.schrift).toBe(feld.tinte)

  await schritt(page).getByLabel('Dein Name').fill('Gabriel'); await weiter(page)
  await pruef('bday'); await schritt(page).getByLabel('Tag').fill('14'); await schritt(page).getByLabel('Monat').fill('03'); await schritt(page).getByLabel('Jahr').fill('2008'); await weiter(page)
  await pruef('ziel'); await schritt(page).getByRole('button', { name: /^Muskeln aufbauen/ }).click(); await weiter(page)
  await pruef('fest'); await schritt(page).getByRole('button', { name: 'Tennis' }).click(); await pruef('fest offen')
  await schritt(page).getByRole('button', { name: 'Tennis' }).click(); await page.getByRole('button', { name: 'Nein, weiter' }).click()
  await pruef('ort'); await schritt(page).getByRole('button', { name: /^Calisthenics/ }).click(); await weiter(page)
  await pruef('fav'); await schritt(page).getByRole('button', { name: 'Dips', exact: true }).click(); await weiter(page)
  await pruef('extra'); await page.getByRole('button', { name: 'Ohne Extras weiter' }).click()
  await pruef('days'); await schritt(page).getByRole('button', { name: heuteName }).click(); await weiter(page)
  await pruef('konto'); await page.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
  await pruef('mail'); await schritt(page).getByLabel('E-Mail').fill('g@test.de'); await weiter(page)
  await pruef('pass')
})

test('Coach: das Schreibfeld ist auf jedem iPhone zu sehen, auch über der Tastatur', async ({ page }) => {
  fehlerFrei(page)
  const sitzung = await konto({ email: 'g@test.de', password: 'x', name: 'Maximilian' })
  await lege({ training_prefs: [{ user_id: sitzung.user.id, data: {} }] })
  await page.addInitScript((s) => localStorage.setItem('sb-localhost-auth-token', s), JSON.stringify(sitzung))
  const cdp = await page.context().newCDPSession(page), feld = page.getByLabel('Nachricht an den Coach')
  // Höhe der App und Safe-Area: 12 mini, 15 vom Home-Bildschirm mit altem und neuem Symbol, 17 Pro, SE
  for (const [breite, hoehe, top, bottom] of [[375, 762, 50, 34], [393, 793, 59, 34], [393, 793, 0, 34], [402, 812, 62, 34], [375, 647, 0, 0]]) {
    await page.setViewportSize({ width: breite, height: hoehe })
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, bottom } })
    await page.goto('/coach')
    await feld.click({ trial: true }) // Seite ist hereingefahren
    const unter = async () => { const r = (await feld.boundingBox())!; return r.y + r.height }
    expect(await unter(), `${breite}×${hoehe}, oben ${top}`).toBeLessThanOrEqual(hoehe - bottom)
    // so meldet iOS die Tastatur: nur der sichtbare Ausschnitt wird kleiner
    const frei = hoehe - 335
    await feld.click()
    await page.evaluate((h) => { Object.defineProperty(visualViewport, 'height', { value: h, configurable: true }); visualViewport!.dispatchEvent(new Event('resize')) }, frei)
    await page.waitForTimeout(600)
    expect(await unter(), `${breite}×${hoehe}, oben ${top}, mit Tastatur`).toBeLessThanOrEqual(frei)
    const kopf = await page.locator('.co-frage').evaluate((e) => e.getBoundingClientRect().bottom), wahl = (await page.locator('.co-wahl').boundingBox())!
    expect(wahl.y, 'Antworten liegen nicht auf der Frage').toBeGreaterThanOrEqual(kopf)
    if (hoehe > 762) continue
    // mitten im Gespräch: die letzte Antwort des Coaches steht lesbar über der Tastatur
    await feld.fill('Mein Knie tut weh'); await feld.press('Enter')
    await expect(page.locator('.co-wahl').getByRole('button', { name: 'Es tut richtig weh' })).toBeVisible()
    await page.waitForTimeout(900)
    const sicht = await page.evaluate(() => { const l = document.querySelector('.co-log')!.getBoundingClientRect(), b = [...document.querySelectorAll('.bl')].at(-1)!.getBoundingClientRect(); return Math.min(b.bottom, l.bottom) - Math.max(b.top, l.top) - Math.min(b.height, 60) })
    expect(sicht, `${breite}×${hoehe}: Antwort zu sehen`).toBeGreaterThanOrEqual(0)
    expect(await unter()).toBeLessThanOrEqual(frei)
  }
})

test('Sprache: wie das Handy, in den Einstellungen umstellbar, der Plan bleibt in der Datenbank deutsch', async ({ browser }) => {
  const sitzung = await konto({ email: 'g@test.de', password: 'x', name: 'Alex' }), uid = sitzung.user.id
  await lege({ plan_sessions: [{ id: 'p', user_id: uid, weekday: wochentag(heute), sport: 'kraft', name: 'Beine', partner_ids: [], valid_from: tag(-7), valid_to: null, details: {} }], training_prefs: [{ user_id: uid, data: { min: 45 } }] })
  // gebaute App, damit auch der Start ohne Netz dabei ist
  const ctx = await browser.newContext({ locale: 'es-ES', baseURL: GEBAUT }), p = await ctx.newPage()
  fehlerFrei(p)
  await p.goto('/login')
  await expect(p.getByRole('heading', { name: '¡Ey, hola!' })).toBeVisible()
  await p.evaluate((s) => localStorage.setItem('sb-localhost-auth-token', s), JSON.stringify(sitzung))
  await p.goto('/')
  await expect(p.getByRole('heading', { name: 'Piernas será tu primera foto.' })).toBeVisible()
  await expect.poll(async () => (await db()).training_prefs[0].data).toEqual(expect.objectContaining({ sprache: 'es', min: 45 }))

  await p.goto('/account/einstellungen')
  await p.getByLabel('Idioma').selectOption('Français')
  await expect(p.getByRole('dialog', { name: 'Réglages' })).toBeVisible()
  await expect.poll(async () => (await db()).training_prefs[0].data.sprache).toBe('fr')
  await p.goto('/plan')
  await p.getByRole('button', { name: 'Modifier' }).click()
  // nur angesehen, nicht umbenannt
  await p.getByLabel('Nom de la séance').focus(); await p.getByLabel('Nom de la séance').blur()
  await expect(p.getByLabel('Nom de la séance')).toHaveValue('Jambes')
  await p.waitForTimeout(900)
  expect((await db()).plan_sessions.map((x: { name: string }) => x.name)).toEqual(['Beine'])

  await p.evaluate(() => navigator.serviceWorker.ready)
  await ctx.setOffline(true)
  await p.reload()
  await expect(p.getByRole('heading', { name: /^Jambes/ })).toBeVisible()
  await ctx.close()
})

test('gebaute App: ohne Netz lässt sich auch eine Unterseite neu laden', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: GEBAUT }), p = await ctx.newPage()
  await p.goto('/')
  await p.evaluate(async () => { const a = (await navigator.serviceWorker.ready).active!; if (a.state !== 'activated') await new Promise((r) => a.addEventListener('statechange', r, { once: true })) })
  await ctx.setOffline(true)
  await p.goto('/plan')
  await expect(p.getByRole('button', { name: 'Los geht’s' })).toBeVisible()
})

test('gebaute App: abgelaufene Sitzung ohne Netz bleibt angemeldet und erholt sich', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: GEBAUT }), p = await ctx.newPage()
  fehlerFrei(p)
  const sitzung = await konto({ email: 'g@test.de', password: 'x', name: 'Gabriel' }), uid = sitzung.user.id
  await lege({ plan_sessions: [{ id: 'p', user_id: uid, weekday: wochentag(heute), sport: 'kraft', name: 'Push', partner_ids: [], valid_from: tag(-7), valid_to: null, details: {} }], training_prefs: [{ user_id: uid, data: {} }] })
  await p.goto('/login')
  await p.evaluate(async (s) => { localStorage.setItem('sb-localhost-auth-token', s); const a = (await navigator.serviceWorker.ready).active!; if (a.state !== 'activated') await new Promise((r) => a.addEventListener('statechange', r, { once: true })) }, JSON.stringify(sitzung))
  await p.goto('/')
  await expect(p.locator('#home').getByText('Push')).toBeVisible()
  await expect.poll(() => p.evaluate(() => localStorage.getItem('fitnessbuch.cache')?.includes('Push'))).toBe(true)

  await p.evaluate(() => { const k = 'sb-localhost-auth-token', s = JSON.parse(localStorage.getItem(k)!); s.expires_at = 1; localStorage.setItem(k, JSON.stringify(s)) })
  await ctx.setOffline(true)
  await p.clock.install()
  await p.goto('/')
  await expect(p.locator('#home').getByText('Push')).toBeVisible()
  // Supabase versucht es rund 25 Sekunden lang und meldet dann "keine Sitzung"
  for (let i = 0; i < 40; i++) await p.clock.runFor(1000)
  await expect(p.locator('#home').getByText('Push')).toBeVisible()
  await expect(p).toHaveURL(`${GEBAUT}/`)

  await ctx.setOffline(false)
  await p.evaluate(() => dispatchEvent(new Event('online')))
  await expect.poll(async () => { await p.clock.runFor(5000); return p.evaluate(() => JSON.parse(localStorage.getItem('sb-localhost-auth-token')!).expires_at > 1) }).toBe(true)
  await p.clock.runFor(5000)
  await expect(p.locator('#home').getByText('Push')).toBeVisible()
})

test('gebaute App: Mitteilung kommt an, Antippen führt in der offenen App zur richtigen Seite, rote 1 solange ein Training offen ist', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: GEBAUT, permissions: ['notifications'] }), p = await ctx.newPage()
  fehlerFrei(p)
  const sitzung = await konto({ email: 'g@test.de', password: 'x', name: 'Mia' }), uid = sitzung.user.id
  await lege({ training_prefs: [{ user_id: uid, data: {} }], plan_sessions: [{ id: 'p', user_id: uid, weekday: wochentag(heute), sport: 'kraft', name: 'Beine', partner_ids: [], valid_from: tag(-7), valid_to: null, details: {} }] })
  // merkt sich, welche Zahl am App-Symbol stünde
  const merke = () => { const n = navigator as Navigator & { zahl?: number }; n.setAppBadge = async (z) => { n.zahl = z }; n.clearAppBadge = async () => { n.zahl = 0 } }
  const zahl = () => (navigator as Navigator & { zahl?: number }).zahl
  await p.addInitScript(merke)
  const c = await ctx.newCDPSession(p); let nr = ''
  c.on('ServiceWorker.workerRegistrationUpdated', (e) => { nr = e.registrations[0]?.registrationId ?? nr })
  await c.send('ServiceWorker.enable')
  await p.goto('/login')
  await p.evaluate(async (s) => { localStorage.setItem('sb-localhost-auth-token', s); const a = (await navigator.serviceWorker.ready).active!; if (a.state !== 'activated') await new Promise((r) => a.addEventListener('statechange', r, { once: true })) }, JSON.stringify(sitzung))
  await p.goto('/')
  await expect.poll(() => p.evaluate(zahl)).toBe(1)
  const sw = ctx.serviceWorkers()[0]; await sw.evaluate(merke)
  const zeigt = () => p.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => [n.title, n.body, (n.data as { url: string }).url]))
  const schicke = (data: string) => c.send('ServiceWorker.deliverPushMessage', { origin: GEBAUT, registrationId: nr, data })
  await schicke(JSON.stringify({ title: 'Dein Coach', body: 'Zwei Trainings verpasst. Alles gut bei dir?', url: '/coach' }))
  await expect.poll(zeigt).toEqual([['Dein Coach', 'Zwei Trainings verpasst. Alles gut bei dir?', '/coach']])
  expect(await sw.evaluate(zahl)).toBeUndefined()

  // focus() darf nur ein echter Fingertipp auslösen, hier zählt der Sprung danach
  await sw.evaluate(async () => {
    const s = self as unknown as ServiceWorkerGlobalScope
    WindowClient.prototype.focus = async function () { return this }
    s.dispatchEvent(new NotificationEvent('notificationclick', { notification: (await s.registration.getNotifications())[0] }))
  })
  await expect(p).toHaveURL(/\/coach$/)
  await expect.poll(zeigt).toEqual([])
  // kein JSON: der Text kommt trotzdem an
  await schicke('Beine wartet heute auf dein Foto.')
  await expect.poll(zeigt).toEqual([['Proof', 'Beine wartet heute auf dein Foto.', '/']])
  // die Erinnerung setzt die 1 auch bei geschlossener App, ein Joker nimmt sie weg
  await schicke(JSON.stringify({ title: 'Proof', body: 'Beine wartet heute auf dein Foto.', url: '/', offen: true }))
  await expect.poll(() => sw.evaluate(zahl)).toBe(1)
  await lege({ jokers: [{ id: 'j', user_id: uid, plan_session_id: 'p', for_date: heute, reason: null }] })
  await p.goto('/')
  await expect.poll(() => p.evaluate(zahl)).toBe(0)
  await ctx.close()
})

test('neues Passwort: der Admin schickt einen Link, er gilt nur einmal', async ({ browser }) => {
  const chef = await konto({ email: 'chef@test.de', password: 'x', name: 'Gabriel', admin: true }), mia = await konto({ email: 'mia@test.de', password: 'vergessen', name: 'Mia' })
  await lege({ groups: [{ id: 'g', name: 'Crew', crest_color: 'blau', crest_icon: 'blitz', created_by: chef.user.id, created_at: `${tag(-3)}T10:00:00Z` }], group_members: [chef, mia].map((k) => ({ group_id: 'g', user_id: k.user.id, joined_on: tag(-3) })), training_prefs: [chef, mia].map((k) => ({ user_id: k.user.id, data: {} })) })
  const a = await (await browser.newContext()).newPage(); fehlerFrei(a)
  await a.addInitScript((s) => { localStorage.setItem('sb-localhost-auth-token', s); Object.defineProperty(navigator, 'share', { value: undefined }) }, JSON.stringify(chef))
  await a.goto('/admin')
  await a.getByRole('listitem').filter({ hasText: 'Mia' }).getByRole('button', { name: 'Neues Passwort' }).click()
  await expect(a.getByText('Link kopiert')).toBeVisible()
  const link = await a.evaluate(() => navigator.clipboard.readText())

  const b = await (await browser.newContext()).newPage(); fehlerFrei(b)
  await b.goto(link)
  await b.getByLabel('Mindestens 8 Zeichen').fill('nochmalNeu1')
  await b.getByRole('button', { name: 'Speichern' }).click()
  await expect(b.getByText('mia@test.de')).toBeVisible()
  await b.getByRole('button', { name: 'Proof öffnen' }).click()
  await expect(b.locator('#home h1')).toBeVisible()

  const c = await (await browser.newContext()).newPage(); fehlerFrei(c)
  await c.goto(link)
  await c.getByLabel('Mindestens 8 Zeichen').fill('zweiterVersuch')
  await c.getByRole('button', { name: 'Speichern' }).click()
  await expect(c.getByRole('alert')).toContainText('abgelaufen')
  await c.goto('/')
  await c.getByRole('button', { name: 'Anmelden' }).click()
  await c.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
  await schritt(c).getByLabel('E-Mail').fill('mia@test.de'); await weiter(c)
  await schritt(c).getByLabel('Passwort', { exact: true }).fill('nochmalNeu1')
  await c.getByRole('button', { name: 'Anmelden' }).click()
  await expect(c.locator('#home h1')).toBeVisible()
})

test('iPhone: Einladung in Safari kopieren, in der App vom Home-Bildschirm einfügen', async ({ browser }) => {
  const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1'
  const anna = await konto({ email: 'anna@test.de', password: 'x', name: 'Anna' })
  await lege({ groups: [{ id: 'g', name: 'Crew', crest_color: 'blau', crest_icon: 'blitz', created_by: anna.user.id, created_at: `${tag(-3)}T10:00:00Z` }], group_members: [{ group_id: 'g', user_id: anna.user.id, joined_on: tag(-3) }], group_invites: [{ token: 'ab12', group_id: 'g' }] })
  const safari = await (await browser.newContext({ userAgent: IPHONE })).newPage(); fehlerFrei(safari)
  const cdp = await safari.context().newCDPSession(safari)
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 0, bottom: 34 } })
  await safari.goto('/einladung/ab12')
  await expect(schritt(safari).getByText('Wähl „Zum Home-Bildschirm“')).toBeVisible()
  await safari.getByRole('button', { name: 'Einladung kopieren' }).click()
  await expect(safari.getByRole('button', { name: 'Einladung ist kopiert' })).toBeVisible()

  // die App vom Home-Bildschirm weiß nichts von Safari
  const app = await (await browser.newContext({ userAgent: IPHONE })).newPage()
  await app.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  await neuDabei(app, 'Ben', 'ben@test.de')
  await app.locator('#home').getByRole('button', { name: 'Ich habe eine Einladung' }).click()
  await expect.poll(async () => (await db()).group_members.length).toBe(2)
  await expect(app.locator('#home').getByText('Heute im Club')).toBeVisible()
})

test('Marathon: Ziel in der Anmeldung, Plan läuft darauf hin, nächste Etappe startet auf Knopfdruck', async ({ page: p }) => {
  fehlerFrei(p)
  await p.goto('/')
  await p.getByRole('button', { name: 'Los geht’s' }).click()
  await schritt(p).getByLabel('Dein Name').fill('Mia'); await weiter(p)
  await schritt(p).getByLabel('Tag').fill('14'); await schritt(p).getByLabel('Monat').fill('03'); await schritt(p).getByLabel('Jahr').fill('2000'); await weiter(p)
  await schritt(p).getByRole('button', { name: /^Ein Event/ }).click(); await weiter(p)
  await schritt(p).getByRole('button', { name: 'Marathon', exact: true }).click(); await weiter(p)
  await schritt(p).getByLabel(/Wie heißt es/).fill('Stadtmarathon'); await schritt(p).getByLabel('Datum').fill(tag(150)); await weiter(p); await weiter(p)
  await p.getByRole('button', { name: 'Nein, weiter' }).click()
  await schritt(p).getByRole('button', { name: /^Fitnessstudio/ }).click(); await weiter(p)
  for (const d of ['Dienstag', 'Donnerstag', 'Samstag', 'Sonntag']) await schritt(p).getByRole('button', { name: d }).click()
  await weiter(p)
  await p.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
  await schritt(p).getByLabel('E-Mail').fill('mia@test.de'); await weiter(p)
  await schritt(p).getByLabel('Mindestens 8 Zeichen').fill('training123')
  await p.getByRole('button', { name: 'Konto erstellen' }).click()
  await expect(p.getByText('Stadtmarathon: Noch 150 Tage.')).toBeVisible()
  await p.getByRole('button', { name: 'Proof öffnen' }).click()
  await expect(p.locator('.zielk')).toContainText('Stadtmarathon')
  const laufen = async () => (await db()).plan_sessions.filter((s: { valid_to: string | null }) => s.valid_to === null).map((s: { name: string }) => s.name)
  expect((await laufen()).sort()).toEqual(['Ganzkörper', 'Langer Lauf', 'Lockerer Lauf', 'Lockerer Lauf'])

  // zehn Wochen später: die Vorbereitung ist im Aufbau, der Plan noch bei der Grundlage
  const prefs = (await db()).training_prefs[0], neu = { ...prefs.data, ziel: { art: 'event', event: { ...prefs.data.ziel.event, seit: tag(-70), am: tag(75) } }, etappe: 0 }
  const token = await p.evaluate(() => JSON.parse(localStorage.getItem('sb-localhost-auth-token')!).access_token)
  await p.request.patch(`http://localhost:${process.env.FAKE_PORT ?? 54399}/rest/v1/training_prefs?user_id=eq.${prefs.user_id}`, { data: { data: neu }, headers: { authorization: `Bearer ${token}` } })
  await p.reload()
  await expect(p.locator('.zielk')).toContainText('Zeit für die nächste Etappe')
  await p.locator('.zielk').click()
  await p.getByRole('button', { name: 'Etappe starten' }).click()
  await expect(p.getByText('Deine neue Etappe läuft.')).toBeVisible()
  await expect.poll(laufen).toContain('Intervalle')
  await expect.poll(async () => (await db()).training_prefs[0].data.etappe).toBeGreaterThan(0)
  await expect(p.getByRole('button', { name: 'Etappe starten' })).toBeHidden()
})
