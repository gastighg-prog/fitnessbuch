# Redesign nach dem Login – Design

Stand: 2026-12-20 · Autor: Claude mit Gabriel · Status: freigegeben

## 1. Worum es geht und warum

Die Login-Seite gefällt Gabriel, alles danach nicht: Die Leiste unten besteht aus Text, die Gruppen-Seite ist eine schlichte Liste, und es gibt keinen eigenen Platz für das Profil. Die App soll nach dem Login so ruhig, rund und hochwertig wirken wie gute Fitness-Apps, mit einer eigenen Farbe statt Schwarz mit Orange.

Vorbilder (nur als Anlehnung, nicht zum Nachbauen): dunkle Karten-Oberflächen mit stark gerundeten Ecken, großen Zahlen, Fortschrittsringen, Punkte-Kalender, runden Icon-Buttons oben rechts und einer Leiste nur aus Icons.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Neues Farbschema „Nacht und Sand“ für die ganze App, die Login-Seite eingeschlossen.
- Untere Leiste nur aus Icons: Home · Plan · (Kamera) · Gruppe · Account. Die Kamera ist ein runder, hervorgehobener Button in der Mitte zum Posten.
- Runder Plus-Button oben rechts, der direkt „Training planen“ öffnet.
- Gruppe wird ein „Club View“ im sportlich-hochwertigen Stil mit Wappen, nächstem gemeinsamen Training, Wochenfortschritt, Rangliste, neuesten Fotos, Einladen und einem Club-Kalender.
- Neuer Account-Bereich.

**Nicht-Ziele (vorerst)**
- Videos posten. Gabriel hat Videos am Anfang erwähnt; die Kamera bleibt vorerst bei Fotos. Das wird ein eigenes Projekt.
- Chat, Kommentare und Likes bleiben weiterhin außen vor.
- Kein Hell-Modus.
- Wiederkehrende Kalender-Termine, Erinnerungen per Push zu Terminen.

**Anti-Ziele**
- Kein verspielter Comic- oder Spiele-Look in der Art von Clash of Clans. Sportlich-premium, eher Strava/Nike.
- Keine überladenen Seiten. Lieber wenig Text, große Zahlen, viel Luft.
- Kein „KI-Look“ (generische Verläufe, zufällige Emojis, Standard-Karten ohne Haltung).
- Keine 1:1-Kopie der Vorbild-Bilder.

## 3. Rahmen

- Vite + React + Supabase, PWA, gehostet auf Vercel. Alle Texte auf Deutsch in `src/i18n/de.ts`.
- Handy zuerst: alles muss in Handy-Größe gut aussehen und mit dem Daumen bedienbar sein (Tippflächen mindestens 44 px, Abstand zum Home-Balken über `env(safe-area-inset-bottom)`).
- Gruppen haben höchstens 10 Mitglieder (bestehende Regel). Das hält Rangliste und Zusagen klein.
- Bestehende Funktionen bleiben erhalten: Posten mit Warteschlange, Joker, Anstupsen, Fitnessbuch, Push-Einstellungen, Admin.

## 4. Wege, es zu bauen

1. **Auf dem Bestehenden aufbauen (gewählt):** das eigene CSS in `src/styles.css` mit Farbvariablen und ein paar gemeinsamen Klassen erweitern, die Icons selbst als SVG zeichnen. Keine neue Bibliothek.
2. **Tailwind oder ein UI-Kit (shadcn o. Ä.) einführen:** Jede Seite müsste neu geschrieben werden, ohne dass man davon etwas sieht. Verworfen.
3. **Icon-Bibliothek (z. B. Lucide):** schnell, aber Gabriel wollte eigene, passende Icons. Für zehn Icons lohnt keine Abhängigkeit. Verworfen.

Claude hat den Weg gewählt, Gabriel hat das Design freigegeben.

## 5. Das Design

### 5.1 Farben und Form

| Rolle | Wert |
|---|---|
| Hintergrund | `#161616` |
| Karte | `#10232A` (Petrol) |
| Linien, leere Ringe und Punkte | `#2A3A42` (aus `#3D4D55` abgedunkelt) |
| Text | `#E9DFD8` (heller Sand) |
| Gedämpfter Text | `#A79E9C` |
| Akzent | `#B58863` (Sand-Kupfer): Kamera-Button, Ringe, aktive Icons, Hauptbuttons |
| Text auf Akzent | `#161616` |

- Karten: Ecken 20–24 px, keine harten Rahmen, höchstens eine feine Linie.
- Runde Icon-Buttons (Plus, Profilbild): 40–44 px Kreis in Kartenfarbe.
- Große Zahlen in kräftiger Schrift (Streak, Fortschritt); Überschriften groß und eng gesetzt wie auf der Login-Seite.
- Schrift bleibt die Systemschrift.
- Die Login-Seite übernimmt Akzent und Farben, ihr Aufbau bleibt.
- Bewegung sparsam: Tipp-Feedback (leichtes Verkleinern), weiche Übergänge, `prefers-reduced-motion` respektieren.

### 5.2 Leiste und Kopfzeile

- Leiste unten fest, Kartenfarbe mit feiner Linie oben. Fünf Plätze: Home (Haus), Plan (Liste mit Haken), Kamera (runder Akzent-Kreis, ragt leicht über die Leiste hinaus, führt zu `/post`), Gruppe (zwei Personen), Account (Person).
- Aktives Icon in Textfarbe mit kleinem Akzent-Punkt darunter, inaktive gedämpft. Jedes Icon hat ein `aria-label` auf Deutsch.
- Der Admin-Link verschwindet aus der Leiste und wandert in den Account.
- Kopfzeile auf Home, Plan und Gruppe: große Überschrift links, rechts der runde Plus-Button. Plus öffnet „Training planen“, also den bestehenden Editor für eine neue Einheit im Plan.
- Icons: eigene SVG-Linien-Icons im gleichen Strich wie die Login-Icons (`src/features/auth/icons.tsx`), gesammelt an einer Stelle.

### 5.3 Home

- Begrüßung klein, darunter „Diese Woche“ groß.
- Zwei Kacheln nebeneinander: Ring „x von y Trainings“ der Woche und die Streak-Zahl in Wochen.
- Breite Karte mit Punkte-Kalender des Monats: trainierte Tage hell, heute im Akzent hervorgehoben.
- Karte „Heute“: wer aus der Gruppe heute schon trainiert hat, mit den bestehenden Aktionen (Joker, Anstupsen).
- Wochenübersicht der Gruppe mit Link ins Fitnessbuch bleibt.
- Der bisherige große Post-Button entfällt, die Kamera in der Leiste übernimmt.
- Bei mehreren Gruppen bleibt die Auswahl der Gruppe, nur schöner gestaltet.

### 5.4 Account

- Profilbild und Name ändern (Spalten `profiles.avatar_path` und `display_name` gibt es schon).
- Eigene Statistik: Trainings gesamt, längste Streak, Trainings diesen Monat.
- Galerie der eigenen Fotos, neueste zuerst, als Raster; Tippen öffnet das Foto groß.
- Benachrichtigungen: die bestehenden Push-Einstellungen, die bisher auf der Gruppen-Seite stehen.
- Abmelden; Admin-Bereich nur für Admins.

### 5.5 Gruppe (Club View)

- Kopf: Wappen (Form mit Symbol in Club-Farbe), Club-Name, Mitgliederzahl, Button „Einladen“ (bestehender Einladungslink).
- „Nächstes gemeinsames Training“: der nächste Termin aus dem Club-Kalender mit Datum, Uhrzeit, Ort, Zusagen als kleine Avatare und Button „Bin dabei“ zum Zu- und Absagen. Ohne Termin: Hinweis und Button „Termin eintragen“.
- Wochenfortschritt der Gruppe: erledigte von geplanten Trainings aller Mitglieder als Balken oder Ring.
- Rangliste der Woche: Mitglieder sortiert nach erledigten Trainings, bei Gleichstand nach Anteil am eigenen Plan.
- Neueste Fotos: die letzten Posts der Gruppe als Reihe, Link ins Fitnessbuch.
- Button „Kalender“ öffnet den Club-Kalender.
- Mehrere Gruppen: Umschalter oben; „Neuen Club gründen“ bleibt unten auf der Seite.
- Wappen und Name bearbeiten: über das Wappen, nur für den Ersteller der Gruppe.

### 5.6 Club-Kalender

- Monatsansicht mit markierten Tagen, darunter die Liste der kommenden Termine.
- Termin: Art (Training, Rennen oder Event), Titel, Datum und Uhrzeit, Ort (optional), Notiz (optional).
- Jedes Mitglied darf Termine eintragen; ändern und löschen darf nur, wer ihn angelegt hat.
- Jedes Mitglied kann mit „Bin dabei“ zusagen und die Zusage zurückziehen; man sieht, wer dabei ist.

### 5.7 Neue Daten in Supabase

- `groups`: neue Spalten `crest_color` (eine von etwa 6 festen Farben) und `crest_icon` (eins von etwa 6 festen Symbolen), beide mit Vorgabewert.
- `group_events`: `id`, `group_id`, `created_by`, `kind` (`training`, `rennen`, `event`), `title` (1–60 Zeichen), `starts_at` (Zeitpunkt), `location` (optional, bis 80 Zeichen), `note` (optional, bis 200 Zeichen), `created_at`.
- `event_rsvps`: `event_id`, `user_id`, Primärschlüssel aus beiden.
- Zugriffsregeln: Lesen und Anlegen nur für Mitglieder der Gruppe; Termin ändern und löschen nur durch den Ersteller; Zusage setzen und löschen nur für sich selbst; Wappen und Name ändern nur durch den Ersteller der Gruppe.

## 6. Reihenfolge

Drei Pull Requests, jeder für sich nutzbar:

1. **Basis:** Farben, Form, Icons, neue Leiste mit Kamera, Kopfzeile mit Plus, Home neu, Login in den neuen Farben. Account und Gruppe bekommen schon das neue Aussehen, aber noch nicht die neuen Inhalte.
2. **Account:** Profil, Statistik, Galerie, Benachrichtigungen, Abmelden, Admin.
3. **Club View mit Kalender:** Wappen, nächstes Training, Fortschritt, Rangliste, Fotos, Kalender, Zusagen, neue Tabellen.

## 7. Calls von Claude (zum Prüfen)

- Linienfarbe `#2A3A42` statt `#3D4D55`, damit leere Ringe und Punkte ruhiger wirken.
- Plus-Button auf Home, Plan und Gruppe, nicht im Account.
- Rangliste nach erledigten Trainings der Woche.
- „Nächstes gemeinsames Training“ kommt aus dem Club-Kalender, nicht aus den Trainingspartnern im Plan.
- Wappen und Name darf nur der Ersteller ändern.
- Videos sind ein eigenes Projekt nach diesem Redesign.

## 8. Dem Bauenden überlassen

- Genaue Abstände, Schriftgrößen, Icon-Formen und Wappen-Symbole im Rahmen von 5.1.
- Aufteilung der Komponenten und CSS-Klassen.
- Wie die Monatsansicht im Kalender im Detail aussieht, solange sie zum Punkte-Kalender auf Home passt.
