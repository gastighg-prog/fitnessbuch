// Gemeinsames für Browser-Tests gegen den Nachbau (e2e/fake-supabase.mjs)
import { chromium } from '@playwright/test'

export const APP = process.env.APP_URL ?? `http://localhost:${process.env.APP_PORT ?? 5190}`, GEBAUT = `http://localhost:${Number(process.env.APP_PORT ?? 5190) + 1}`, DB = process.env.FAKE_URL ?? `http://localhost:${process.env.FAKE_PORT ?? 54399}`
export const EDGE = process.env.CHROME_PATH ?? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
export const tag = (n) => { const d = new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date())}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) }
export const wochentag = (d) => ((new Date(`${d}T12:00:00Z`).getUTCDay() + 6) % 7) + 1
const post = (pfad, body, kopf = {}) => fetch(DB + pfad, { method: 'POST', body: body instanceof Buffer ? body : JSON.stringify(body), headers: kopf }).then((r) => r.json())
export const leeren = () => post('/_test/leeren', {})
export const lege = (tabellen) => post('/_test/db', tabellen)
export const db = () => fetch(DB + '/_test/db').then((r) => r.json())
export const aufrufe = () => fetch(DB + '/_test/aufrufe').then((r) => r.json())
export const konto = (k) => post('/_test/konto', k)
/** wie „Confirm email“ bei Supabase: neue Konten brauchen den Code 123456 */
export const mailcode = () => post('/_test/mailcode', { an: true })
export const datei = (pfad, inhalt) => post(`/_test/datei?pfad=${encodeURIComponent(pfad)}`, inhalt)

export async function starte(optionen = {}) {
  const browser = await chromium.launch({ executablePath: EDGE, args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'] })
  return { browser, seite: (o) => neueSeite(browser, { ...optionen, ...o }) }
}
/** Seite in Handygröße; sitzung meldet das Konto gleich an. Fehler in der Seite landen in seite.fehler. */
export async function neueSeite(browser, { breite = 390, hoehe = 844, dunkel = true, sitzung, ruhig = false, touch = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: breite, height: hoehe }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch, colorScheme: dunkel ? 'dark' : 'light', reducedMotion: ruhig ? 'reduce' : 'no-preference', permissions: ['camera', 'clipboard-read', 'clipboard-write'], locale: 'de-DE' })
  if (sitzung) await ctx.addInitScript(([k, v]) => { if (!localStorage.getItem('test.da')) { localStorage.setItem(k, v); localStorage.setItem('test.da', '1') } }, ['sb-localhost-auth-token', JSON.stringify(sitzung)])
  const seite = await ctx.newPage()
  seite.fehler = []
  seite.on('pageerror', (e) => seite.fehler.push(e.message))
  seite.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) seite.fehler.push(m.text().slice(0, 300)) })
  return seite
}

/** Mit dem Finger ziehen; ms ist die Dauer, danach sofort loslassen */
export async function wisch(p, [x1, y1], [x2, y2], ms = 160) {
  const c = await p.context().newCDPSession(p), n = Math.max(4, Math.round(ms / 16)), sende = (type, x, y) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] })
  await sende('touchStart', x1, y1)
  for (let i = 1; i <= n; i++) { await sende('touchMove', x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n); await p.waitForTimeout(12) }
  await sende('touchEnd')
  await c.detach()
}
