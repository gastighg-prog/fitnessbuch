# Redesign Basis (PR 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Neues Farbschema „Nacht und Sand“, neue Icon-Leiste mit Kamera in der Mitte, Kopfzeile mit Plus-Button, neue Home-Seite und ein erster Account-Tab.

**Architecture:** Alles bleibt im bestehenden CSS (`src/styles.css`) mit Farbvariablen und wenigen gemeinsamen Klassen. Icons sind eigene SVG-Komponenten. Die Zahlen für Home (Wochenfortschritt, Punkte-Kalender) kommen aus zwei reinen Funktionen in `shared/domain`, die einzeln getestet werden.

**Tech Stack:** Vite, React 19, React Router 7, TanStack Query, Supabase, Vitest mit Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-20-redesign-design.md` (Abschnitte 5.1–5.3, 5.4 nur Grundgerüst, 6 Punkt 1)

## Global Constraints

- Alle sichtbaren Texte und `aria-label`s auf Deutsch in `src/i18n/de.ts`.
- Farben genau: Hintergrund `#161616`, Karte `#10232A`, Linie `#2A3A42`, Text `#E9DFD8`, gedämpft `#A79E9C`, Akzent `#B58863`, Text auf Akzent `#161616`.
- Karten-Ecken 20–24 px; runde Icon-Buttons 40–44 px; Tippflächen mindestens 44 px.
- Keine neue Abhängigkeit (kein Tailwind, keine Icon-Bibliothek).
- Unten Abstand über `env(safe-area-inset-bottom)`; Bewegung nur mit `prefers-reduced-motion: no-preference`.
- Nur HTTPS-Links; `http://` nur für `localhost`.
- Prüfen vor Abschluss: `npx tsc -b --noEmit`, `npm test`, Browser in Handy-Größe.

## Review Focus

1. **Niemand hat einen Plan:** Der Ring darf nicht „0 von 0“ oder `NaN` zeigen, sondern „Kein Plan“ mit Link zu `/plan` (Test in Task 4).
2. **Plus zweimal oder Seite neu geladen:** `/plan?neu=1` darf nur eine neue Einheit anlegen; der Parameter verschwindet danach (Test in Task 3).
3. **iPhone mit Home-Balken:** Die Leiste darf keinen Inhalt verdecken; die letzte Karte muss über der Leiste erreichbar sein (Prüfung im Browser in Task 5).
4. **Mehrere Gruppen:** Die Auswahl auf Home muss weiter funktionieren und Ring, Streak und Punkte wechseln mit (Prüfung im Browser in Task 5).
5. **Lange Namen:** Gruppen- und Personennamen werden mit „…“ gekürzt statt die Karte zu sprengen (Prüfung im Browser in Task 5).

---

### Task 1: Farben, Formen und Icons

**Files:**
- Modify: `src/styles.css`
- Create: `src/ui/icons.tsx`

**Interfaces:**
- Produces: CSS-Variablen `--bg --card --line --fg --muted --accent --on-accent --radius-card` (24px) in `:root`; Klassen `.card` (neu gestaltet), `.tile-row` (2 Spalten, Abstand 12px), `.icon-btn` (runder 44px-Button in Kartenfarbe), `.page-header` (Überschrift links, Aktionen rechts), `.truncate` (eine Zeile mit „…“).
- Produces: `HomeIcon`, `PlanIcon`, `CameraIcon`, `GroupIcon`, `AccountIcon`, `PlusIcon` aus `src/ui/icons.tsx`, jeweils `({ size?: number }) => JSX.Element`, Standard 24, `aria-hidden="true"`, gleicher Strich wie `src/features/auth/icons.tsx` (`line`-Objekt, Strichstärke 1.8).

- [ ] **Step 1:** In `:root` die Farbwerte aus den Global Constraints setzen; `button` nutzt `background: var(--accent); color: var(--on-accent)`; `input/select/textarea` mit Rand `var(--line)` und Ecken 14px; `.card` mit `var(--card)`, Ecken `var(--radius-card)`, feine Linie `1px solid var(--line)`. Auf der Login-Seite `#fff` auf Akzentflächen (`.auth-primary`) durch `var(--on-accent)` ersetzen.
- [ ] **Step 2:** Tipp-Feedback für alle `button` und `.icon-btn`: `transform: scale(.97)` bei `:active`, Übergang 120ms nur in `@media (prefers-reduced-motion: no-preference)`.
- [ ] **Step 3:** Die sechs Icons zeichnen (Haus, Liste mit Haken, Kamera, zwei Personen, eine Person, Plus) in einem 24er-Raster.
- [ ] **Step 4:** Prüfen: `npx tsc -b --noEmit` und `npm test` laufen grün.
- [ ] **Step 5:** Commit `feat(design): Farbschema Nacht und Sand und eigene Icons`.

### Task 2: Leiste unten und Account-Grundgerüst

**Files:**
- Create: `src/ui/BottomNav.tsx`, `src/features/account/AccountPage.tsx`, `src/features/account/account.test.tsx`
- Modify: `src/App.tsx`, `src/i18n/de.ts`, `src/features/groups/GroupsPage.tsx`, `src/styles.css`

**Interfaces:**
- Consumes: Icons aus Task 1.
- Produces: `BottomNav(): JSX.Element` (fünf `NavLink`s: `/` Home, `/plan` Plan, `/post` Kamera, `/gruppen` Gruppe, `/account` Account); Route `/account` → `AccountPage`.
- Produces in `de.ts`: `nav: { home: 'Home', plan: 'Plan', post: 'Training posten', groups: 'Gruppe', account: 'Account' }` (ersetzt `home.nav`), `account: { title: 'Account', notifications: 'Benachrichtigungen', admin: 'Admin-Bereich', signOut: 'Abmelden' }`.

- [ ] **Step 1: Failing tests in `src/features/account/account.test.tsx`**
  - `nav shows five icon links with labels`: `BottomNav` in `MemoryRouter` rendern; `getByRole('link', { name: de.nav.home })` … `de.nav.account` existieren, und kein Link in der Leiste zeigt auf `/admin` (Admin ist nicht mehr in der Leiste).
  - `account shows admin link only for admins`: `useSession` wie in `src/features/admin/admin.test.tsx` mocken; mit `is_admin: true` gibt es `getByRole('link', { name: de.account.admin })` mit `href="/admin"`, mit `false` nicht.
  - `sign out calls supabase`: `supabase.auth.signOut` mocken, auf `de.account.signOut` klicken, `expect(signOut).toHaveBeenCalled()`.
- [ ] **Step 2:** `npm test -- account` → FAIL (Module fehlen).
- [ ] **Step 3:** `BottomNav` bauen: feste Leiste in `var(--card)`, Linie oben, `padding-bottom: env(safe-area-inset-bottom)`; Icons gedämpft, aktiv in `var(--fg)` mit 4px-Akzentpunkt darunter; Kamera als 56px-Kreis in `var(--accent)`, 16px nach oben versetzt; jeder Link mit `aria-label`.
- [ ] **Step 4:** `AccountPage` bauen: `.page-header` mit `de.account.title`, Name aus `useSession().profile`, Abschnitt `de.account.notifications` mit `<PushSettings />` (aus `GroupsPage` hierher verschieben), Admin-Link nur bei `profile.is_admin`, Button `de.account.signOut` → `supabase.auth.signOut()`, danach `navigate('/login')`.
- [ ] **Step 5:** In `App.tsx` das alte `<nav>` durch `<BottomNav />` ersetzen, den Platz unten auf `calc(96px + env(safe-area-inset-bottom))` setzen, die Route `/account` ergänzen.
- [ ] **Step 6:** `npm test` → PASS, `npx tsc -b --noEmit` grün.
- [ ] **Step 7:** Commit `feat(nav): Icon-Leiste mit Kamera und Account-Tab`.

### Task 3: Kopfzeile mit Plus und „Training planen“

**Files:**
- Create: `src/ui/PageHeader.tsx`
- Modify: `src/features/plan/PlanPage.tsx`, `src/features/plan/plan.test.tsx`, `src/features/groups/GroupsPage.tsx`, `src/i18n/de.ts`

**Interfaces:**
- Produces: `PageHeader({ title, subtitle?, plus? }: { title: string; subtitle?: string; plus?: boolean }): JSX.Element`. Bei `plus` erscheint rechts ein `.icon-btn`-Link auf `/plan?neu=1` mit `aria-label={de.header.planTraining}`.
- Produces in `de.ts`: `header: { planTraining: 'Training planen' }`.

- [ ] **Step 1: Failing tests in `src/features/plan/plan.test.tsx`**
  - `plus link opens plan with new session`: `PageHeader` mit `plus` rendern, Link `de.header.planTraining` hat `href="/plan?neu=1"`.
  - `neu=1 adds exactly one empty session for today`: `useSession`, `usePlansOf` (`{ data: [] }`), `useTemplates`, `useAllMembers`, `useSavePlan` und `today` (`'2026-12-22'`, ein Dienstag) mocken; `PlanPage` unter `/plan?neu=1` rendern. Erwartet: genau ein Feld `getAllByLabelText(de.plan.name)` (Länge 1) im Abschnitt „Dienstag“, und nach erneutem Rendern ist es weiter genau eins (der Parameter ist weg).
- [ ] **Step 2:** `npm test -- plan` → FAIL.
- [ ] **Step 3:** `PageHeader` bauen (Titel groß, Schrift 28px, Gewicht 700, Zeichenabstand -.02em).
- [ ] **Step 4:** In `PlanPage` per `useSearchParams` reagieren: sobald `drafts` geladen sind und `neu=1` gesetzt ist, einmal `add(weekdayOf(t))` aufrufen und den Parameter mit `{ replace: true }` entfernen; das neue Namensfeld bekommt den Fokus. `<h1>` durch `<PageHeader title={de.plan.title} plus />` ersetzen.
- [ ] **Step 5:** `GroupsPage`: `<h1>` durch `<PageHeader title={de.nav.groups} plus />` ersetzen und Karten auf die neuen Klassen umstellen (nur Aussehen).
- [ ] **Step 6:** `npm test` → PASS.
- [ ] **Step 7:** Commit `feat(plan): Plus-Button öffnet neue Einheit`.

### Task 4: Home neu

**Files:**
- Create: `shared/domain/progress.ts`, `shared/domain/progress.test.ts`, `src/features/home/HomeTiles.tsx`, `src/features/home/home.test.tsx`
- Modify: `src/features/home/HomePage.tsx`, `src/i18n/de.ts`, `src/styles.css`

**Interfaces:**
- Produces: `weekProgress(slots: SessionSlot[]): { done: number; planned: number }`: `done` zählt `erledigt` und `ausgewichen`, `planned` alle Slots außer `joker`.
- Produces: `monthDots(posts: Post[], userId: string, today: LocalDate): { date: LocalDate; trained: boolean; isToday: boolean }[]`: ein Eintrag je Tag des Monats von `today` (über `monthRange`), `trained`, wenn ein Post dieses Nutzers `takenOn === date` hat.
- Produces: `ProgressRing({ done, planned })`, `StreakTile({ weeks })`, `MonthDots({ dots, label })` aus `HomeTiles.tsx`.
- Produces in `de.ts`: `home.greeting: (name: string) => \`Hey ${name}\``, `home.trainings: 'Trainings'`, `home.ofPlanned: (d: number, p: number) => \`${d} von ${p}\``, `home.streakUnit: 'Wochen'`, `home.streakLabel: 'Serie'`, `home.noPlanShort: 'Kein Plan'`; `home.postButton` entfällt.

- [ ] **Step 1: Failing tests in `shared/domain/progress.test.ts`**
  - `weekProgress counts done and moved, ignores joker`: Slots `[erledigt, ausgewichen, joker, offen, verpasst]` → `{ done: 2, planned: 4 }`.
  - `weekProgress empty`: `[]` → `{ done: 0, planned: 0 }`.
  - `monthDots covers the whole month`: `today = '2026-02-10'` → Länge 28, erster Eintrag `'2026-02-01'`, letzter `'2026-02-28'`.
  - `monthDots marks only own posts and today`: Posts von `u` am `'2026-02-03'` und von `x` am `'2026-02-04'` → nur `02-03` hat `trained: true`; nur `02-10` hat `isToday: true`.
- [ ] **Step 2: Failing tests in `src/features/home/home.test.tsx`**
  - `ring shows done of planned`: `ProgressRing({ done: 3, planned: 4 })` zeigt `de.home.ofPlanned(3, 4)`.
  - `ring without plan links to plan`: `ProgressRing({ done: 0, planned: 0 })` zeigt Link `de.home.noPlanShort` auf `/plan` und kein `NaN`.
- [ ] **Step 3:** `npm test -- progress home` → FAIL.
- [ ] **Step 4:** Die beiden Funktionen in `shared/domain/progress.ts` und die drei Kacheln in `HomeTiles.tsx` bauen. Ring als SVG mit Radius 16 und Strich 3, Spur `var(--line)`, Bogen `var(--accent)`, `stroke-linecap: round`. Punkte 6px in einem Raster mit 7 Spalten: `var(--line)` leer, `var(--fg)` trainiert, heute mit Akzent-Ring.
- [ ] **Step 5:** `HomePage` umbauen: `PageHeader` mit `de.home.greeting(name)` als Untertitel, `de.home.thisWeek` als Titel und `plus`; darunter `.tile-row` mit Ring (aus `weekProgress` der eigenen Slots in `week.memberWeeks`) und `StreakTile weeks={data.streak}`; Karte mit `MonthDots` (Monatsname per `toLocaleDateString('de-DE', { month: 'long' })`); Karte „Heute“ wie bisher, ohne den Post-Button; Wochenübersicht mit Link ins Fitnessbuch bleibt. `useGroupData(groupId, today, 5)`, damit die Posts des ganzen Monats geladen sind. Namen in der Heute-Liste bekommen `.truncate`; die Gruppenauswahl bekommt die neuen Feld-Stile.
- [ ] **Step 6:** `npm test` → PASS, `npx tsc -b --noEmit` grün.
- [ ] **Step 7:** Commit `feat(home): Ring, Serie und Punkte-Kalender`.

### Task 5: Im Browser prüfen und Pull Request

**Files:** keine neuen

- [ ] **Step 1:** Dev-Server über `.claude/launch.json` starten und in Handy-Größe (375×812) öffnen. Login-Seite: Farben neu, Aufbau unverändert.
- [ ] **Step 2:** Eingeloggt (Testkonto aus `.env.local` bzw. Seed, sonst Gabriel um eine Anmeldung im Browser-Fenster bitten) prüfen: Home, Plan (Plus → neues Feld hat Fokus), Gruppe, Account, Kamera-Button öffnet `/post`. Review-Focus-Punkte 3–5 einzeln ansehen. Konsole ohne Fehler.
- [ ] **Step 3:** `web-design-guidelines` und `unslop` über die geänderten Dateien laufen lassen und echte Funde beheben.
- [ ] **Step 4:** `npx tsc -b --noEmit` und `npm test` grün; Screenshots für Gabriel.
- [ ] **Step 5:** `gh pr list --state all` prüfen, dann Branch pushen und PR „Redesign Basis“ gegen `main` öffnen; Gabriel merged selbst.
