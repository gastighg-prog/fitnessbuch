import { defineConfig } from '@playwright/test'

// Läuft ohne Docker: e2e/fake-supabase.mjs spielt die Datenbank. Browser über CHROME_PATH, sonst das installierte Chrome.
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
    { command: 'node e2e/fake-supabase.mjs', port: 54399, reuseExistingServer: true },
    { command: 'npx vite --port 5190 --strictPort', url: 'http://localhost:5190', reuseExistingServer: true, env: { VITE_SUPABASE_URL: 'http://localhost:54399', VITE_SUPABASE_ANON_KEY: 'test' } },
  ],
})
