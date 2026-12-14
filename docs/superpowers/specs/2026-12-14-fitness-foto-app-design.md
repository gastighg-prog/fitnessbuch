# Fitness-Foto-App – Design

Stand: 2026-12-14 · Autor: Claude mit Gabriel · Status: zur Abstimmung

## 1. Worum es geht und warum

Gabriel und sein Trainingspartner (später weitere Freunde) wollen sich gegenseitig beim Sport dranhalten. Jeder hat seinen eigenen Trainingsplan. Nach jeder Einheit schickt man ein **Live-Foto** in ein gemeinsames Album, ähnlich wie bei Retro. Aus den Fotos entsteht ein **Fitnessbuch** der Gruppe.

Der Kern ist **Verbindlichkeit**: Auch wenn man mal nicht zusammen trainieren kann, sieht der Partner, dass man trotzdem trainiert hat, und man sieht auch, wenn jemand ausgelassen hat.

Das ist die erste von drei getrennten Apps (danach Habit-Tracker, dann Kalorienzähler). Diese hier soll nur das oben Beschriebene können.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Jeder stellt seinen Trainingsplan selbst zusammen (z. B. Push/Pull/Beine, Laufen, Schwimmen, Rennrad).
- Nach dem Training: Live-Foto aufnehmen und in die Gruppe schicken, mit wenigen Tipps.
- Fitnessbuch zeigt pro Woche, wer wann trainiert hat, und macht Lücken sichtbar.
- Gemeinsame Serie, Anstupsen und Joker halten die Gruppe zusammen.
- Läuft auf iPhone und Android, wird per Link geteilt, alle haben dieselben Funktionen.
- Admin-Ansicht für Gabriel am PC.

**Nicht-Ziele (vorerst)**
- Kein App Store / Play Store.
- Keine Fotos aus der Galerie.
- Keine Kommentare, Likes oder Chat.
- Kein Wetteinsatz (Idee 5, später).
- Kein Export/Druck des Fitnessbuchs.
- Keine Trainingsdaten wie Gewichte, Sätze, Strecken oder Pulswerte.
- Keine Verbindung zu Strava, Apple Health usw.

**Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)**
- Posten dauert länger als ein paar Sekunden oder hakt regelmäßig.
- Die App fühlt sich nach Strafe an statt nach Motivation (deshalb Joker und sanfte Lücke).
- Fotos sind für Leute außerhalb der Gruppe sichtbar.
- Freunde einzuladen ist umständlich.
- Es entstehen laufende Kosten.

## 3. Rahmenbedingungen

- Geräte: iPhone und Android gemischt.
- Verteilung nur per Link, ohne Store, ohne Kosten.
- Nur Live-Fotos aus der App-Kamera.
- Sprache der App: Deutsch.
- Zeitzone: Europe/Berlin.

## 4. Bauweisen (betrachtet)

| | Bauweise | Vor- und Nachteile |
|---|---|---|
| **A (gewählt)** | Installierbare Web-App (PWA) über Link + fertiger Online-Dienst (Supabase) für Login, Datenbank, Fotos | Kostenlos, keine Prüfung, ein Bugfix ist sofort bei allen, iPhone und Android gleich. Nachteil: Push-Mitteilungen auf dem iPhone nur, wenn die App auf dem Home-Bildschirm liegt (iOS 16.4+); Front- und Rückkamera nicht gleichzeitig. |
| B | Echte Handy-App ohne Store (TestFlight / Android-Datei) | Etwas flüssigere Kamera. Aber 99 €/Jahr bei Apple, Einladung pro Person, Versionen laufen nach 90 Tagen ab; bei Android ab 2027 Registrierungspflicht. Widerspricht „einfach Link teilen“. |
| C | Wie A, aber eigener Server | Kein spürbarer Vorteil, mehr Arbeit und Wartung. |

**Gabriel hat A gewählt**, weil nur damit „Link teilen und alle haben dasselbe“ für beide Systeme ohne Kosten funktioniert. Ein späterer Umstieg auf eine Store-App bleibt möglich.

## 5. Was Gabriel entschieden hat

- Eine App (Fotoalbum und Training zusammen), nicht zwei.
- Trainingsplan frei einstellbar, verschiedene Plan-Arten; Sportarten: Krafttraining, Laufen, Schwimmen, Radfahren.
- Bei fehlendem Foto: (1) sichtbare Lücke im Buch, (2) gemeinsame Serie, (3) Anstupsen, (4) Joker für Krank-/Pausentage.
- Nur Live-Fotos.
- Doppelbild wie bei BeReal: erst Rückkamera, dann automatisch ~1 s später Frontkamera, angezeigt als großes Bild mit kleinem Selfie in der Ecke.
- Beide Fotos werden getrennt gespeichert, damit das später umgestellt werden kann. Start: Doppelbild Standard, Selfie per Tipp weglassbar; Admin-Schalter für alle.
- Web-App per Link (Bauweise A), Admin-Ansicht am PC.

## 6. Wie die App funktioniert

### 6.1 Konto und Gruppen
- Anmeldung mit **E-Mail und Passwort** (mind. 8 Zeichen), ohne Mailversand. *Gabriels Entscheidung (14.12.):* Supabase verschickt ohne eigenen Mailserver nur Links und nur an Team-Mitglieder, deshalb kein Code per Mail. Passwort vergessen: Admin setzt es im Supabase-SQL-Editor zurück.
- Profil: Name, Profilbild (optional).
- Eine Gruppe hat einen Namen und Mitglieder. Einladen per Link; wer ihn öffnet und sich anmeldet, ist drin.
- *Claudes Entscheidung:* Eine Person kann in mehreren Gruppen sein (z. B. „Gabriel & Freund“ und später eine größere Runde). Gruppengröße bis 10.

### 6.2 Trainingsplan
- Jede Person hat **einen** Wochenplan, der in allen ihren Gruppen sichtbar ist.
- Pro Wochentag null, eine oder mehrere Einheiten.
- Eine Einheit hat: Sportart (Kraft, Laufen, Schwimmen, Radfahren, Sonstiges), einen Namen (z. B. „Push“, „5 km locker“) und optional „gemeinsam mit …“ (andere Gruppenmitglieder).
- Vorlagen zum schnellen Start: Push/Pull/Beine, Oberkörper/Unterkörper, Ganzkörper. Danach frei änderbar.
- Planänderungen gelten ab dem Tag der Änderung; vergangene Tage bleiben so, wie sie geplant waren.
- **Oben auf dem Startbildschirm**: die heutigen Einheiten von dir und den anderen, mit Status (offen / erledigt / Joker).

```
┌─────────────────────────────┐
│ Heute, Mo 14.12.   🔥 12 Wo. │
│ Du:      Push (Kraft)   ○   │
│ Freund:  Laufen 5 km    ✓   │
│        [ 📷 Training posten ] │
├─────────────────────────────┤
│ Diese Woche  (Fitnessbuch)  │
│      Mo Di Mi Do Fr Sa So   │
│ Du   ○  🖼  ·  🖼  ·  🖼  ·   │
│ Fr.  🖼  ·  🖼  ·  🃏 🖼  ·   │
└─────────────────────────────┘
○ offen   🖼 Foto   🃏 Joker   ▢ Lücke   · kein Training geplant
```

### 6.3 Foto posten
- Knopf „Training posten“ öffnet den eigenen Kamera-Bildschirm der App (keine Galerie).
- Ein Druck: Rückkamera-Foto, automatischer Wechsel, Frontkamera-Foto ~1 s später. Selfie kann vor dem Absenden weggelassen werden.
- Dann wählt man, welche geplante Einheit das war (die heutige ist vorausgewählt) oder „Extra-Training“ für Ungeplantes. *Claudes Entscheidung:* Extra-Trainings sind erlaubt und erscheinen im Buch, zählen aber nicht für die Serie.
- Optional eine kurze Bildunterschrift.
- Das Foto geht an alle Gruppen der Person. *Claudes Entscheidung:* einfacher als Auswahl pro Post; da der Plan gruppenübergreifend ist, passt das.
- Nachträglich posten geht nicht (Live-Prinzip). Posten für „heute“ ist bis 23:59 möglich.
- **Ausweichtermin** (Gabriels Wunsch): Beim Posten kann man statt der heutigen Einheit auch eine **andere noch offene Einheit derselben Woche (Mo–So)** wählen, egal ob sie verpasst wurde oder erst später geplant ist. Das Foto liegt dann am tatsächlichen Trainingstag, ist als „Ausweichtermin für Mi · Pull“ markiert, und die ursprüngliche Einheit gilt als erledigt. *Claudes Entscheidung:* nur innerhalb derselben Woche, damit die Serie eindeutig bleibt.

### 6.4 Fitnessbuch
- Pro Gruppe, nach Wochen geblättert (neueste zuerst), wie Seiten eines Albums.
- Raster Tage × Mitglieder. Geplanter Tag ohne Foto nach Tagesende = **verpasst** (leicht markiertes Feld, kann bis Sonntag per Ausweichtermin nachgeholt werden). Nach Sonntag werden alle noch verpassten Einheiten zur endgültigen **sichtbaren Lücke**. Nachgeholte Einheiten zeigen einen Verweis auf den Ausweichtag. Joker-Tage zeigen ein Joker-Symbol.
- Tippen auf ein Foto öffnet es groß mit Selfie, Einheit, Uhrzeit, Unterschrift.

### 6.5 Gemeinsame Serie
- Gezählt in **Wochen**. Eine Woche zählt, wenn **jedes** Gruppenmitglied alle geplanten Einheiten mit Foto (auch per Ausweichtermin) oder Joker erledigt hat. Eine Woche, in der jemand Lücken hat, setzt die Serie auf 0.
- *Claudes Entscheidung:* Wochen statt Tage, weil die Pläne an verschiedenen Tagen liegen und eine Tagesserie unfair wäre.
- Eine Woche ohne geplante Einheiten bei allen unterbricht die Serie nicht.
- Anzeige oben auf dem Startbildschirm.

### 6.6 Joker
- Man kann eine geplante Einheit von heute oder morgen als „Krank“ oder „Pause“ markieren.
- *Claudes Entscheidung:* höchstens 2 Joker pro Person und Monat, im Admin änderbar. Ohne Grenze würde der Joker die Verbindlichkeit aushebeln.

### 6.7 Anstupsen und Mitteilungen
- Hat ein Mitglied heute noch eine offene Einheit, können die anderen es **einmal pro Tag** anstupsen → Push-Mitteilung „Freund stupst dich an: Push steht noch aus 💪“.
- Mitteilung, wenn jemand aus der Gruppe ein Training gepostet hat (abschaltbar).
- Beim ersten Öffnen auf dem iPhone: Anleitung „Zum Home-Bildschirm hinzufügen“, sonst keine Mitteilungen.

### 6.8 Admin-Ansicht (PC)
- Eigene Seite in derselben Web-App, nur für Gabriels Konto (Rolle „Admin“).
- Übersicht über Personen, Gruppen und Posts; Posts und Personen löschen.
- Einstellungen: Doppelbild Standard an/aus, Joker-Grenze pro Monat, Plan-Vorlagen bearbeiten.
- Fehlerliste: in der App aufgetretene Fehler mit Zeit, Gerät und Meldung, als Hilfe für Bugfixes.

## 7. Technik (Claudes Entscheidungen, Gabriel hat das „Wie“ übergeben)

- Web-App (PWA) mit React, TypeScript und Vite; installierbar über Manifest und Service Worker.
- Supabase (kostenlose Stufe): Login per E-Mail-Code, Postgres-Datenbank mit Zugriffsregeln (jeder sieht nur seine Gruppen), privater Foto-Speicher mit zeitlich begrenzten Links.
- Push-Mitteilungen über Web Push; Versand und der nächtliche Tagesabschluss (Lücken, Serie) über Supabase-Funktionen mit Zeitplan.
- Fotos vor dem Hochladen auf etwa 1600 px verkleinert, damit der Gratisspeicher lange reicht.
- Hosting der Web-App kostenlos (z. B. Vercel oder Netlify), Code in einem privaten GitHub-Repository.

## 8. Dem Entwickler überlassen

- Genaues Aussehen, Farben, Schrift, Animationen.
- Datenbankaufbau im Detail.
- Wie der Kamera-Bildschirm technisch umgesetzt wird, solange er die Abläufe aus 6.3 erfüllt.
- Verhalten bei schlechtem Netz (Mindestanforderung: Post wird nicht verloren, sondern erneut versucht).

## 9. Später (bewusst nicht in Version 1)

Gabriel hat entschieden, diese Wünsche erst nach einigen Wochen Nutzung anzugehen:
- **Live-Aktivitäten / Dynamic Island und Startbildschirm-Widgets:** nur mit echter Handy-App möglich (Umstieg auf Bauweise B).
- **Eigenes GPS-Tracking** für Laufen/Rad: in der Web-App unzuverlässig (GPS stoppt bei gesperrtem Bildschirm), braucht echte App.
- **Strava-Anbindung:** technisch auch als Web-App möglich, aber Strava verbietet seit Ende 2024, Aktivitätsdaten anderen Personen anzuzeigen. Sinnvoll wäre nur: Lauf in Strava erkannt → Erinnerung, das Foto zu posten.
- Apple Health / Google Fit: nur mit echter App.
- Wetteinsatz, Export/Druck des Fitnessbuchs.

Damit ein späterer Umstieg leicht ist, liegt die gesamte Logik (Plan, Serie, Lücken, Joker) in Datenbank und Server-Funktionen, nicht nur in der Web-Oberfläche.
