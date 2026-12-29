import { expect, test, type Page } from '@playwright/test'
import { APP, db, GEBAUT, konto, lege, leeren, tag } from './hilfe.mjs'

const schritt = (p: Page) => p.locator('.schritt:not([inert])')
const weiter = (p: Page) => p.getByRole('button', { name: 'Weiter', exact: true }).click()
interface Zeile { weekday: number; name: string; valid_to: string | null; details: { fest?: boolean; min: number } }
/** Was ab jetzt auf Dauer gilt: "2 Tennis 90" */
const plan = async () => ((await db()).plan_sessions as Zeile[]).filter((z) => z.valid_to === null).sort((a, b) => a.weekday - b.weekday)
const fest = async () => (await plan()).filter((z) => z.details.fest).map((z) => `${z.weekday} ${z.name} ${z.details.min}`)
test.beforeEach(() => leeren())

test('eigener Sport beim Start: steht im Plan und bleibt, wenn der Plan neu gebaut wird', async ({ page: p }) => {
  p.on('pageerror', (e) => { throw e })
  await p.goto('/')
  await p.getByRole('button', { name: 'Los geht’s' }).click()
  await schritt(p).getByLabel('Dein Name').fill('Tom'); await weiter(p)
  await schritt(p).getByLabel('Tag').fill('14'); await schritt(p).getByLabel('Monat').fill('03'); await schritt(p).getByLabel('Jahr').fill('2008'); await weiter(p)
  await schritt(p).getByRole('button', { name: /^Muskeln aufbauen/ }).click(); await weiter(p)
  await schritt(p).getByRole('button', { name: 'Tennis' }).click()
  await expect(p.getByRole('button', { name: 'Wähl die Tage dazu' })).toBeVisible()
  await schritt(p).getByRole('button', { name: 'Dienstag' }).click(); await schritt(p).getByRole('button', { name: 'Donnerstag' }).click()
  await schritt(p).getByRole('button', { name: 'Eigene …' }).click(); await p.keyboard.type('Rollhockey'); await p.keyboard.press('Enter')
  await schritt(p).getByRole('button', { name: 'Samstag' }).click(); await schritt(p).getByRole('button', { name: '120 Min.' }).click(); await weiter(p)
  await schritt(p).getByRole('button', { name: /^Fitnessstudio/ }).click(); await weiter(p)
  await schritt(p).getByRole('button', { name: 'Bankdrücken' }).click(); await weiter(p)
  await p.getByRole('button', { name: 'Ohne Extras weiter' }).click()
  await expect(schritt(p).getByText('Tennis: Di, Do. Rollhockey: Sa. Reicht dir das? Dann geh einfach weiter.')).toBeVisible()
  await schritt(p).getByRole('button', { name: 'Mittwoch' }).click(); await schritt(p).getByRole('button', { name: 'Freitag' }).click(); await weiter(p)
  await p.getByRole('button', { name: 'Weiter mit E-Mail' }).click()
  await schritt(p).getByLabel('E-Mail').fill('tom@test.de'); await weiter(p)
  await schritt(p).getByLabel('Mindestens 8 Zeichen').fill('training123')
  await p.getByRole('button', { name: 'Konto erstellen' }).click()
  await expect(schritt(p).getByText('ein Multitalent.')).toBeVisible()
  await p.getByRole('button', { name: 'Proof öffnen' }).click()
  await expect(p.locator('#home h1')).toBeVisible()
  const SPORT = ['2 Tennis 90', '4 Tennis 90', '6 Rollhockey 120']
  expect(await fest()).toEqual(SPORT)
  // Mittwoch liegt zwischen zwei Tennistagen: keine schweren Beine
  expect((await plan()).map((z) => z.name)).toEqual(['Tennis', 'Oberkörper', 'Tennis', 'Unterkörper', 'Rollhockey'])

  // Coach baut um: der Sport bleibt, wo er ist
  await p.goto('/coach')
  await p.getByLabel('Nachricht an den Coach').fill('freitag geht nicht mehr'); await p.keyboard.press('Enter')
  await p.getByRole('button', { name: 'Montag', exact: true }).click()
  await p.getByRole('button', { name: 'So übernehmen' }).click()
  await expect.poll(async () => (await plan()).map((z) => z.weekday)).toEqual([1, 2, 3, 4, 6])
  expect(await fest()).toEqual(SPORT)

  // dieselben Fragen in den Einstellungen: der Sport ist schon ausgefüllt
  await p.goto('/account/einstellungen/plan')
  await weiter(p)
  await expect(schritt(p).getByRole('button', { name: 'Tennis Di, Do' })).toHaveAttribute('aria-pressed', 'true')
  await schritt(p).getByRole('button', { name: 'Rollhockey Sa' }).click(); await schritt(p).getByRole('button', { name: 'Rollhockey Sa' }).click(); await weiter(p)
  for (let i = 0; i < 2; i++) await weiter(p)
  await p.getByRole('button', { name: 'Ohne Extras weiter' }).click(); await weiter(p)
  await p.getByRole('button', { name: 'So übernehmen' }).click()
  await expect.poll(fest).toEqual(['2 Tennis 90', '4 Tennis 90'])
  expect((await plan()).map((z) => z.weekday)).toEqual([1, 2, 3, 4])
})

test('Sport über den Plan dazu: bleibt an seinem Tag, wenn der Coach umbaut', async ({ page: p }) => {
  const s = await konto({ email: 'g@test.de', password: 'x', name: 'Mia' })
  await lege({ training_prefs: [{ user_id: s.user.id, data: { mode: 'studio', days: [0] } }] })
  await p.addInitScript((x) => localStorage.setItem('sb-localhost-auth-token', x), JSON.stringify(s))
  await p.goto(`${APP}/plan`)
  await p.locator('.bu-tage').getByRole('button', { name: /^Donnerstag/ }).click()
  await p.locator('.szene').nth(3).getByRole('button', { name: 'Training planen' }).click()
  await p.getByRole('dialog').getByRole('button', { name: 'Tennis' }).click()
  await expect.poll(fest).toEqual(['4 Tennis 45'])
  await p.goto('/coach')
  await p.getByLabel('Nachricht an den Coach').fill('3 mal pro woche'); await p.keyboard.press('Enter')
  await p.getByRole('button', { name: 'So übernehmen' }).click()
  await expect.poll(async () => (await plan()).length).toBe(3)
  expect(await fest()).toEqual(['4 Tennis 45'])
})

test('gebaute App: fragt auf Home von selbst nach Mitteilungen, ein Tipp schaltet sie ein', async ({ browser }) => {
  const ctx = await browser.newContext({ baseURL: GEBAUT }), p = await ctx.newPage()
  p.on('pageerror', (e) => { throw e })
  const s = await konto({ email: 'g@test.de', password: 'x', name: 'Mia' })
  await lege({ training_prefs: [{ user_id: s.user.id, data: {} }], app_settings: [{ key: 'vapid_public_key', value: 'AQID' }] })
  // ein Handy, das noch nie gefragt wurde
  await p.addInitScript(() => {
    let recht = 'default', abo: unknown = null
    Object.defineProperty(Notification, 'permission', { get: () => recht })
    Notification.requestPermission = async () => (recht = 'granted') as NotificationPermission
    PushManager.prototype.getSubscription = async () => abo as PushSubscription | null
    PushManager.prototype.subscribe = async () => (abo = { endpoint: 'https://push.test/mia', toJSON: () => ({ keys: { p256dh: 'x', auth: 'y' } }), unsubscribe: async () => true }) as unknown as PushSubscription
  })
  await p.goto('/login')
  await p.evaluate(async (x) => { localStorage.setItem('sb-localhost-auth-token', x); const a = (await navigator.serviceWorker.ready).active!; if (a.state !== 'activated') await new Promise((r) => a.addEventListener('statechange', r, { once: true })) }, JSON.stringify(s))
  await p.goto('/')
  const frage = p.getByRole('dialog', { name: 'Mitteilungen einschalten?' })
  await frage.getByRole('button', { name: 'Später' }).click()
  await expect(frage).toBeHidden()
  await p.reload()
  await expect(p.locator('#home h1')).toBeVisible(); await p.waitForTimeout(2000)
  await expect(frage).toBeHidden()

  // drei Tage später
  await p.evaluate((d) => localStorage.setItem('proof.mitteilungen', `1 ${d}`), tag(-3))
  await p.reload()
  await frage.getByRole('button', { name: 'Einschalten' }).click()
  await expect(frage.getByText('Mitteilungen sind an.')).toBeVisible()
  await expect(frage).toBeHidden()
  expect((await db()).push_subscriptions).toMatchObject([{ user_id: s.user.id, endpoint: 'https://push.test/mia' }])
})
