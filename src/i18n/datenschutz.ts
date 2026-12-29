/**
 * Die Datenschutzerklärung. Eigene Datei, weil sie lang ist.
 * Jeder Satz muss zum Code passen: Wer etwas Neues speichert, eine Frist ändert oder einen Dienst dazunimmt, ändert auch hier etwas.
 */
export interface Erklaerung { titel: string; stand: string; teile: { titel: string; text: string[] }[] }
export const erklaerung: Erklaerung = {
  titel: 'Datenschutzerklärung',
  stand: 'Stand: 29. Dezember 2026',
  teile: [
    { titel: 'Kurz gesagt', text: [
      'Proof speichert nur, was die App braucht. Es gibt keine Werbung und kein Tracking, und wir verkaufen keine Daten.',
      'Deine Fotos und deinen Plan sehen nur Leute aus deinen Clubs und der Admin der App.',
      'Du kannst deinen Account jederzeit selbst löschen: Account, Einstellungen, Account löschen.',
    ] },
    { titel: 'Wer verantwortlich ist', text: [
      'Verantwortlich für Proof ist der Admin der App. Bei allen Fragen zu deinen Daten erreichst du uns unter app.proof.support@gmail.com.',
    ] },
    { titel: 'Was wir speichern', text: [
      'Damit du dich anmelden kannst: deine E-Mail und dein Passwort. Das Passwort ist so verschlüsselt, dass es niemand lesen kann. Dazu, wann, mit welchem Gerät und mit welcher IP-Adresse du dich angemeldet hast.',
      'Wenn du dich mit Google anmeldest: deine E-Mail, deinen Namen und den Link zu deinem Google-Bild. Das bekommen wir von Google. Den Vornamen schlagen wir dir vor, das Bild benutzen wir nicht.',
      'Dein Profil: deinen Namen, deine Sprache und dein Bild, wenn du eins hochlädst.',
      'Deine Trainingsfotos: das Foto, das Selfie, das Datum, das Training und deinen Text dazu. Wo du ein Foto gemacht hast, speichern wir nicht.',
      'Dein Training: deinen Plan, dein Ziel, dein Event, deine Joker, deine Gewichte, Wiederholungen und Zeiten.',
      'Deine Clubs: wo du Mitglied bist, Termine, Zusagen, Stempel, Einladungen und wer wen angestupst hat.',
      'Wenn du Mitteilungen einschaltest: die Adresse, unter der dein Gerät Mitteilungen bekommt, und welche wir schon geschickt haben.',
      'Wenn in der App etwas schiefgeht: die Fehlermeldung, die Seite, den Browser und deinen Account, damit wir den Fehler finden.',
      'Deinen Geburtstag benutzen wir nur, um dein Alter zu prüfen. Wir speichern ihn nicht.',
      'Pflicht sind E-Mail, Name, Alter und die Fragen zu deinem Trainingsplan. Ohne sie gibt es keinen Account. Fotos, Clubs, Gewichte und Mitteilungen sind freiwillig.',
    ] },
    { titel: 'Coach und Gesundheit', text: [
      'Was du dem Coach schreibst, versteht er direkt auf deinem Handy. Schreibst du von Schmerzen oder einer Krankheit, bleibt das auf deinem Handy. Gespeichert wird nur der geänderte Plan, höchstens mit einem Namen wie „Schonplan“.',
      'Versteht der Coach einen Satz nicht, merken wir uns diesen Satz, damit er dazulernt. Ohne deinen Namen und nicht, wenn es nach Gesundheit klingt. Schreib ihm trotzdem keine Namen oder Adressen. Du kannst das unter Einstellungen, Datenschutz ausschalten.',
    ] },
    { titel: 'Wer was sieht', text: [
      'Leute aus deinen Clubs sehen deinen Namen, dein Bild, deinen Plan, deine Fotos, deine Joker, deine Stempel und deine Zusagen.',
      'Deine Gewichte, deine Wiederholungen und dein Ziel siehst in der App nur du.',
      'Der Admin sieht Namen, Pläne, Fotos, Clubs und Fehlermeldungen. So kann er helfen und Unpassendes löschen. Er betreut auch die Datenbank und kommt dort technisch an alle Daten heran, aber nie an dein Passwort.',
    ] },
    { titel: 'Welche Firmen uns helfen', text: [
      'Supabase speichert die Daten und Fotos und kümmert sich um die Anmeldung. Beides liegt in Irland.',
      'Vercel liefert die App aus. Dabei sieht Vercel deine IP-Adresse und deinen Browser, aber nicht deine Fotos oder deinen Plan.',
      'Google verschickt über Gmail die Mail mit deinem Code. Wenn du dich mit Google anmeldest, erfährt Google auch das.',
      'Apple, Google, Microsoft oder Mozilla bringen Mitteilungen auf dein Gerät, je nachdem, was du benutzt. Den Inhalt können sie nicht lesen.',
      'Diese Firmen können Daten auch außerhalb der EU verarbeiten, vor allem in den USA. Dafür gelten der Datenschutzrahmen zwischen der EU und den USA oder Standardverträge der EU.',
    ] },
    { titel: 'Warum wir das dürfen', text: [
      'Account, Profil, Plan, Fotos und Clubs brauchen wir, damit Proof überhaupt funktioniert (Art. 6 Abs. 1 Buchstabe b DSGVO).',
      'Mitteilungen und die Kamera gibt es nur, wenn du sie erlaubst (Buchstabe a). Du kannst beides jederzeit in den Einstellungen deines Handys wieder ausschalten.',
      'Fehlermeldungen, der Schutz vor Missbrauch und die Sätze für den Coach helfen uns, die App sicher und besser zu machen (Buchstabe f). Dem kannst du widersprechen.',
      'Proof ist ab 13. Bist du unter 16, müssen deine Eltern einverstanden sein. Sie können uns jederzeit schreiben.',
    ] },
    { titel: 'Wie lange wir es behalten', text: [
      'Dein Account und alles darin bleibt, bis du ihn löschst. Dann verschwinden sofort deine Fotos, dein Plan, deine Gewichte, deine Fehlermeldungen und die Termine, die du angelegt hast. Sind noch andere in deinem Club, bleibt er für sie bestehen. Fotos, die ihre Handys schon geladen hatten, werden dort nicht mehr angezeigt.',
      'Sätze für den Coach und Fehlermeldungen löschen wir nach 90 Tagen, die Liste der verschickten Mitteilungen nach 60 Tagen.',
      'Machst du die Anmeldung nicht fertig, löschen wir sie nach 7 Tagen.',
      'Supabase, Vercel und Google führen eigene technische Protokolle, zum Beispiel mit IP-Adressen. Wie lange sie die behalten, legen sie selbst fest.',
    ] },
    { titel: 'Auf deinem Handy', text: [
      'Damit die App auch ohne Netz startet, liegen deine Anmeldung, dein Plan, deine Einstellungen und die Fotos, die du zuletzt gesehen hast, auf deinem Handy. Cookies für Werbung gibt es nicht.',
      'Beim Abmelden räumen wir deine Daten vom Handy. Liegen bleibt nur, was noch nicht hochgeladen ist, damit kein Training verloren geht. Löschst du deinen Account, verschwindet auch das.',
    ] },
    { titel: 'Deine Rechte', text: [
      'Du darfst wissen, was wir über dich gespeichert haben, und eine Kopie davon bekommen. Du darfst Falsches ändern und alles löschen lassen. Du darfst verlangen, dass wir deine Daten nur noch eingeschränkt benutzen, und der Benutzung widersprechen. Was du erlaubt hast, kannst du jederzeit zurücknehmen, das gilt dann ab diesem Moment.',
      'Schreib dafür einfach an app.proof.support@gmail.com. Wir antworten spätestens nach einem Monat.',
      'Du kannst dich auch bei einer Datenschutzbehörde beschweren, zum Beispiel bei der in deinem Bundesland.',
    ] },
    { titel: 'Wenn sich etwas ändert', text: [
      'Kommt etwas Neues dazu, ändern wir diesen Text und das Datum ganz oben.',
    ] },
  ],
}
