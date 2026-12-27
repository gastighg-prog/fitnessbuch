import { useQuery, type QueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import type { Json } from '../database.types'
import type { PlanWunsch } from '../../../shared/training/typen.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import type { Sprache } from '../../i18n/mitteilungen'

/** Was die Person beim Einrichten gewählt hat und ihre Schalter. Sieht nur sie selbst. */
export interface Vorlieben extends PlanWunsch {
  stufe: NonNullable<PlanWunsch['stufe']>
  /** eigene Sportarten in der Auswahl */
  sport: string[]
  /** vorübergehender Plan; der Grund (Krankheit, Verletzung) wird nie gespeichert */
  sonder: { name: string; bis: LocalDate; offen?: boolean } | null
  coachApp: boolean
  coachPush: boolean
  erinnern: boolean
  stempel: boolean
  /** Etappe des Event-Plans, für die der jetzige Plan gemacht ist */
  etappe?: number
  /** Sätze, die der Coach nicht versteht, ohne Namen merken */
  lernen: boolean
  /** Sprache für Mitteilungen; fehlt sie, ist es Deutsch */
  sprache?: Sprache
}

export const STANDARD_VORLIEBEN: Vorlieben = {
  mode: 'beides', fav: [], extra: [], days: [0, 2, 4], min: 45, stufe: 'etwas', sport: [], sonder: null,
  coachApp: true, coachPush: true, erinnern: true, stempel: true, lernen: true,
}

const schluessel = (uid: string | undefined) => ['vorlieben', uid]

/** null = noch nie eingerichtet */
export function useVorlieben(uid: string | undefined) {
  return useQuery({
    enabled: !!uid,
    queryKey: schluessel(uid),
    queryFn: async (): Promise<Vorlieben | null> => {
      const { data, error } = await supabase.from('training_prefs').select('data').eq('user_id', uid!).maybeSingle()
      if (error) throw error
      return data && { ...STANDARD_VORLIEBEN, ...(data.data as Partial<Vorlieben>) }
    },
  })
}

let kette: Promise<unknown> = Promise.resolve()

/** Ändert einzelne Vorlieben; der Rest bleibt. Wirkt sofort, bei einem Fehler wird zurückgestellt. */
export function speichereVorlieben(qc: QueryClient, uid: string, teil: Partial<Vorlieben>): Promise<void> {
  const vorher = qc.getQueryData<Vorlieben | null>(schluessel(uid)) ?? null
  const neu = { ...STANDARD_VORLIEBEN, ...vorher, ...teil }
  qc.setQueryData(schluessel(uid), neu)
  const lauf = kette.then(async () => {
    const { error } = await supabase.from('training_prefs').upsert({ user_id: uid, data: neu as unknown as NonNullable<Json>, updated_at: new Date().toISOString() })
    if (error) { await qc.invalidateQueries({ queryKey: schluessel(uid) }); throw error }
  })
  kette = lauf.catch(() => {})
  return lauf
}
