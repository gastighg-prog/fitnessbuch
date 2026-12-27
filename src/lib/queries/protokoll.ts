import { useQuery, type QueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import type { Json } from '../database.types'
import type { LocalDate } from '../../../shared/domain/types.ts'
import type { Satz } from '../../../shared/training/ablauf.ts'

export interface Protokoll { id: string; on_date: LocalDate; name: string; sets: Satz[]; kg: number; seconds: number }

/** Die letzten Trainings mit Gewichten, neueste zuerst; daraus kommt "Letztes Mal". */
export function useProtokolle(uid: string | undefined) {
  return useQuery({
    enabled: !!uid,
    queryKey: ['protokolle', uid],
    queryFn: async (): Promise<Protokoll[]> => {
      const { data, error } = await supabase.from('training_logs').select('id, on_date, name, sets, kg, seconds')
        .eq('user_id', uid!).order('on_date', { ascending: false }).order('created_at', { ascending: false }).limit(60)
      if (error) throw error
      return data.map((r) => ({ ...r, sets: r.sets as unknown as Satz[] }))
    },
  })
}

const KEY = 'proof.protokolle'
type Wartend = Protokoll & { user_id: string }
const wartend = (): Wartend[] => { try { return JSON.parse(localStorage.getItem(KEY) ?? '[]') as Wartend[] } catch { return [] } }

/** Account gelöscht: was noch auf dem Gerät wartet, geht mit. */
export const verwirfProtokolle = (uid: string) => localStorage.setItem(KEY, JSON.stringify(wartend().filter((x) => x.user_id !== uid)))

/** Erst aufs Gerät, dann zum Server: im Gym ohne Netz geht nichts verloren. */
export async function merkeProtokoll(qc: QueryClient, uid: string, p: Protokoll): Promise<void> {
  localStorage.setItem(KEY, JSON.stringify([...wartend(), { ...p, user_id: uid }]))
  qc.setQueryData<Protokoll[]>(['protokolle', uid], (alt) => [p, ...(alt ?? [])])
  await sendeProtokolle(uid)
}

export async function sendeProtokolle(uid: string | undefined): Promise<void> {
  for (const p of wartend()) {
    if (p.user_id !== uid) continue
    const { error } = await supabase.from('training_logs').insert({ ...p, sets: p.sets as unknown as NonNullable<Json> })
    // schon gespeichert oder vom Server abgelehnt: noch einmal senden hilft nicht
    if (error && !/^(23|22|42)/.test((error as { code?: string }).code ?? '')) return
    localStorage.setItem(KEY, JSON.stringify(wartend().filter((x) => x.id !== p.id)))
  }
}
