/** Texte, die auch der Server für Mitteilungen braucht; eigene Datei, damit er nicht alle Texte der App lädt. */
export const stempelSatz = {
  stark: (n: string) => `${n} findet dein Foto stark.`, respekt: (n: string) => `${n} findet, dein Foto verdient Respekt.`, maschine: (n: string) => `${n} nennt dich eine Maschine.`,
}
export const coachVerpasst = (n: number) => `${n === 2 ? 'Zwei' : n} Trainings verpasst. Alles gut bei dir?`
export const coachSerie = 'Heute musst du ran, sonst reißt deine Serie.'
export const wartetHeute = (training: string) => `${training} wartet heute auf dein Foto.`
