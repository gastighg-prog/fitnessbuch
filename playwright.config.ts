import { defineConfig } from '@playwright/test'

// Läuft ohne Docker: e2e/fake-supabase.mjs spielt die Datenbank. Browser über CHROME_PATH, sonst das installierte Chrome.
// Ist der Anschluss belegt: FAKE_PORT auf einen anderen setzen
const FAKE = Number(process.env.FAKE_PORT ?? 54399)
const env = { VITE_SUPABASE_URL: `http://localhost:${FAKE}`, VITE_SUPABASE_ANON_KEY: 'test' }
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  workers: 1, // alle Tests teilen sich einen Nachbau
  use: {
    baseURL: 'http://localhost:5190',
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
    { command: 'npx vite --port 5190 --strictPort', url: 'http://localhost:5190', reuseExistingServer: false, env },
    // gebaut, denn den Service Worker gibt es nur dort
    { command: 'npx vite build --outDir node_modules/.cache/e2e && npx vite preview --outDir node_modules/.cache/e2e --port 5191 --strictPort', url: 'http://localhost:5191', env },
  ],
})
