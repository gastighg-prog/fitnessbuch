import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { aufrufe, datei, DB, db, GEBAUT, konto, lege, leeren, tag, wochentag } from './hilfe.mjs'

// Was echte Leute anstellen: schlechtes Netz, Serverausfall, altes Handy, zweiter Account auf demselben Gerät, wildes Tippen.
const heute = tag(0)
const training = (user_id: string, id = 'p') => ({ id, user_id, weekday: wochentag(heute), sport: 'kraft', name: 'Beine', partner_ids: [], valid_from: tag(-400), valid_to: null, details: {} })
const foto = (id: string, user_id: string, on: string, mehr = {}) => ({ id, client_id: id, user_id, taken_on: on, plan_session_id: null, for_date: null, back_path: `${user_id}/${id}/back.jpg`, front_path: null, caption: null, created_at: `${on}T08:00:00Z`, ...mehr })
const angemeldet = (p: Page | BrowserContext, s: unknown) => p.addInitScript((x) => { if (localStorage.getItem('test.da')) return; localStorage.setItem('test.da', '1'); localStorage.setItem('sb-localhost-auth-token', x) }, JSON.stringify(s))
const club = (...leute: string[]) => ({ groups: [{ id: 'g', name: 'Crew', crest_color: 'blau', crest_icon: 'blitz', created_by: leute[0], created_at: `${tag(-400)}T08:00:00Z` }], group_members: leute.map((user_id) => ({ group_id: 'g', user_id, joined_on: tag(-400) })) })

test.beforeEach(() => leeren())

test('neue Version online, alte App noch offen: die Seite holt sich die neue und öffnet trotzdem', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: GEBAUT, serviceWorkers: 'block' }), p = await ctx.newPage()
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' })
  await lege({ training_prefs: [{ user_id: s.user.id, data: {} }] }); await angemeldet(p, s)
  let fehlt = true
  await p.route(/\/assets\/Einstellungen-.*\.js/, (r) => (fehlt ? r.fulfill({ status: 404, body: 'weg' }) : r.continue()))
  await p.goto('/account')
  p.on('load', () => { fehlt = false }) // nach dem Neuladen gibt es die Datei
  await p.locator('#konto').getByRole('button', { name: 'Einstellungen' }).click()
  await expect(p.getByRole('heading', { name: 'Einstellungen' })).toBeVisible()
  await ctx.close()
})

test('Einladung bei schlechtem Netz: nicht „abgelaufen“, sondern noch einmal versuchen', async ({ page: p }) => {
  const [a, b] = [await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }), await konto({ email: 'b@test.de', password: 'x', name: 'Ben' })]
  await lege({ ...club(a.user.id), group_invites: [{ token: 'gut', group_id: 'g', created_by: a.user.id, expires_at: `${tag(9)}T08:00:00Z` }], training_prefs: [{ user_id: b.user.id, data: {} }] })
  await angemeldet(p, b)
  let kaputt = true
  await p.route('**/rpc/join_group', (r) => (kaputt ? r.abort() : r.continue()))
  await p.goto('/einladung/gut')
  await expect(p.getByRole('alert')).toHaveText(/Keine Verbindung/)
  kaputt = false
  await p.getByRole('button', { name: 'Noch einmal versuchen' }).click()
  await expect.poll(async () => (await db()).group_members.length).toBe(2)
  await p.goto('/einladung/falsch')
  await expect(p.getByRole('alert')).toHaveText(/ungültig oder abgelaufen/)
})

test('über 1000 Fotos: das von heute ist trotzdem da', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }), b = await konto({ email: 'b@test.de', password: 'x', name: 'Ben' }), uid = s.user.id
  await lege({ ...club(uid, b.user.id), training_prefs: [{ user_id: uid, data: {} }], plan_sessions: [training(uid), training(b.user.id, 'q')],
    posts: [...Array.from({ length: 1100 }, (_, i) => foto(`x${i}`, uid, tag(-390 + Math.floor(i / 3)))), foto('neu', uid, heute, { plan_session_id: 'p', for_date: heute }), foto('ben', b.user.id, heute, { plan_session_id: 'q', for_date: heute })] })
  await angemeldet(p, s)
  await p.goto('/')
  await expect(p.locator('#home').getByText('ist im Kasten.')).toBeVisible()
  await expect(p.locator('#home').getByRole('button', { name: /^Foto von Ben/ })).toBeVisible()
})

test('Server fällt aus: letzter Stand bleibt, ein Hinweis sagt Bescheid, danach geht es von selbst weiter', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }), uid = s.user.id
  await lege({ training_prefs: [{ user_id: uid, data: {} }], plan_sessions: [training(uid)] }); await angemeldet(p, s)
  await p.goto('/')
  await expect(p.locator('#home').getByText('Beine')).toBeVisible()
  await expect.poll(() => p.evaluate(() => localStorage.getItem('fitnessbuch.cache')?.includes('Beine'))).toBe(true)
  let aus = true
  await p.route(`${DB}/**`, (r) => (aus ? r.fulfill({ status: 503, body: 'down', headers: { 'access-control-allow-origin': '*' } }) : r.continue()))
  await p.reload()
  await expect(p.locator('#home').getByText('Beine')).toBeVisible()
  await expect(p.getByRole('status').filter({ hasText: 'Unser Server antwortet gerade nicht' })).toBeVisible()
  aus = false
  await expect(p.getByText('Unser Server antwortet gerade nicht')).toBeHidden({ timeout: 40_000 })
  await expect(p.locator('#home').getByText('Beine')).toBeVisible()
})

test('ohne Netz sagt die App, dass sie den letzten Stand zeigt', async ({ page: p, context }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }); await lege({ training_prefs: [{ user_id: s.user.id, data: {} }] }); await angemeldet(p, s)
  await p.goto('/'); await expect(p.locator('#home h1')).toBeVisible()
  await context.setOffline(true)
  await expect(p.getByRole('status').filter({ hasText: 'Kein Netz' })).toBeVisible()
  await context.setOffline(false)
  await expect(p.getByText('Kein Netz')).toBeHidden()
})

test('zweiter Account auf demselben Handy: keine Mitteilungen, Fotos und Hinweise vom ersten', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: GEBAUT }), p = await ctx.newPage()
  const a = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }), b = await konto({ email: 'b@test.de', password: 'geheim12', name: 'Ben' })
  await lege({ training_prefs: [{ user_id: a.user.id, data: {} }, { user_id: b.user.id, data: {} }], posts: [foto('f', a.user.id, tag(-1))], push_subscriptions: [{ user_id: a.user.id, endpoint: 'https://push.test/mia', p256dh: 'x', auth: 'y', notify_posts: true }] })
  await datei(`${a.user.id}/f/back.jpg`, Buffer.from('foto'))
  // ein Handy mit eingeschalteten Mitteilungen
  await p.addInitScript(() => { const w = window as unknown as { abgemeldet: boolean }; w.abgemeldet = false; PushManager.prototype.getSubscription = async () => (w.abgemeldet ? null : { endpoint: 'https://push.test/mia', unsubscribe: async () => { w.abgemeldet = true; return true } } as unknown as PushSubscription) })
  await p.goto('/login')
  await p.evaluate(async () => { const r = (await navigator.serviceWorker.ready).active!; if (r.state !== 'activated') await new Promise((x) => r.addEventListener('statechange', x, { once: true })) })
  await angemeldet(p, a)
  await p.goto('/')
  await expect(p.locator('#home h1')).toBeVisible()
  await expect.poll(() => p.evaluate(async () => (await (await caches.open('proof-fotos')).keys()).length)).toBeGreaterThan(0)
  // ein Foto von Mia wartet noch auf Netz
  await p.evaluate((userId) => new Promise((ok) => { const r = indexedDB.open('fitnessbuch', 1); r.onsuccess = () => { const t = r.result.transaction('outbox', 'readwrite'); t.objectStore('outbox').put({ clientId: 'wartet', userId, back: new Blob(['x']), front: null, planSessionId: null, forDate: null, caption: null, takenOn: '2020-01-01' }); t.oncomplete = ok } }), a.user.id)
  await p.goto('/account/einstellungen')
  await p.route('**/storage/v1/object/photos/**', (r) => r.abort())
  await p.getByRole('button', { name: 'Abmelden' }).click()
  await expect(p).toHaveURL(/\/login$/)
  expect((await db()).push_subscriptions).toEqual([])
  expect(await p.evaluate(async () => [(window as unknown as { abgemeldet: boolean }).abgemeldet, await caches.has('proof-fotos')])).toEqual([true, false])
  await p.unroute('**/storage/v1/object/photos/**')
  const versuche: string[] = []; p.on('request', (r) => { if (r.url().includes('/object/photos/')) versuche.push(r.url()) })
  await p.getByRole('button', { name: 'Anmelden' }).click(); await p.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
  await p.locator('#aMail').fill('b@test.de'); await p.keyboard.press('Enter'); await p.locator('#aPass').fill('geheim12'); await p.keyboard.press('Enter')
  await expect(p.locator('#home h1')).toBeVisible()
  await p.waitForTimeout(500)
  expect(versuche).toEqual([])
  await ctx.close()
})

test('Fotos: Listen laden kleine Bilder, groß erst beim Öffnen, und jedes nur einmal', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: GEBAUT }), p = await ctx.newPage()
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }), b = await konto({ email: 'b@test.de', password: 'x', name: 'Ben' }), uid = s.user.id
  await lege({ ...club(uid, b.user.id), training_prefs: [{ user_id: uid, data: {} }], plan_sessions: [training(uid)] }); await angemeldet(p, s)
  await p.goto('/login'); await p.evaluate(async () => { const r = (await navigator.serviceWorker.ready).active!; if (r.state !== 'activated') await new Promise((x) => r.addEventListener('statechange', x, { once: true })) })
  await p.goto('/post')
  await p.getByRole('button', { name: 'Foto aufnehmen' }).click(); await p.getByRole('button', { name: 'Posten' }).click()
  await expect.poll(async () => (await db()).posts.length).toBe(1)
  const { id } = (await db()).posts[0], groesse = async (n: string) => { const r = await fetch(`${DB}/storage/v1/object/sign/photos/${uid}/${id}/${n}.jpg`); return r.ok ? (await r.arrayBuffer()).byteLength : 0 }
  expect(await groesse('klein')).toBeGreaterThan(0)
  expect(await groesse('klein')).toBeLessThan(await groesse('back'))
  const geladen: string[] = []; ctx.on('request', (r) => { if (r.method() === 'GET' && r.url().includes('/object/sign/')) geladen.push(new URL(r.url()).pathname.split('/').pop()!) })
  await p.goto('/buch/g')
  await expect(p.locator('.wochenraster img')).toHaveCount(1)
  await expect.poll(() => p.locator('.wochenraster img').evaluate((i: HTMLImageElement) => i.src.includes('klein.jpg') && i.naturalWidth > 0)).toBe(true)
  await p.locator('.wochenraster .bild').first().click()
  await expect.poll(() => p.locator('#foto .gross').evaluate((i: HTMLImageElement) => i.src.includes('back.jpg') && i.naturalWidth > 0)).toBe(true)
  await p.waitForTimeout(300); geladen.length = 0
  await p.evaluate(() => { const k = 'fitnessbuch.cache', c = JSON.parse(localStorage.getItem(k)!); c.clientState.queries = c.clientState.queries.filter((q: { queryKey: string[] }) => q.queryKey[0] !== 'photo'); localStorage.setItem(k, JSON.stringify(c)) })
  await p.goto('/gruppen')
  await expect.poll(() => p.locator('#club .cover img').evaluate((i: HTMLImageElement) => i.naturalWidth > 0)).toBe(true)
  const vomServer = await p.evaluate(() => performance.getEntriesByType('resource').filter((e) => e.name.includes('/object/sign/') && (e as PerformanceResourceTiming).workerStart === 0).length)
  expect(vomServer).toBe(0)
  await ctx.close()
})

test('Profilbild, das keins ist: klare Meldung statt „etwas ist schiefgelaufen“', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: '🔥 Mia' }); await lege({ training_prefs: [{ user_id: s.user.id, data: {} }] }); await angemeldet(p, s)
  await p.goto('/account/einstellungen/profil')
  await expect(p.locator('.bildwahl .av')).toHaveText('🔥')
  await p.locator('.bildwahl input').setInputFiles({ name: 'urlaub.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('%PDF-1.7 kein Bild') })
  await expect(p.getByText(/Dieses Bild kann Proof nicht öffnen/)).toBeVisible()
  expect((await db()).profiles[0].avatar_path).toBeNull()
})

test('Stempel wild tippen: am Ende stimmt, was man sieht, auch bei langsamem Netz', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }), b = await konto({ email: 'b@test.de', password: 'x', name: 'Ben' }), uid = s.user.id
  await lege({ ...club(uid, b.user.id), training_prefs: [{ user_id: uid, data: {} }], posts: [foto('f', b.user.id, heute)] }); await datei(`${b.user.id}/f/back.jpg`, Buffer.from('foto')); await angemeldet(p, s)
  let n = 0
  await p.route('**/rest/v1/stamps*', async (r) => { if (r.request().method() !== 'GET') await new Promise((x) => setTimeout(x, [220, 20, 140, 5][n++ % 4])); await r.continue() })
  await p.goto('/')
  await p.locator('#home').getByRole('button', { name: /^Foto von Ben/ }).click()
  const knopf = p.getByRole('button', { name: 'STARK' })
  await knopf.evaluate(async (k: HTMLElement) => { for (let i = 0; i < 9; i++) { k.click(); await new Promise((r) => setTimeout(r, 25)) } })
  await expect(knopf).toHaveAttribute('aria-pressed', 'true')
  await p.waitForTimeout(1500)
  expect((await db()).stamps.map((x: { kind: string }) => x.kind)).toEqual(['stark'])
  await expect(knopf).toHaveAttribute('aria-pressed', 'true')
  await expect(p.getByText('schiefgelaufen')).toBeHidden()
})

test('falsches Google-Konto beim Einrichten: man kommt wieder raus', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x' }); await angemeldet(p, s)
  await p.goto('/')
  await expect(p.getByText('Wie heißt du?')).toBeVisible()
  await p.getByRole('button', { name: 'Abmelden' }).click()
  await expect(p).toHaveURL(/\/login$/)
  await expect(p.getByRole('button', { name: 'Los geht’s' })).toBeVisible()
})

test('Handy quer: die App bittet ums Zurückdrehen und verliert nichts', async ({ page: p }) => {
  await p.goto('/login'); await p.getByRole('button', { name: 'Los geht’s' }).click()
  await p.locator('#aName').fill('Mia')
  await p.setViewportSize({ width: 844, height: 390 })
  await expect(p.getByText('Dreh dein Handy')).toBeVisible()
  await p.setViewportSize({ width: 390, height: 844 })
  await expect(p.getByText('Dreh dein Handy')).toBeHidden()
  await expect(p.locator('#aName')).toHaveValue('Mia')
})

test('Kamera nach einem Anruf: das Bild kommt zurück', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }); await lege({ training_prefs: [{ user_id: s.user.id, data: {} }] }); await angemeldet(p, s)
  await p.goto('/post')
  await expect(p.getByRole('button', { name: 'Foto aufnehmen' })).toBeEnabled()
  // das Handy nimmt der App die Kamera weg
  await p.evaluate(() => { const v = document.querySelector('video')!; (v.srcObject as MediaStream).getTracks().forEach((t) => t.stop()); document.dispatchEvent(new Event('visibilitychange')) })
  await expect.poll(() => p.evaluate(() => (document.querySelector('video')?.srcObject as MediaStream | null)?.getVideoTracks()[0]?.readyState)).toBe('live')
  await p.getByRole('button', { name: 'Foto aufnehmen' }).click()
  await expect(p.getByRole('button', { name: 'Posten' })).toBeVisible()
})

test('gebaute App: läuft mit den Schutz-Kopfzeilen, ohne dass etwas blockiert wird', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: GEBAUT }), p = await ctx.newPage(), blockiert: string[] = []
  p.on('console', (m) => { if (/Content Security Policy|Permissions policy/i.test(m.text())) blockiert.push(m.text()) })
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }); await lege({ training_prefs: [{ user_id: s.user.id, data: {} }], plan_sessions: [training(s.user.id)], posts: [foto('f', s.user.id, tag(-1))] }); await datei(`${s.user.id}/f/back.jpg`, Buffer.from('foto'))
  const kopf = (await p.goto('/login'))!.headers()
  expect(kopf['content-security-policy']).toContain("frame-ancestors 'none'")
  expect(kopf['x-content-type-options']).toBe('nosniff')
  await angemeldet(p, s)
  for (const pfad of ['/', '/plan', '/gruppen', '/account', '/account/einstellungen/licht', '/coach', '/training', '/regeln']) { await p.goto(pfad); await p.waitForTimeout(250) }
  await p.goto('/post'); await p.getByRole('button', { name: 'Foto aufnehmen' }).click(); await p.getByRole('button', { name: 'Posten' }).click()
  await expect.poll(async () => (await db()).posts.length).toBe(2)
  expect(blockiert).toEqual([])
  await ctx.close()
})

test('Nutzungsregeln: vor dem Account zu lesen, mit dem Weg, ein Foto zu melden', async ({ page: p }) => {
  await p.goto('/regeln')
  await expect(p.getByRole('heading', { name: 'Nutzungsregeln' })).toBeVisible()
  await expect(p.getByText(/app\.proof\.support@gmail\.com/).first()).toBeVisible()
  await p.goto('/login'); await p.getByRole('button', { name: 'Anmelden' }).click()
  await p.getByRole('button', { name: 'Nutzungsregeln' }).click()
  await expect(p.getByRole('dialog', { name: 'Nutzungsregeln' })).toBeVisible()
})

test('vertippte Adresse: Home statt einer leeren Seite', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }); await lege({ training_prefs: [{ user_id: s.user.id, data: {} }] }); await angemeldet(p, s)
  await p.goto('/gibt/es/nicht')
  await expect(p.locator('#home h1')).toBeVisible()
})

test('angemeldet an einem Pausentag: sofort loslegen, und das Training führt sauber bis zum Foto', async ({ page: p }) => {
  test.setTimeout(90_000)
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }), uid = s.user.id, morgen = tag(1)
  const z = (name: string, wdh: string) => ({ name, saetze: 2, wdh, g: 'x', m: 'x' })
  const details = { art: 'kraft', namen: ['Ganzkörper'], min: 60, dauer: 60, zeit: 60, zahl: 3, warm: 5, bloecke: [[z('Beinpresse', '8–12'), z('Latzug', '8–12')], [z('Plank', '20 Sek.')]] }
  await lege({ training_prefs: [{ user_id: uid, data: { min: 60 } }], plan_sessions: [{ ...training(uid), weekday: wochentag(morgen), name: 'Ganzkörper', valid_from: heute, details }] }); await angemeldet(p, s)
  await p.goto('/')
  await expect(p.locator('#home').getByText(/^Dein erstes Training ist am /)).toBeVisible()
  await p.getByRole('button', { name: 'Heute loslegen' }).click()
  await expect(p).toHaveURL(/\/training$/)
  // vorgezogen nur diese Woche, danach gilt wieder der normale Plan
  const zeilen = (await db()).plan_sessions as { weekday: number; valid_from: string; valid_to: string | null }[]
  expect(zeilen.some((x) => x.weekday === wochentag(heute) && x.valid_from === heute && x.valid_to)).toBe(true)
  expect(zeilen.some((x) => x.weekday === wochentag(morgen) && x.valid_to === null)).toBe(true)

  const tm = p.locator('#tm'), tipp = tm.locator('.tm-tipp').first(), gesehen: string[] = []
  await expect(tipp).toHaveText(/^Im Wechsel mit: Latzug\. Ziel: 8–12\./)
  while (!(await tm.getByRole('button', { name: 'Foto machen' }).isVisible())) {
    const titel = await tm.locator('h1').innerText(), text = await tipp.innerText()
    gesehen.push(titel.replace(/\s+/g, ' ')); expect(text).not.toContain('..')
    // bei einer Übung ohne Gewicht stellt der Regler auch im zweiten Satz die Sekunden
    if (titel.startsWith('Plank')) await expect(tm.locator('.tm-werte [aria-pressed=true]')).toContainText('Sekunden')
    await tm.getByRole('button', { name: 'Satz geschafft' }).click()
    const pause = tm.getByRole('button', { name: 'Pause beenden' }); if (await pause.isVisible()) await pause.click()
  }
  expect(gesehen).toEqual(['Beinpresse Satz 1 von 2', 'Latzug Satz 1 von 2', 'Beinpresse Satz 2 von 2', 'Latzug Satz 2 von 2', 'Plank Satz 1 von 2', 'Plank Satz 2 von 2'])
})

test('neues Training: sagt, dass es jede Woche gilt, und hat am Ende einen Knopf', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }); await lege({ training_prefs: [{ user_id: s.user.id, data: { min: 60 } }] }); await angemeldet(p, s)
  await p.goto('/')
  await p.locator('#home .kopf button').first().click(); await p.getByRole('menuitem', { name: 'Training planen' }).click()
  await expect(p.getByText('Gilt ab jetzt jede Woche.')).toBeVisible()
  await p.getByRole('dialog').getByRole('button', { name: 'Krafttraining', exact: true }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Fertig', exact: true }).click()
  await expect(p.getByRole('dialog')).toBeHidden()
  await expect.poll(async () => ((await db()).plan_sessions[0]?.details as { zeit: number } | undefined)?.zeit).toBe(60)
})

test('Einladen, wenn das Teilen-Menü nicht aufgeht: der Link liegt in der Zwischenablage', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }); await lege({ ...club(s.user.id), training_prefs: [{ user_id: s.user.id, data: {} }] }); await angemeldet(p, s)
  await p.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'share', { value: async () => { throw new DOMException('nein', 'NotAllowedError') } }) })
  await p.goto('/gruppen')
  await p.locator('#club').getByRole('button', { name: 'Einladen' }).click()
  await expect(p.getByText('Link kopiert')).toBeVisible()
  expect(await p.evaluate(() => navigator.clipboard.readText())).toMatch(/\/einladung\/[0-9a-f]{32}$/)
  // geht auch das nicht ohne neuen Fingertipp, bleibt ein Knopf, und danach ist der Link da
  await p.evaluate(() => { let n = 0; const echt = navigator.clipboard.writeText.bind(navigator.clipboard); navigator.clipboard.writeText = async (t) => { if (!n++) throw new DOMException('nein', 'NotAllowedError'); return echt(t) } })
  await p.waitForTimeout(1700)
  await p.locator('#club').getByRole('button', { name: 'Einladen' }).click()
  await p.locator('.toast').getByRole('button', { name: 'Einladen' }).click()
  await expect(p.getByText('Link kopiert. Schick ihn deinen Freunden.')).toBeVisible()
})

test('Passwort vergessen: Code aus der Mail oder der Link daraus, beides gilt einmal', async ({ browser, page: p }) => {
  const mia = await konto({ email: 'mia@test.de', password: 'vergessen', name: 'Mia' }); await lege({ training_prefs: [{ user_id: mia.user.id, data: {} }] })
  const anmelden = async (s: Page, passwort?: string) => {
    await s.goto('/login'); await s.getByRole('button', { name: 'Anmelden' }).click(); await s.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
    await s.locator('#aMail').fill('mia@test.de'); await s.keyboard.press('Enter')
    if (passwort) { await s.locator('#aPass').fill(passwort); await s.keyboard.press('Enter') }
  }
  await anmelden(p)
  await p.getByRole('button', { name: 'Passwort vergessen?' }).click()
  await expect(p.getByText(/^Gibt es mit mia@test\.de einen Account, ist dein Code gleich da/)).toBeVisible()
  // nicht gleich noch eine Mail, auch nicht über den Umweg zurück
  await expect(p.getByRole('button', { name: /^Neuer Code in \d+ s$/ })).toBeDisabled()
  await p.getByRole('button', { name: 'Zurück' }).click(); await p.getByRole('button', { name: 'Passwort vergessen?' }).click()
  const mails = async () => ((await aufrufe()) as { name: string; link: string }[]).filter((m) => m.name === 'recover')
  expect(await mails()).toHaveLength(1)

  // das iPhone hat die App beendet, während man in den Mails war
  await p.reload()
  const code = p.getByLabel('Code aus der Mail')
  await expect(code).toBeVisible(); await expect(p.getByText(/^Schritt/)).toHaveCount(0)
  await code.fill('111111')
  await expect(p.getByRole('alert')).toBeVisible()
  await code.fill('123456')
  await expect(p.getByRole('heading', { name: 'Neues Passwort' })).toBeVisible()
  await p.getByLabel('Mindestens 8 Zeichen').fill('ausDemCode1'); await p.getByRole('button', { name: 'Speichern' }).click()
  await expect(p.getByText('Dein Passwort ist gespeichert.')).toBeVisible()
  await p.getByRole('button', { name: 'Proof öffnen' }).click()
  await expect(p.locator('#home h1')).toBeVisible()

  // zweites Mal, am Computer über den Link aus der Mail
  const c = await (await browser.newContext()).newPage()
  await anmelden(c, 'ausDemCode1'); await expect(c.locator('#home h1')).toBeVisible(); await c.context().clearCookies(); await c.evaluate(() => localStorage.clear())
  await anmelden(c); await c.getByRole('button', { name: 'Passwort vergessen?' }).click(); await expect.poll(async () => (await mails()).length).toBe(2)

  // so steht er in supabase/templates/passwort.html
  const b = await (await browser.newContext()).newPage()
  await b.goto(`/passwort#${(await mails())[1].link}`)
  await b.getByLabel('Mindestens 8 Zeichen').fill('nochmalNeu1'); await b.getByRole('button', { name: 'Speichern' }).click()
  await expect(b.getByText('Dein Passwort ist gespeichert.')).toBeVisible()
  // der Code von derselben Mail ist damit verbraucht, das neue Passwort gilt
  await c.getByLabel('Code aus der Mail').fill('123456'); await expect(c.getByRole('alert')).toBeVisible()
  await c.evaluate(() => localStorage.clear()); await anmelden(c, 'nochmalNeu1')
  await expect(c.locator('#home h1')).toBeVisible()
})
