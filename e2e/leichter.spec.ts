import { expect, test, type Page } from '@playwright/test'
import { db, konto, lege, leeren, tag, wochentag } from './hilfe.mjs'

const heute = tag(0), morgen = (wochentag(heute) % 7) + 1
const zug = (name: string) => ({ m: 'pv', name, saetze: 3, wdh: '5–8', g: 'pull', tipp: '' }), druck = { m: 'h', name: 'Liegestütze', saetze: 3, wdh: '8–12', g: 'push', tipp: '' }
interface Zeile { weekday: number; valid_from: string; valid_to: string | null; details: { bloecke: { name: string }[][] } }
/** Übungen, die ab jetzt gelten, je Wochentag */
const gilt = async () => Object.fromEntries(((await db()).plan_sessions as Zeile[]).filter((z) => z.valid_to === null).map((z) => [z.weekday, z.details.bloecke.flat().map((x) => x.name)]))
test.beforeEach(() => leeren())

async function bereit(p: Page) {
  p.on('pageerror', (e) => { throw e })
  const s = await konto({ email: 'g@test.de', password: 'x', name: 'Mia' }), basis = { user_id: s.user.id, sport: 'kraft', partner_ids: [], valid_from: tag(-7), valid_to: null }
  const details = { art: 'kraft', namen: ['Oberkörper'], min: 45, dauer: 45, warm: 5, zahl: 2, bloecke: [[zug('Klimmzüge')], [druck]] }
  await lege({ training_prefs: [{ user_id: s.user.id, data: { mode: 'studio' } }], plan_sessions: [{ ...basis, id: 'a', weekday: wochentag(heute), name: 'Oberkörper', details }, { ...basis, id: 'b', weekday: morgen, name: 'Ganzkörper', details }] })
  await p.addInitScript((x) => localStorage.setItem('sb-localhost-auth-token', x), JSON.stringify(s))
}
const titel = (p: Page) => p.locator('#tm h1')

test('Zu schwer mitten im Training: leichtere Übung gilt sofort und im ganzen Plan, Rückgängig holt die alte zurück', async ({ page: p }) => {
  await bereit(p)
  await p.goto('/training')
  await p.getByRole('button', { name: 'Satz geschafft' }).click(); await p.getByRole('button', { name: 'Pause beenden' }).click()
  await expect(titel(p)).toHaveText('Klimmzüge Satz 2 von 3')
  await p.getByRole('button', { name: 'Zu schwer?' }).click()
  const blatt = p.getByRole('dialog', { name: 'Zu schwer?' })
  await expect(blatt.getByText('Häng ein Gummiband an die Stange')).toBeVisible()
  await blatt.getByRole('button', { name: 'Latzug' }).click()
  await expect(titel(p)).toHaveText('Latzug Satz 2 von 3')
  await expect.poll(gilt).toEqual({ [wochentag(heute)]: ['Latzug', 'Liegestütze'], [morgen]: ['Latzug', 'Liegestütze'] })
  // neu geladen: der erste Satz ist nicht verloren
  await p.reload()
  await expect(titel(p)).toHaveText('Latzug Satz 2 von 3')
  await p.getByRole('button', { name: 'Satz geschafft' }).click(); await p.getByRole('button', { name: 'Pause beenden' }).click()

  await p.getByRole('button', { name: 'Zu schwer?' }).click()
  await expect(blatt.getByText('Nimm weniger Gewicht.')).toBeVisible()
  await blatt.getByRole('button', { name: 'Schließen' }).last().click()
  await p.getByRole('button', { name: 'Satz geschafft' }).click(); await p.getByRole('button', { name: 'Pause beenden' }).click()
  // jetzt die Liegestütze, und doch wieder zurück
  await p.getByRole('button', { name: 'Zu schwer?' }).click()
  await blatt.getByRole('button', { name: 'Erhöhte Liegestütze' }).click()
  await expect(titel(p)).toHaveText('Erhöhte Liegestütze Satz 1 von 3')
  await p.getByRole('button', { name: 'Rückgängig' }).click()
  await expect(titel(p)).toHaveText('Liegestütze Satz 1 von 3')
  await expect.poll(gilt).toEqual({ [wochentag(heute)]: ['Latzug', 'Liegestütze'], [morgen]: ['Latzug', 'Liegestütze'] })
})

test('Zu schwer ohne Netz: gilt für heute, sagt es ehrlich, und das Training läuft weiter', async ({ page: p, context }) => {
  await bereit(p)
  await p.goto('/training')
  await expect(titel(p)).toHaveText('Klimmzüge Satz 1 von 3')
  await p.getByRole('button', { name: 'Zu schwer?' }).click()
  await context.setOffline(true)
  await p.getByRole('dialog', { name: 'Zu schwer?' }).getByRole('button', { name: 'Negative Klimmzüge' }).click()
  await expect(titel(p)).toHaveText('Negative Klimmzüge Satz 1 von 3')
  await expect(p.getByText('Getauscht, aber nur für heute.')).toBeVisible()
  await context.setOffline(false)
  await p.reload()
  await expect(titel(p)).toHaveText('Negative Klimmzüge Satz 1 von 3')
  expect((await gilt())[morgen]).toEqual(['Klimmzüge', 'Liegestütze'])
})

test('Zu schwer im Plan: Übung antippen, leichtere wählen', async ({ page: p }) => {
  await bereit(p)
  await p.goto('/plan')
  await p.locator('#plan').getByRole('button', { name: 'Klimmzüge, so geht es' }).click()
  await p.getByRole('dialog', { name: 'Klimmzüge' }).getByRole('button', { name: 'Zu schwer?' }).click()
  await p.getByRole('dialog', { name: 'Zu schwer?' }).getByRole('button', { name: 'Rudern mit gebeugten Knien' }).click()
  await expect(p.locator('#plan').getByRole('button', { name: 'Rudern mit gebeugten Knien, so geht es' })).toBeVisible()
  await expect.poll(gilt).toEqual({ [wochentag(heute)]: ['Rudern mit gebeugten Knien', 'Liegestütze'], [morgen]: ['Rudern mit gebeugten Knien', 'Liegestütze'] })
})
