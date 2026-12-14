# Fitness-Foto-App – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Installierbare Web-App (PWA), in der Freunde ihren Trainingsplan pflegen, nach jedem Training ein Live-Doppelfoto in ihre Gruppe posten und ein gemeinsames Fitnessbuch mit Lücken, Wochen-Serie, Jokern, Ausweichterminen und Anstupsen sehen; dazu eine Admin-Seite für Gabriel.

**Architecture:** React-Single-Page-App mit Vite, als PWA installierbar. Supabase liefert Login (E-Mail-Code), Postgres mit Row Level Security, privaten Foto-Speicher und Edge Functions (Deno) für Push. Die Regeln (Wochen, Status, Serie, Joker, Ausweichtermin) liegen als reine TypeScript-Funktionen in `shared/domain/`, die von App und Edge Functions gleichermaßen importiert werden, damit eine spätere native App sie übernehmen kann.

**Tech Stack:** Vite 6, React 19, TypeScript strict, React Router, TanStack Query, `@supabase/supabase-js` v2, `date-fns` + `@date-fns/tz`, `vite-plugin-pwa`, Vitest + Testing Library, Playwright (Smoke), Supabase CLI (lokal, braucht Docker) mit pgTAP, `web-push` in Edge Functions.

**Spec:** `docs/superpowers/specs/2026-12-14-fitness-foto-app-design.md`

## Global Constraints

- UI-Sprache Deutsch; alle Texte in `src/i18n/de.ts`.
- Zeitzone für alle Tages- und Wochengrenzen: `Europe/Berlin`. Woche = Montag 00:00 bis Sonntag 23:59.
- Nur Live-Fotos: kein `<input type="file">`, kein Galerie-Zugriff.
- Doppelbild: Rückkamera, dann automatisch Frontkamera nach 1000 ms; beide Bilder getrennt gespeichert; Selfie weglassbar.
- Fotos vor Upload auf max. 1600 px lange Kante, JPEG Qualität 0.8.
- Joker-Grenze Standard 2 pro Person und Kalendermonat (Admin-Einstellung `joker_limit_per_month`).
- Anstupsen: max. 1× pro Absender → Empfänger → Tag.
- Gruppengröße max. 10.
- Ausweichtermin nur innerhalb derselben Woche.
- Extra-Trainings zählen nicht für die Serie.
- Keine laufenden Kosten: Supabase Free, Vercel Hobby.
- Fotos nur für Mitglieder einer gemeinsamen Gruppe sichtbar (private Bucket, Signed URLs mit 1 h Laufzeit).
- Login nur per 6-stelligem E-Mail-Code (`signInWithOtp` + `verifyOtp`, kein Magic Link).

## Review Focus

1. **Sommer-/Winterzeit und Mitternacht:** Ein Post um 23:30 Berliner Zeit am Tag der Zeitumstellung gehört zum richtigen Tag und zur richtigen Woche. → Test in Task 2.
2. **Planänderung mitten in der Woche:** Vergangene Tage behalten den alten Plan, die Woche wird nicht nachträglich zur Lücke. → Test in Task 3.
3. **Mitglied tritt mitten in der Woche bei:** Tage vor dem Beitritt zählen nicht als Lücke, die Serie der Gruppe reißt nicht. → Test in Task 4.
4. **Kamera verweigert oder keine Frontkamera:** App zeigt eine verständliche Meldung bzw. postet ohne Selfie, statt hängen zu bleiben. → Test in Task 9.
5. **Upload bricht ab (Funkloch):** Post bleibt lokal gespeichert und wird beim nächsten Öffnen erneut gesendet, ohne Doppelposts. → Test in Task 9.

---

## Dateistruktur

```
shared/domain/        types.ts, week.ts, status.ts, streak.ts, joker.ts (+ *.test.ts)
supabase/migrations/  0001_schema.sql, 0002_rls.sql, 0003_storage.sql
supabase/tests/       rls.test.sql (pgTAP)
supabase/functions/   nudge/, notify-post/, _shared/push.ts
src/lib/              supabase.ts, queries/*.ts, image.ts, camera.ts, outbox.ts, errorLog.ts
src/features/         auth/, groups/, plan/, post/, home/, book/, joker/, push/, admin/
src/i18n/de.ts
e2e/smoke.spec.ts
```

---

### Task 1: Projektgerüst und PWA

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `src/main.tsx`, `src/App.tsx`, `src/i18n/de.ts`, `public/icons/*`, `.github/workflows/ci.yml`
- Test: `src/App.test.tsx`

**Interfaces:**
- Produces: `npm test` (Vitest), `npm run build`, Router mit leeren Routen `/`, `/login`, `/plan`, `/post`, `/buch/:groupId`, `/gruppen`, `/einladung/:token`, `/admin`.

- [ ] **Step 1:** Test `renders app name`: `render(<App/>)` → `getByText(de.appName)` vorhanden (`appName = "Fitnessbuch"`).
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Vite-React-TS anlegen, Router, `vite-plugin-pwa` mit Manifest (`name: "Fitnessbuch"`, `display: "standalone"`, `lang: "de"`, Icons 192/512, `start_url: "/"`). CI: `npm ci && npm run lint && npm test && npm run build`.
- [ ] **Step 4:** `npm test` und `npm run build` → PASS, `dist/manifest.webmanifest` existiert.
- [ ] **Step 5:** Commit `chore: scaffold PWA`.

### Task 2: Wochen und Tage in Berliner Zeit

**Files:**
- Create: `shared/domain/types.ts`, `shared/domain/week.ts`
- Test: `shared/domain/week.test.ts`

**Interfaces:**
- Produces:
  - `type LocalDate = string` (`"YYYY-MM-DD"`, Berliner Kalendertag)
  - `type Weekday = 1|2|3|4|5|6|7` (Mo=1)
  - `toLocalDate(instant: Date): LocalDate`
  - `weekStart(d: LocalDate): LocalDate` (Montag)
  - `weekDays(weekStart: LocalDate): LocalDate[]` (7 Tage)
  - `weekdayOf(d: LocalDate): Weekday`
  - `isSameWeek(a: LocalDate, b: LocalDate): boolean`

- [ ] **Step 1:** Tests:
  - `toLocalDate(new Date("2026-03-28T23:30:00Z"))` → `"2026-03-29"` (00:30 MEZ→MESZ-Tag)
  - `toLocalDate(new Date("2026-10-24T22:30:00Z"))` → `"2026-10-25"`
  - `toLocalDate(new Date("2026-12-14T22:59:00Z"))` → `"2026-12-14"`
  - `weekStart("2026-12-20")` → `"2026-12-14"`; `weekStart("2026-12-14")` → `"2026-12-14"`
  - `isSameWeek("2026-12-20","2026-12-21")` → `false`
  - `weekdayOf("2026-12-14")` → `1`
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementieren mit `@date-fns/tz` (`TZDate`, Zone `"Europe/Berlin"`).
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(domain): berlin week helpers`.

### Task 3: Status jeder geplanten Einheit (inkl. Ausweichtermin und Joker)

**Files:**
- Create: `shared/domain/status.ts`
- Modify: `shared/domain/types.ts`
- Test: `shared/domain/status.test.ts`

**Interfaces:**
- Consumes: Task 2.
- Produces (in `types.ts`):
  ```ts
  type Sport = 'kraft'|'laufen'|'schwimmen'|'rad'|'sonstiges'
  interface PlanSession { id: string; userId: string; weekday: Weekday; sport: Sport; name: string;
    partnerIds: string[]; validFrom: LocalDate; validTo: LocalDate | null }
  interface Post { id: string; userId: string; takenOn: LocalDate; planSessionId: string | null;
    forDate: LocalDate | null; createdAt: string }   // planSessionId null = Extra-Training
  interface Joker { id: string; userId: string; planSessionId: string; forDate: LocalDate; reason: 'krank'|'pause' }
  type SessionState = 'offen'|'erledigt'|'ausgewichen'|'joker'|'verpasst'|'luecke'
  interface SessionSlot { session: PlanSession; date: LocalDate; state: SessionState; post?: Post; joker?: Joker }
  ```
- Produces (in `status.ts`):
  - `sessionsForWeek(plan: PlanSession[], userId: string, weekStart: LocalDate, memberSince: LocalDate): {session: PlanSession; date: LocalDate}[]` – nur Sitzungen, deren `validFrom ≤ date ≤ validTo` und `date ≥ memberSince`.
  - `weekSlots(plan, posts, jokers, userId, weekStart, today: LocalDate, memberSince): SessionSlot[]`
  - `openSlotsForPosting(slots: SessionSlot[]): SessionSlot[]` – Slots im Zustand `offen` oder `verpasst` (Auswahlliste beim Posten; heutige zuerst, dann nach Datum).

Regeln für `weekSlots` (eine Einheit am Datum `date`):
- Post mit `planSessionId = session.id` und `forDate = date`: `takenOn === date` → `erledigt`, sonst `ausgewichen`.
- Joker für (session, date) → `joker`.
- Sonst: `date ≥ today` → `offen`; `date < today` und Woche von `today` ist diese Woche → `verpasst`; Woche ist vorbei → `luecke`.

- [ ] **Step 1:** Tests (Plan: Gabriel Mo Push, Mi Pull; Woche `2026-12-14`):
  - kein Post, today `2026-12-16` → Mo `verpasst`, Mi `offen`
  - today `2026-12-21` → Mo `luecke`, Mi `luecke`
  - Post `takenOn 2026-12-17, forDate 2026-12-14, planSessionId Mo` → Mo `ausgewichen`
  - Post `takenOn 2026-12-15, forDate 2026-12-16` (vorab) → Mi `ausgewichen`
  - Joker Mi → `joker`
  - Planänderung: Mo-Push `validTo 2026-12-15`, neuer Mo-Beine `validFrom 2026-12-16` → Woche 14.12. enthält nur Push (Review Focus 2)
  - `memberSince 2026-12-16` → Mo-Slot existiert nicht
  - `openSlotsForPosting` mit today Do: liefert Mo (verpasst) und nichts Erledigtes
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implementieren.
- [ ] **Step 4:** Run → PASS.
- [ ] **Step 5:** Commit `feat(domain): session status with Ausweichtermin`.

### Task 4: Wochen-Serie und Joker-Grenze

**Files:**
- Create: `shared/domain/streak.ts`, `shared/domain/joker.ts`
- Test: `shared/domain/streak.test.ts`, `shared/domain/joker.test.ts`

**Interfaces:**
- Consumes: Task 3.
- Produces:
  - `interface MemberWeek { userId: string; slots: SessionSlot[] }`
  - `weekResult(members: MemberWeek[]): 'geschafft'|'gerissen'|'leer'` – `leer` wenn niemand Slots hat; `gerissen` wenn irgendein Slot `luecke`; sonst `geschafft` (nur für abgeschlossene Wochen aufrufen).
  - `currentStreak(results: ('geschafft'|'gerissen'|'leer')[]): number` – Ergebnisse neueste zuerst; zählt `geschafft`, überspringt `leer`, stoppt bei `gerissen`.
  - `canUseJoker(userJokers: Joker[], forDate: LocalDate, limit: number): boolean` – zählt Joker im Kalendermonat von `forDate`.
  - `jokerDateAllowed(forDate: LocalDate, today: LocalDate): boolean` – nur heute oder morgen.

- [ ] **Step 1:** Tests:
  - `currentStreak(['geschafft','leer','geschafft','gerissen','geschafft'])` → `2`
  - `weekResult` mit einem Slot `luecke` → `gerissen`; alle `erledigt|ausgewichen|joker` → `geschafft`
  - Mitglied ohne Slots (neu beigetreten) + anderes geschafft → `geschafft` (Review Focus 3)
  - `canUseJoker` mit 2 Jokern im Dezember, limit 2 → `false`; für `2027-01-02` → `true`
  - `jokerDateAllowed('2026-12-16','2026-12-14')` → `false`
- [ ] **Step 2–4:** Run FAIL → implementieren → PASS.
- [ ] **Step 5:** Commit `feat(domain): streak and joker rules`.

### Task 5: Datenbank, Zugriffsregeln, Foto-Speicher

**Files:**
- Create: `supabase/config.toml`, `supabase/migrations/0001_schema.sql`, `0002_rls.sql`, `0003_storage.sql`, `supabase/seed.sql`
- Test: `supabase/tests/rls.test.sql`

**Interfaces:**
- Produces Tabellen (snake_case, Spalten passend zu den Domain-Typen):
  - `profiles(id uuid pk = auth.users.id, display_name text, avatar_path text, is_admin bool default false)`
  - `groups(id, name, created_by, created_at)`; `group_members(group_id, user_id, joined_on date, pk(group_id,user_id))` mit Trigger: max. 10 Mitglieder
  - `group_invites(token text pk, group_id, created_by, expires_at)`
  - `plan_sessions(id, user_id, weekday smallint 1–7, sport text check, name text, partner_ids uuid[], valid_from date, valid_to date null)`
  - `posts(id, user_id, taken_on date, plan_session_id null, for_date date null, back_path text, front_path text null, caption text null, client_id uuid unique, created_at)` – `client_id` verhindert Doppelposts
  - `jokers(id, user_id, plan_session_id, for_date, reason text check, unique(user_id,plan_session_id,for_date))`
  - `nudges(from_id, to_id, on_date date, pk(from_id,to_id,on_date))`
  - `push_subscriptions(id, user_id, endpoint text unique, p256dh, auth, notify_posts bool default true)`
  - `app_settings(key text pk, value jsonb)` mit Seeds `dual_photo_default=true`, `joker_limit_per_month=2`
  - `error_log(id, user_id null, created_at, message, stack, user_agent, url)`
  - `plan_templates(id, name, sessions jsonb)` mit Seeds Push/Pull/Beine, Oberkörper/Unterkörper, Ganzkörper
  - SQL-Funktion `shares_group(a uuid, b uuid) returns bool` (security definer)
  - RPC `join_group(token text) returns uuid`
- RLS: Profile/Plan/Posts/Joker lesbar, wenn eigene Zeile oder `shares_group(auth.uid(), user_id)`; schreibbar nur eigene; `app_settings`, `error_log` lesen und `profiles.is_admin` setzen nur Admin; `error_log` insert für alle; Bucket `photos` privat, Pfad `{user_id}/{post_id}/{back|front}.jpg`, Lesen bei `shares_group`, Schreiben nur eigener Ordner.

- [ ] **Step 1:** pgTAP-Tests: Nutzer C (keine gemeinsame Gruppe) sieht 0 Posts von A; B (gleiche Gruppe) sieht A’s Post; A kann keinen Post mit `user_id = B` einfügen; 11. Mitglied wird abgelehnt; Nicht-Admin kann `app_settings` nicht ändern; zweiter Insert mit gleicher `client_id` schlägt fehl.
- [ ] **Step 2:** `supabase start && supabase test db` → FAIL.
- [ ] **Step 3:** Migrationen schreiben.
- [ ] **Step 4:** `supabase db reset && supabase test db` → PASS. Danach `supabase gen types typescript --local > src/lib/database.types.ts`.
- [ ] **Step 5:** Commit `feat(db): schema, RLS, storage`.

### Task 6: Anmeldung mit E-Mail-Code und Profil

**Files:**
- Create: `src/lib/supabase.ts`, `src/features/auth/LoginPage.tsx`, `src/features/auth/useSession.ts`, `src/features/auth/ProfileSetup.tsx`, `src/features/auth/RequireAuth.tsx`
- Test: `src/features/auth/LoginPage.test.tsx`

**Interfaces:**
- Produces: `useSession(): { user: User | null; profile: Profile | null; loading: boolean }`; `<RequireAuth>` leitet auf `/login` um und nach dem Login zurück (inkl. `/einladung/:token`).

- [ ] **Step 1:** Test mit gemocktem Client: E-Mail eingeben → `signInWithOtp({ email, options: { shouldCreateUser: true } })` aufgerufen; Code-Feld akzeptiert genau 6 Ziffern; `verifyOtp({ email, token, type: 'email' })` aufgerufen; Fehler zeigt `de.login.wrongCode`.
- [ ] **Step 2–4:** FAIL → implementieren (ohne Profilname → `ProfileSetup`) → PASS.
- [ ] **Step 5:** Commit `feat(auth): email code login`.

Hinweis für Deploy: Supabase-E-Mail-Vorlage „Magic Link“ auf `{{ .Token }}` umstellen.

### Task 7: Gruppen und Einladungslinks

**Files:**
- Create: `src/lib/queries/groups.ts`, `src/features/groups/GroupsPage.tsx`, `src/features/groups/InvitePage.tsx`
- Test: `src/features/groups/groups.test.tsx`

**Interfaces:**
- Produces: `useMyGroups(): Group[]`, `createGroup(name: string): Promise<Group>`, `createInvite(groupId: string): Promise<string /*URL*/>`, `joinGroup(token: string): Promise<string /*groupId*/>`, `useGroupMembers(groupId): Member[]` mit `joinedOn`.

- [ ] **Step 1:** Tests: Einladungs-URL hat Form `${origin}/einladung/<token>`; „Teilen“ nutzt `navigator.share` wenn vorhanden, sonst Zwischenablage; abgelaufene Einladung zeigt `de.invite.expired`.
- [ ] **Step 2–4:** FAIL → implementieren (Einladung gültig 14 Tage) → PASS.
- [ ] **Step 5:** Commit `feat(groups): groups and invites`.

### Task 8: Trainingsplan-Editor mit Vorlagen

**Files:**
- Create: `src/lib/queries/plan.ts`, `src/features/plan/PlanPage.tsx`, `src/features/plan/SessionEditor.tsx`
- Test: `src/features/plan/plan.test.tsx`

**Interfaces:**
- Consumes: `PlanSession` (Task 3).
- Produces: `useMyPlan(): PlanSession[]` (aktuell gültige), `usePlansOf(userIds: string[]): PlanSession[]` (alle Versionen), `savePlan(next: Omit<PlanSession,'id'|'validFrom'|'validTo'>[], today: LocalDate): Promise<void>`.

`savePlan` versioniert: geänderte/entfernte Einheiten bekommen `valid_to = gestern`, neue/geänderte `valid_from = today`. Unveränderte bleiben.

- [ ] **Step 1:** Tests: Vorlage „Push/Pull/Beine“ füllt Mo/Mi/Fr mit Kraft-Einheiten; Speichern einer geänderten Mo-Einheit erzeugt eine geschlossene und eine neue Version; Partner-Auswahl zeigt nur Gruppenmitglieder; mehrere Einheiten pro Tag möglich.
- [ ] **Step 2–4:** FAIL → implementieren → PASS.
- [ ] **Step 5:** Commit `feat(plan): plan editor with templates`.

### Task 9: Kamera, Doppelfoto und Posten

**Files:**
- Create: `src/lib/camera.ts`, `src/lib/image.ts`, `src/lib/outbox.ts`, `src/features/post/CameraScreen.tsx`, `src/features/post/PostForm.tsx`
- Test: `src/lib/image.test.ts`, `src/lib/outbox.test.ts`, `src/features/post/post.test.tsx`

**Interfaces:**
- Consumes: `openSlotsForPosting` (Task 3), `app_settings.dual_photo_default`.
- Produces:
  - `captureDual(video: HTMLVideoElement, opts: { withSelfie: boolean }): Promise<{ back: Blob; front: Blob | null }>` – `getUserMedia({ video: { facingMode: 'environment' } })`, Frame aufnehmen, Stream stoppen, Wechsel auf `'user'`, nach 1000 ms Frame aufnehmen. Fehlt die Frontkamera oder wirft sie → `front: null`.
  - `resizeJpeg(blob: Blob, maxEdge = 1600, quality = 0.8): Promise<Blob>`
  - `outbox`: IndexedDB-Warteschlange `enqueue(p: PendingPost)`, `flush(): Promise<void>`; `PendingPost` enthält `clientId`, Blobs, `planSessionId`, `forDate`, `caption`, `takenOn`. `flush` lädt Fotos hoch, fügt Post ein, entfernt bei Erfolg oder bei Unique-Konflikt auf `client_id`. Aufruf beim App-Start und bei `online`-Event.
- Formular: Auswahl aus `openSlotsForPosting` (heute vorausgewählt; andere Tage als „Ausweichtermin für Mi · Pull“ beschriftet) oder „Extra-Training“; Bildunterschrift optional.

- [ ] **Step 1:** Tests:
  - `resizeJpeg` auf 4000×3000-Bild → 1600×1200
  - `captureDual` mit Mock, bei dem `facingMode:'user'` `OverconstrainedError` wirft → `front === null` (Review Focus 4)
  - `getUserMedia` wirft `NotAllowedError` → `CameraScreen` zeigt `de.camera.denied` mit Anleitung (Review Focus 4)
  - `flush` mit fehlschlagendem Upload → Eintrag bleibt; zweiter `flush` erfolgreich → Eintrag weg, genau ein Insert; Konflikt auf `client_id` → Eintrag weg (Review Focus 5)
  - Formular: am Donnerstag mit verpasstem Mo-Slot → Option „Ausweichtermin für Mo · Push“ sichtbar
  - Kein `input[type=file]` im DOM
- [ ] **Step 2–4:** FAIL → implementieren → PASS.
- [ ] **Step 5:** Commit `feat(post): dual camera, outbox, posting`.

### Task 10: Startbildschirm und Fitnessbuch

**Files:**
- Create: `src/lib/queries/book.ts`, `src/features/home/HomePage.tsx`, `src/features/book/WeekGrid.tsx`, `src/features/book/BookPage.tsx`, `src/features/book/PhotoView.tsx`
- Test: `src/features/book/book.test.tsx`

**Interfaces:**
- Consumes: `weekSlots`, `weekResult`, `currentStreak`, `usePlansOf`, `useGroupMembers`.
- Produces: `useGroupWeek(groupId, weekStart): MemberWeek[]`, `useGroupStreak(groupId): number` (rechnet abgeschlossene Wochen ab ältestem `joined_on`), `photoUrl(path): Promise<string>` (Signed URL 3600 s).

Startseite (siehe Skizze im Spec 6.2): oben heute je Mitglied mit Status, Serie „🔥 N Wo.“, Knopf „Training posten“; darunter `WeekGrid` der aktuellen Woche. `BookPage`: Wochen neueste zuerst, `WeekGrid` je Woche; Zustände `erledigt` (Foto), `ausgewichen` (Foto am Trainingstag + Vermerk am Plantag), `joker` 🃏, `verpasst` (leicht markiert), `luecke` (deutlich markiert), Extra-Trainings als Foto ohne Plan-Bezug. `PhotoView`: Rückfoto groß, Selfie klein oben links (wenn vorhanden), Einheit, Uhrzeit, Unterschrift.

- [ ] **Step 1:** Tests mit Fixtures aus Task 3: Grid rendert Lücke mit `aria-label="Lücke"`, Ausweichtermin mit Vermerk „nachgeholt am Do“, Serie zeigt „🔥 2 Wo.“ für Ergebnisfolge aus Task 4.
- [ ] **Step 2–4:** FAIL → implementieren → PASS.
- [ ] **Step 5:** Commit `feat(book): home and fitness book`.

### Task 11: Joker setzen

**Files:**
- Create: `src/features/joker/JokerButton.tsx`, `src/lib/queries/jokers.ts`
- Test: `src/features/joker/joker.test.tsx`

**Interfaces:**
- Consumes: `canUseJoker`, `jokerDateAllowed`, `app_settings.joker_limit_per_month`.
- Produces: `setJoker(planSessionId, forDate, reason): Promise<void>`.

- [ ] **Step 1:** Tests: Knopf nur bei offenen Slots von heute/morgen; bei erreichtem Limit deaktiviert mit `de.joker.limitReached` („Diesen Monat keine Joker mehr“); Auswahl Krank/Pause.
- [ ] **Step 2–4:** FAIL → implementieren → PASS.
- [ ] **Step 5:** Commit `feat(joker): set joker`.

### Task 12: Push, Anstupsen, Installationshinweis

**Files:**
- Create: `supabase/functions/_shared/push.ts`, `supabase/functions/nudge/index.ts`, `supabase/functions/notify-post/index.ts`, `src/features/push/usePush.ts`, `src/features/push/InstallHint.tsx`, `src/sw.ts` (Push-Handler, injectManifest)
- Test: `supabase/functions/nudge/index.test.ts` (Deno), `src/features/push/push.test.tsx`

**Interfaces:**
- Produces:
  - Edge Function `nudge` POST `{ toUserId }`: prüft `shares_group`, dass Empfänger heute einen `offen`-Slot hat (über `weekSlots`), insert in `nudges` (Konflikt → 429), sendet Push „{Name} stupst dich an: {Einheit} steht noch aus 💪“.
  - Database Webhook auf `posts` insert → `notify-post`: Push an Gruppenmitglieder mit `notify_posts = true`: „{Name} hat trainiert: {Einheit}“.
  - `usePush(): { supported: boolean; subscribed: boolean; subscribe(): Promise<void> }` – VAPID-Key aus `VITE_VAPID_PUBLIC_KEY`.
  - `InstallHint`: auf iOS und `!matchMedia('(display-mode: standalone)').matches` Anleitung „Teilen → Zum Home-Bildschirm“.
- Abgelaufene Push-Endpunkte (410) werden gelöscht.

- [ ] **Step 1:** Tests: zweites Anstupsen am selben Tag → 429; Anstupsen ohne offenen Slot → 400; Fremder ohne gemeinsame Gruppe → 403; `InstallHint` sichtbar bei iOS-UA ohne Standalone, unsichtbar in Standalone.
- [ ] **Step 2–4:** FAIL → implementieren → PASS (`deno test supabase/functions`, `npm test`).
- [ ] **Step 5:** Commit `feat(push): nudges and post notifications`.

### Task 13: Admin-Seite und Fehlerliste

**Files:**
- Create: `src/lib/errorLog.ts`, `src/features/admin/AdminPage.tsx`, `src/features/admin/SettingsPanel.tsx`, `src/features/admin/UsersPanel.tsx`, `src/features/admin/ErrorsPanel.tsx`, `src/features/admin/TemplatesPanel.tsx`
- Test: `src/features/admin/admin.test.tsx`, `src/lib/errorLog.test.ts`

**Interfaces:**
- Produces: `installErrorLogging(): void` (window `error` + `unhandledrejection` → `error_log`, max. 20 pro Sitzung); Admin-Route nur bei `profile.is_admin`, für Desktop-Breite gestaltet.
- Panels: Personen & Gruppen (Liste, Post löschen inkl. Storage-Dateien, Person aus Gruppe entfernen), Einstellungen (`dual_photo_default`, `joker_limit_per_month`), Vorlagen bearbeiten, Fehlerliste (neueste 200).

- [ ] **Step 1:** Tests: Nicht-Admin auf `/admin` → Umleitung `/`; Schalter ändert `app_settings.dual_photo_default`; `installErrorLogging` schreibt nach 25 Fehlern genau 20 Einträge.
- [ ] **Step 2–4:** FAIL → implementieren → PASS.
- [ ] **Step 5:** Commit `feat(admin): admin page and error log`.

### Task 14: Smoke-Test und Deployment

**Files:**
- Create: `e2e/smoke.spec.ts`, `playwright.config.ts`, `vercel.json`, `README.md` (Einrichtung auf Deutsch)

**Interfaces:**
- Consumes: alles.

- [ ] **Step 1:** Playwright gegen lokales Supabase mit Fake-Kamera (`--use-fake-device-for-media-stream`): Login per Code (aus lokalem Inbucket), Plan aus Vorlage, Gruppe erstellen, Einladung mit zweitem Nutzer annehmen, Foto posten, Foto im Buch des zweiten Nutzers sichtbar.
- [ ] **Step 2:** `npx playwright test` → PASS.
- [ ] **Step 3:** README: Supabase-Projekt anlegen, Migrationen pushen, E-Mail-Vorlage auf Code umstellen, VAPID-Schlüssel erzeugen, Secrets setzen, Vercel verbinden, Gabriel per SQL `update profiles set is_admin = true` zum Admin machen.
- [ ] **Step 4:** Commit `chore: smoke test and deploy docs`.

Deployment selbst braucht Gabriels Supabase- und Vercel-Konto und wird mit ihm gemeinsam gemacht.

---

## Abweichung vom Spec (bewusst)

Spec 7 nennt einen „nächtlichen Tagesabschluss“. Lücken und Serie werden stattdessen bei jedem Abruf aus Datum, Plan und Posts berechnet (`weekSlots`, `currentStreak`). Das liefert dasselbe Ergebnis ohne geplanten Job und kann nicht „vergessen“ werden.
