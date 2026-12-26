/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', ['VITE_', 'VERCEL'])
  // Auf Vercel lieber den Build abbrechen als eine App ausliefern, die bei jeder Anmeldung "Invalid API key" zeigt
  if (env.VERCEL && (!env.VITE_SUPABASE_URL || !env.VITE_SUPABASE_ANON_KEY)) {
    throw new Error('VITE_SUPABASE_URL und VITE_SUPABASE_ANON_KEY fehlen in den Vercel-Umgebungsvariablen')
  }
  return {
    plugins: [
      react(),
      VitePWA({
        registerType: 'autoUpdate',
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        injectRegister: 'auto',
        // Schrift mit in den Offline-Cache, sonst fällt die App ohne Netz auf die Systemschrift zurück
        injectManifest: { globPatterns: ['**/*.{js,css,html,woff2}'] },
        manifest: {
          name: 'Proof',
          short_name: 'Proof',
          lang: 'de',
          display: 'standalone',
          start_url: '/',
          background_color: '#101114',
          theme_color: '#101114',
          icons: [
            { src: '/icons/proof-192.png', sizes: '192x192', type: 'image/png' },
            { src: '/icons/proof-512.png', sizes: '512x512', type: 'image/png' },
            // mit Rand für Handys, die Symbole rund ausschneiden
            { src: '/icons/proof-rund-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
      }),
    ],
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'shared/**/*.test.ts', 'supabase/functions/**/*.test.ts'],
    },
  }
})
