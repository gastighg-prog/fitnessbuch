# Fitnessbuch

Installierbare Web-App (PWA) für Trainingspartner: eigener Trainingsplan, nach jedem Training ein Live-Doppelfoto (Rück- + Frontkamera) ins gemeinsame Fitnessbuch, sichtbare Lücken, gemeinsame Wochen-Serie, Joker, Ausweichtermine und Anstupsen. Dazu eine Admin-Seite für den PC.

Design: `docs/superpowers/specs/2026-12-14-fitness-foto-app-design.md` · Bauplan: `docs/superpowers/plans/2026-12-14-fitness-foto-app.md`

## Aufbau

| Ordner | Inhalt |
|---|---|
| `shared/domain/` | Alle Regeln (Wochen in Berliner Zeit, Status jeder Einheit, Ausweichtermin, Serie, Joker, Planversionen). Reines TypeScript, von App und Server genutzt. |
| `src/` | React-App (Vite). `features/` je Bereich, `lib/` Supabase, Kamera, Bildverkleinerung, Offline-Warteschlange. |
| `supabase/migrations/` | Datenbank, Zugriffsregeln (RLS), Foto-Speicher, Joker-Limit. |
| `supabase/functions/` | Edge Functions `nudge` (Anstupsen) und `notify-post` (Mitteilung nach Post). |
| `e2e/` | Durchklick-Test mit zwei Personen im echten Browser. |

## Lokal entwickeln

Voraussetzungen: Node 22, Docker.

```bash
npm install
npx supabase start                 # lokale Datenbank, Login, Speicher, Mailpit (http://127.0.0.1:54324)
cp .env.example .env.local         # ANON_KEY aus `npx supabase status` eintragen
npx web-push generate-vapid-keys   # Schlüssel für Push
# VITE_VAPID_PUBLIC_KEY in .env.local, VAPID_* in supabase/functions/.env
npx supabase functions serve --env-file supabase/functions/.env
npm run dev                        # http://localhost:5173
```

Login-Codes landen lokal in Mailpit.

## Tests

```bash
npm test               # Regeln und Oberfläche (Vitest)
npm run test:db        # Zugriffsregeln der Datenbank (pgTAP)
npm run e2e            # Durchklick-Test (braucht laufendes Supabase und Chrome)
npm run check:functions  # Edge Functions gegen lokales Supabase (SERVICE_ROLE_KEY, ANON_KEY als Umgebungsvariablen)
```

## Veröffentlichen (kostenlos)

1. **Supabase**: Auf supabase.com ein kostenloses Projekt anlegen (Region Frankfurt).
   ```bash
   npx supabase login
   npx supabase link --project-ref <projekt-id>
   npx supabase db push
   npx supabase secrets set VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… VAPID_SUBJECT=mailto:<deine-mail>
   npx supabase functions deploy nudge
   npx supabase functions deploy notify-post
   ```
2. **E-Mail-Vorlage**: Im Supabase-Dashboard unter *Authentication → Emails* die Vorlagen „Magic Link“ und „Confirm signup“ durch den Inhalt von `supabase/templates/code.html` ersetzen (enthält `{{ .Token }}`), Betreff „Dein Fitnessbuch-Code“. Unter *Authentication → URL Configuration* die Vercel-Adresse als Site URL eintragen.
   Hinweis: Der eingebaute Mailversand von Supabase schickt nur wenige Mails pro Stunde. Für mehr Freunde später einen eigenen SMTP-Dienst eintragen (z. B. Brevo, kostenlos).
3. **Vercel**: Repository importieren, Framework „Vite“, Umgebungsvariablen `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY` setzen, deployen.
4. **Admin werden**: Einmal in der App anmelden, dann im Supabase-SQL-Editor:
   ```sql
   update profiles set is_admin = true where id = (select id from auth.users where email = '<deine-mail>');
   ```
5. Link an Freunde schicken. Auf dem iPhone in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
