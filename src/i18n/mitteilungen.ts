/** Texte, die auch der Server für Mitteilungen braucht; eigene Datei, damit er nicht alle Texte der App lädt. */
export const SPRACHEN = { de: 'Deutsch', en: 'English', es: 'Español', fr: 'Français', pt: 'Português' } as const
export type Sprache = keyof typeof SPRACHEN

export interface Meldungen {
  stempel: Record<'stark' | 'respekt' | 'maschine', (name: string) => string>
  verpasst: (n: number) => string
  serie: string
  /** Name des Coachs als Absender */
  coach: string
  wartet: (training: string) => string
  stupst: (name: string, training: string) => string
  trainiert: (name: string, training: string) => string
}

export const meldungen: Record<Sprache, Meldungen> = {
  de: {
    stempel: { stark: (n) => `${n} findet dein Foto stark.`, respekt: (n) => `${n} findet, dein Foto verdient Respekt.`, maschine: (n) => `${n} nennt dich eine Maschine.` },
    verpasst: (n) => `${n === 2 ? 'Zwei' : n} Trainings verpasst. Alles gut bei dir?`, serie: 'Heute musst du ran, sonst reißt deine Serie.', coach: 'Dein Coach',
    wartet: (t) => `${t} wartet heute auf dein Foto.`, stupst: (n, t) => `${n} stupst dich an: ${t} steht noch aus.`, trainiert: (n, t) => `${n} hat trainiert: ${t}`,
  },
  en: {
    stempel: { stark: (n) => `${n} thinks your photo is strong.`, respekt: (n) => `${n} says your photo deserves respect.`, maschine: (n) => `${n} calls you a machine.` },
    verpasst: (n) => `${n === 2 ? 'Two' : n} workouts missed. Are you OK?`, serie: 'Train today or your streak will break.', coach: 'Your coach',
    wartet: (t) => `${t} is waiting for your photo today.`, stupst: (n, t) => `${n} is nudging you: ${t} is still open.`, trainiert: (n, t) => `${n} worked out: ${t}`,
  },
  es: {
    stempel: { stark: (n) => `A ${n} le parece brutal tu foto.`, respekt: (n) => `${n} dice que tu foto merece respeto.`, maschine: (n) => `${n} dice que eres una máquina.` },
    verpasst: (n) => `Te has saltado ${n === 2 ? 'dos' : n} entrenamientos. ¿Todo bien?`, serie: 'Hoy te toca entrenar o se rompe tu racha.', coach: 'Tu coach',
    wartet: (t) => `${t}: hoy falta tu foto.`, stupst: (n, t) => `${n} te da un toque. Te falta: ${t}.`, trainiert: (n, t) => `${n} ha entrenado: ${t}`,
  },
  fr: {
    stempel: { stark: (n) => `${n} trouve ta photo énorme.`, respekt: (n) => `${n} dit que ta photo mérite le respect.`, maschine: (n) => `${n} dit que tu es une machine.` },
    verpasst: (n) => `${n === 2 ? 'Deux' : n} entraînements manqués. Tout va bien ?`, serie: 'Entraîne-toi aujourd’hui, sinon ta série s’arrête.', coach: 'Ton coach',
    wartet: (t) => `${t} : il manque ta photo aujourd’hui.`, stupst: (n, t) => `${n} te relance. Il te reste : ${t}.`, trainiert: (n, t) => `${n} a fait son entraînement : ${t}`,
  },
  pt: {
    stempel: { stark: (n) => `${n} acha a tua foto brutal.`, respekt: (n) => `${n} diz que a tua foto merece respeito.`, maschine: (n) => `${n} diz que és uma máquina.` },
    verpasst: (n) => `Falhaste ${n === 2 ? 'dois' : n} treinos. Está tudo bem?`, serie: 'Hoje tens de treinar, senão a tua série acaba.', coach: 'O teu coach',
    wartet: (t) => `${t}: hoje falta a tua foto.`, stupst: (n, t) => `${n} está a chamar-te. Falta-te: ${t}.`, trainiert: (n, t) => `${n} treinou: ${t}`,
  },
}
