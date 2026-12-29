import type { Erklaerung } from './datenschutz'

/** Die Nutzungsregeln: was erlaubt ist, wem die Fotos gehören und wie man etwas meldet. In den anderen Sprachen steht `regeln` in en.ts, es.ts, fr.ts und pt.ts. */
export const regeln: Erklaerung = {
  titel: 'Nutzungsregeln',
  stand: 'Stand: 29. Dezember 2026',
  teile: [
    { titel: 'Kurz gesagt', text: [
      'Proof ist für dich und deine Freunde. Sei fair, lade nur hoch, was dir gehört, und hör beim Training auf deinen Körper.',
      'Mit deinem Account stimmst du diesen Regeln zu.',
    ] },
    { titel: 'Wer mitmachen kann', text: [
      'Proof ist ab 13. Bist du unter 16, müssen deine Eltern einverstanden sein.',
      'Dein Account ist nur für dich. Gib dein Passwort nicht weiter.',
    ] },
    { titel: 'Deine Fotos', text: [
      'Deine Fotos und Texte gehören dir. Du erlaubst uns nur, sie zu speichern und den Leuten aus deinen Clubs zu zeigen. Löschst du deinen Account, endet das.',
      'Lade nur Fotos hoch, die du selbst gemacht hast oder benutzen darfst. Sind andere Leute gut zu erkennen, frag sie vorher.',
    ] },
    { titel: 'Was nicht geht', text: [
      'Nacktheit, Gewalt, Hass, Mobbing, Werbung und alles, was verboten ist.',
      'In fremde Accounts gehen, die App angreifen oder absichtlich überlasten.',
    ] },
    { titel: 'Ein Foto melden', text: [
      'Ist auf Proof ein Foto, das dir gehört, auf dem du ohne dein Einverständnis zu sehen bist oder das gegen diese Regeln verstößt? Schreib an app.proof.support@gmail.com. Sag uns, wer es hochgeladen hat, an welchem Tag und warum es weg soll.',
      'Wir sehen es uns so schnell wie möglich an und löschen es, wenn es nicht hierher gehört. Meinst du, wir haben dein Foto zu Unrecht gelöscht, schreib uns auch.',
      'Wer sich immer wieder nicht an die Regeln hält, verliert seinen Account.',
    ] },
    { titel: 'Training und Gesundheit', text: [
      'Pläne und Tipps vom Coach sind Vorschläge und ersetzen keinen Arzt. Hör auf, wenn etwas weh tut, und frag bei Beschwerden oder Vorerkrankungen vorher einen Arzt.',
    ] },
    { titel: 'Die App', text: [
      'Proof ist ein privates Projekt, kostenlos und noch im Test. Die App kann ausfallen, sich ändern oder aufhören. Wir geben uns Mühe, können dir aber nicht versprechen, dass immer alles klappt.',
      'Name, Logo und Figur gehören zu Proof. Bitte benutz sie nicht für etwas anderes.',
      'Deine Rechte nach dem Gesetz gelten immer, egal was hier steht.',
    ] },
    { titel: 'Aufhören und Änderungen', text: [
      'Du kannst jederzeit gehen: Account, Einstellungen, Account löschen.',
      'Ändern wir diese Regeln, ändert sich auch das Datum ganz oben. Ist es etwas Wichtiges, sagen wir es dir in der App.',
    ] },
  ],
}
