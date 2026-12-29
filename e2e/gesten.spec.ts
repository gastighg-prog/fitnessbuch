import { expect, test, type Page } from '@playwright/test'
import { db, konto, lege, leeren, tag, wisch, wochentag } from './hilfe.mjs'

// Was man von jeder App kennt: Blatt nach unten wegziehen, Zeile nach links wischen, Köpfe antippen.
const heute = tag(0), z = (name: string) => ({ name, saetze: 3, wdh: '8–12', g: 'x', m: 'x' })
const angemeldet = (p: Page, s: unknown) => p.addInitScript((x) => localStorage.setItem('sb-localhost-auth-token', x), JSON.stringify(s))
const namen = async () => ((await db()).plan_sessions[0].details as { bloecke: { name: string }[][] }).bloecke.flat().map((x) => x.name)

test.beforeEach(() => leeren())

async function blatt(p: Page) {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' })
  const details = { art: 'kraft', namen: ['Beine'], min: 45, dauer: 45, zeit: 45, zahl: 3, warm: 5, bloecke: [[z('Beinpresse')], [z('Beinstrecker')], [z('Wadenheben')]] }
  await lege({ training_prefs: [{ user_id: s.user.id, data: { min: 45 } }], plan_sessions: [{ id: 'p', user_id: s.user.id, weekday: wochentag(heute), sport: 'kraft', name: 'Beine', partner_ids: [], valid_from: heute, valid_to: null, details }] })
  await angemeldet(p, s)
  await p.goto('/plan')
  await p.locator('.szene').nth(wochentag(heute) - 1).getByRole('button', { name: 'Ändern' }).click()
  const b = p.getByRole('dialog', { name: 'Training ändern' })
  await expect(b).toBeVisible(); await p.waitForTimeout(450)
  return b
}

test('Übung wegwischen: kurz zeigt „Entfernen“, weit nimmt sie gleich raus, Rückgängig bringt sie an ihren Platz', async ({ page: p }) => {
  const b = await blatt(p), zeilen = b.locator('.uz'), reihe = () => zeilen.locator('strong').allInnerTexts()
  const mitte = async (i: number) => { const r = (await zeilen.nth(i).boundingBox())!; return r.y + 28 }
  expect(await reihe()).toEqual(['Beinpresse', 'Beinstrecker', 'Wadenheben'])

  // ein Stück: der Knopf bleibt stehen, Tippen auf die Zeile schließt ihn wieder, ohne sie zu öffnen
  let y = await mitte(1)
  await wisch(p, [300, y], [190, y + 4], 300)
  await expect(zeilen.nth(1)).toHaveClass(/wischt/)
  await zeilen.nth(1).locator('.nam').click({ position: { x: 150, y: 20 } })
  await expect(zeilen.nth(1)).not.toHaveClass(/wischt/); await expect(b.locator('.fein')).toHaveCount(0)

  // noch mal, und jetzt auf „Entfernen“
  await p.waitForTimeout(320)
  await wisch(p, [300, y], [190, y], 300)
  await zeilen.nth(1).locator('.weg').click()
  await expect.poll(reihe).toEqual(['Beinpresse', 'Wadenheben'])
  await p.locator('.toast').getByRole('button', { name: 'Rückgängig' }).click()
  await expect.poll(reihe).toEqual(['Beinpresse', 'Beinstrecker', 'Wadenheben'])
  await expect.poll(namen).toEqual(['Beinpresse', 'Beinstrecker', 'Wadenheben'])

  // weit: sofort weg. Die letzte Übung bleibt und rutscht zurück
  for (const rest of [2, 1]) { await p.waitForTimeout(350); y = await mitte(0); await wisch(p, [360, y], [40, y], 200); await expect(zeilen).toHaveCount(rest) }
  await p.waitForTimeout(350); y = await mitte(0); await wisch(p, [360, y], [40, y], 200)
  await expect(p.locator('.toast')).toContainText('Eine Übung'); await expect(zeilen).toHaveCount(1)
  await expect.poll(() => zeilen.first().locator('.oben2').evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).m41)).toBe(0)
  await expect.poll(namen).toEqual(['Wadenheben'])

  // ohne Wischen geht es auch: Zeile öffnen
  await b.getByRole('button', { name: 'Übung dazunehmen' }).click(); await b.locator('.kat button').first().click(); await expect(zeilen).toHaveCount(2)
  await zeilen.first().locator('.nam').click(); await b.getByRole('button', { name: 'Wadenheben entfernen' }).click()
  await expect(zeilen).toHaveCount(1)
})

test('Blatt: ein bisschen ziehen federt zurück, weit ziehen schließt, gescrollter Inhalt scrollt nur', async ({ page: p }) => {
  const b = await blatt(p), bogen = b.locator('.bogen'), oben = () => bogen.evaluate((e) => Math.round(e.getBoundingClientRect().top)), start = await oben()
  await wisch(p, [195, start + 20], [195, start + 70], 300)
  await expect.poll(oben).toBe(start); await expect(b).toBeVisible()

  await bogen.evaluate((e) => { e.scrollTop = 120 })
  await wisch(p, [195, start + 200], [195, start + 260], 200)
  await expect(b).toBeVisible(); expect(await oben()).toBe(start)

  await bogen.evaluate((e) => { e.scrollTop = 0 })
  await wisch(p, [195, start + 20], [195, start + 330], 250)
  await expect(b).toBeHidden()
  // und es geht danach ganz normal wieder auf
  await p.locator('.szene').nth(wochentag(heute) - 1).getByRole('button', { name: 'Ändern' }).click()
  await expect(b).toBeVisible(); await expect.poll(oben).toBe(start)
})

test('Termin: Zeilen ausfüllen, danach zeigen die Köpfe, wer dabei ist', async ({ page: p }) => {
  const s = await konto({ email: 'a@test.de', password: 'x', name: 'Mia' }), leo = await konto({ email: 'b@test.de', password: 'x', name: 'Leo' }), ids = [s.user.id, leo.user.id]
  await lege({ training_prefs: [{ user_id: s.user.id, data: { min: 45 } }], groups: [{ id: 'g', name: 'Crew', crest_color: 'blau', crest_icon: 'blitz', created_by: ids[0], created_at: `${tag(-9)}T08:00:00Z` }], group_members: ids.map((user_id) => ({ group_id: 'g', user_id, joined_on: tag(-9) })) })
  await angemeldet(p, s)
  await p.goto('/gruppen/g/kalender?neu=1')
  const f = p.getByRole('form', { name: 'Termin eintragen' })
  await f.getByText('Titel', { exact: true }).click(); await p.keyboard.type('Parkrunde') // die ganze Zeile führt ins Feld
  await f.getByLabel('Art').selectOption('rennen'); await expect(f.getByText('Rennen').first()).toBeVisible()
  await f.getByLabel('Wann').fill(`${tag(3)}T17:30`)
  await f.getByRole('button', { name: 'Speichern' }).click()
  const karte = p.getByRole('dialog').locator('.termin', { hasText: 'Parkrunde' })
  await expect(karte).toContainText('17:30')
  const e = (await db()).group_events[0] as { id: string; kind: string }
  expect(e.kind).toBe('rennen')
  await lege({ event_rsvps: ids.map((user_id) => ({ event_id: e.id, user_id })) })
  await p.reload()
  const koepfe = karte.getByRole('button', { name: /sind dabei$/ })
  await expect(karte.locator('.werliste p')).toHaveCSS('height', '0px')
  await koepfe.click()
  await expect(koepfe).toHaveAttribute('aria-expanded', 'true')
  await expect.poll(() => karte.locator('.werliste').evaluate((x) => x.clientHeight)).toBeGreaterThan(14)
  await expect(karte.locator('.werliste')).toHaveText(/Leo/)
})
