import { useQuery } from '@tanstack/react-query'
import { supabase } from '../supabase'
import { alle } from './alle'
import { toPlanSession } from './mappers'
import type { PlanSession, Sport, Weekday } from '../../../shared/domain/types.ts'

export async function ladePlaene(userIds: string[]): Promise<PlanSession[]> {
  return (await alle((a, z) => supabase.from('plan_sessions').select('*').in('user_id', userIds).order('id').range(a, z))).map(toPlanSession)
}

/** Alle Versionen der Pläne dieser Personen (für Status vergangener Wochen). */
export function usePlansOf(userIds: string[]) {
  return useQuery({ enabled: userIds.length > 0, queryKey: ['plans', [...userIds].sort()], queryFn: () => ladePlaene(userIds) })
}

export interface TemplateSession { weekday: Weekday; sport: Sport; name: string }

export function useTemplates() {
  return useQuery({
    queryKey: ['templates'],
    queryFn: async () => {
      const { data, error } = await supabase.from('plan_templates').select('*').order('name')
      if (error) throw error
      return data.map((t) => ({ id: t.id, name: t.name, sessions: t.sessions as unknown as TemplateSession[] }))
    },
  })
}
