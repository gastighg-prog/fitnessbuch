import { defineConfig } from '@playwright/test'

// Läuft ohne Docker: e2e/fake-supabase.mjs spielt die Datenbank. Browser über CHROME_PATH, sonst das installierte Chrome.
// Sind die Anschlüsse belegt oder laufen mehrere Teile gleichzeitig (--shard=1/3): FAKE_PORT und APP_PORT auf andere setzen
const FAKE = Number(process.env.FAKE_PORT ?? 54399), APP = Number(process.env.APP_PORT ?? 5190), GEBAUT = APP + 1, ORDNER = `node_modules/.cache/e2e-${APP}`
const env = { VITE_SUPABASE_URL: `http://localhost:${FAKE}`, VITE_SUPABASE_ANON_KEY: 'test', VITE_CACHE: `${ORDNER}-vite` }
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 1, // alle Tests teilen sich einen Nachbau
  fullyParallel: true, // damit --shard einzelne Tests aufteilt, nicht ganze Dateien
  use: {
    baseURL: `http://localhost:${APP}`,
    channel: process.env.CHROME_PATH ? undefined : 'chrome',
    launchOptions: {
      executablePath: process.env.CHROME_PATH,
      args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    },
    permissions: ['camera', 'clipboard-read', 'clipboard-write'],
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    locale: 'de-DE',
    timezoneId: 'Europe/Berlin',
  },
  webServer: [
    { command: 'node e2e/fake-supabase.mjs', port: FAKE, reuseExistingServer: false },
    // nie einen laufenden Server übernehmen: der Nachbau könnte veraltet sein, die App könnte über .env.local an der echten Datenbank hängen
    { command: `npx vite --port ${APP} --strictPort`, url: `http://localhost:${APP}`, reuseExistingServer: false, env },
    // gebaut, denn den Service Worker gibt es nur dort
    { command: `npx vite build --outDir ${ORDNER} && npx vite preview --outDir ${ORDNER} --port ${GEBAUT} --strictPort`, url: `http://localhost:${GEBAUT}`, env, timeout: 120_000 },
  ],
})
