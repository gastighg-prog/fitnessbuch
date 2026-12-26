// Bündelt die Edge Functions zu je einer Datei nach dist-functions/, zum Einspielen ohne Supabase-CLI: node scripts/bundle-functions.mjs
import { rolldown } from 'rolldown'

for (const name of ['mitteilungen', 'passwort-link']) {
  const b = await rolldown({ input: `supabase/functions/${name}/index.ts`, external: /^npm:/, platform: 'neutral', logLevel: 'warn' })
  await b.write({ file: `dist-functions/${name}/index.js`, format: 'esm', minify: true })
  await b.close()
}
