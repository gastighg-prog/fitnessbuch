# Proof App

Installierbare Web-App (PWA) für Trainingspartner: eigener Trainingsplan, nach jedem Training ein Live-Doppelfoto (Rück- + Frontkamera) ins gemeinsame Fitnessbuch, sichtbare Lücken, gemeinsame Wochen-Serie, Joker, Ausweichtermine und Anstupsen. Dazu eine Admin-Seite für den PC.

Design: `docs/superpowers/specs/2026-12-14-fitness-foto-app-design.md` · Bauplan: `docs/superpowers/plans/2026-12-14-fitness-foto-app.md`

## Aufbau

| Ordner | Inhalt |
|---|---|
| `shared/domain/` | Alle Regeln (Wochen in Berliner Zeit, Status jeder Einheit, Ausweichtermin, Serie, Joker, Planversionen). Reines TypeScript, von App und Server genutzt. |
| `src/` | React-App (Vite). `features/` je Bereich, `lib/` Supabase, Kamera, Bildverkleinerung, Offline-Warteschlange. |
| `supabase/migrations/` | Datenbank, Zugriffsregeln (RLS), Foto-Speicher, Joker-Limit. |
| `supabase/functions/` | Edge Function `mitteilungen`: neues Foto, Stempel, Anstupsen, Erinnerung am Trainingstag (die Datenbank weckt sie stündlich). Den Schlüssel für Web-Push erzeugt sie beim ersten Aufruf selbst. `passwort-link`: Einmal-Link für ein neues Passwort, nur für Admins. |
| `shared/training/` | Plan-Rechner für Kraft (`planer.ts`) und Events (`event.ts`: Etappen bis zum Tag X, lange Einheiten wachsen höchstens 10 % pro Woche), Übungen mit Bewegung, Wortschatz des Coachs. Läuft ganz auf dem Gerät. |
| `scripts/logo.mjs` | Zeichnet das Logo und legt alle App-Symbole in `public/` ab. |
| `e2e/` | Durchklick-Tests im echten Browser gegen einen kleinen Nachbau von Supabase (`fake-supabase.mjs`), ohne Docker. |

## Sprachen

Deutsch (`src/i18n/de.ts`) ist die Vorlage, `en.ts`, `es.ts`, `fr.ts` und `pt.ts` haben dieselben Texte. Ein neuer Text muss in alle fünf Dateien, sonst meldet sich TypeScript. Namen von Trainings und Übungen und die Tipps dazu stehen in `woerter.ts`; in der Datenbank bleiben sie deutsch und werden mit `wort()` erst beim Anzeigen übersetzt. Mitteilungen schreibt der Server (`mitteilungen.ts`). Der Coach und der Admin-Bereich sind nur auf Deutsch.

## Lokal entwickeln

Voraussetzungen: Node 22, Docker.

```bash
npm install
npx supabase start                 # lokale Datenbank, Login, Speicher
cp .env.example .env.local         # ANON_KEY aus `npx supabase status` eintragen
npx supabase functions serve
npm run dev                        # http://localhost:5173
```


## Tests

```bash
npm test               # Regeln und Oberfläche (Vitest)
npm run test:db        # Zugriffsregeln der Datenbank (pgTAP)
npm run e2e            # Durchklick-Tests (braucht nur Chrome; anderer Browser über CHROME_PATH)
                       # schneller in Teilen gleichzeitig: FAKE_PORT=54431 APP_PORT=5310 npx playwright test --shard=1/3, jeder Teil mit eigenen Anschlüssen
npm run check:functions  # Edge Functions gegen lokales Supabase (SERVICE_ROLE_KEY, ANON_KEY als Umgebungsvariablen)
```

## Veröffentlichen (kostenlos)

1. **Supabase**: Auf supabase.com ein kostenloses Projekt anlegen (Region Frankfurt).
   ```bash
   npx supabase login
   npx supabase link --project-ref <projekt-id>
   npx supabase db push
   npx supabase functions deploy mitteilungen --no-verify-jwt
   npx supabase functions deploy passwort-link --no-verify-jwt
   ```
2. **Login einstellen**: Im Supabase-Dashboard unter *Authentication → Sign In / Providers → Email* die minimale Passwortlänge auf 8 setzen. Unter *Authentication → URL Configuration* die Vercel-Adresse als Site URL eintragen.
   **Code per Mail** bei der Anmeldung mit E-Mail (ohne diesen Teil bleibt „Confirm email“ aus, dann fragt die App auch keinen Code ab). Der eingebaute Versand von Supabase schickt nur an Teammitglieder, deshalb in dieser Reihenfolge:
   1. *Authentication → Emails → SMTP Settings*: eigenen Mailversand eintragen, zum Beispiel ein Gmail-Konto nur für die App mit Host `smtp.gmail.com`, Port `465` und einem App-Passwort.
   2. *Authentication → Emails → Templates → Confirm sign up*: Betreff `{{ .Token }} ist dein Proof-Code`, Inhalt aus `supabase/templates/code.html`. Ebenso *Reset password*: Betreff `{{ .Token }} ist dein Code für ein neues Passwort`, Inhalt aus `supabase/templates/passwort.html` (dort ist zusätzlich ein Link in Ordnung, eingelöst wird er erst mit dem Knopf auf der Seite). Kein Link in die Mail: manche Postfächer rufen ihn zur Prüfung auf und verbrauchen damit den Code.
   3. *Authentication → Sign In / Providers → Email*: *Email OTP Length* auf 6 (die App zeigt sechs Kästchen), dann **„Confirm email“ einschalten**, erst jetzt.

   Passwort vergessen? In der App unter *Account → Einstellungen → Admin-Bereich → Personen und Gruppen* auf **„Neues Passwort“** tippen und den Link verschicken (gilt eine Stunde, nur einmal). Das hilft auch Leuten, die bisher nur Google benutzen. Wer in keinem Club ist, bekommt es über den SQL-Editor:
   ```sql
   update auth.users set encrypted_password = crypt('NeuesPasswort123', gen_salt('bf')) where email = '<mail>';
   ```
   Unter *Authentication → URL Configuration → Redirect URLs* zusätzlich `https://<deine-vercel-adresse>/**` eintragen (nötig für Google/Apple und Einladungslinks).
   **Google-Anmeldung** (kostenlos):
   1. console.cloud.google.com → neues Projekt → *Google Auth Platform* → App-Name und Support-Mail eintragen, Zielgruppe „Extern“, veröffentlichen.
   2. *Clients → Client erstellen → Webanwendung*. Autorisierte JavaScript-Quellen: `https://<deine-vercel-adresse>`. Autorisierte Weiterleitungs-URI: `https://<projekt-ref>.supabase.co/auth/v1/callback`.
   3. Client-ID und Clientschlüssel in Supabase unter *Authentication → Sign In / Providers → Google* eintragen, aktivieren, speichern.
   **Apple-Anmeldung** (braucht das Apple Developer Program, 99 €/Jahr):
   1. developer.apple.com → *Certificates, IDs & Profiles → Identifiers*: eine App ID mit „Sign in with Apple“ anlegen, dann eine *Services ID* (z. B. `app.fitnessbuch.web`) mit „Sign in with Apple“. Bei *Configure*: Domain `<projekt-ref>.supabase.co`, Return URL `https://<projekt-ref>.supabase.co/auth/v1/callback`.
   2. *Keys*: neuen Schlüssel mit „Sign in with Apple“ anlegen, die `.p8`-Datei herunterladen, Key ID und Team ID notieren.
   3. In Supabase unter *Authentication → Sign In / Providers → Apple*: Services ID als Client ID eintragen, das Secret mit dem Generator auf der Supabase-Doku-Seite „Login with Apple“ aus Team ID, Key ID und `.p8` erzeugen, aktivieren, speichern. Das Secret läuft nach 6 Monaten ab und muss dann neu erzeugt werden.
3. **Vercel**: Repository importieren, Framework „Vite“, Umgebungsvariablen `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` setzen, deployen.
4. **Admin werden**: Einmal in der App anmelden, dann im Supabase-SQL-Editor:
   ```sql
   update profiles set is_admin = true where id = (select id from auth.users where email = '<deine-mail>');
   ```
5. Link an Freunde schicken. Auf dem iPhone in Safari öffnen → Teilen → „Zum Home-Bildschirm“.
