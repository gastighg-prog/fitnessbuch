import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { supabase } from '../supabase'
import { toPlanSession } from './mappers'
import { diffPlan, type SessionDraft, type TemplateSession } from '../../../shared/domain/plan.ts'
import type { LocalDate, PlanSession } from '../../../shared/domain/types.ts'

/** Alle Versionen der Pläne dieser Personen (für Status vergangener Wochen). */
export function usePlansOf(userIds: string[]) {
  return useQuery({
    enabled: userIds.length > 0,
    queryKey: ['plans', [...userIds].sort()],
    queryFn: async (): Promise<PlanSession[]> => {
      const { data, error } = await supabase.from('plan_sessions').select('*').in('user_id', userIds)
      if (error) throw error
      return data.map(toPlanSession)
    },
  })
}

export function currentSessions(all: PlanSession[], userId: string, today: LocalDate): PlanSession[] {
  return all
    .filter((s) => s.userId === userId && s.validFrom <= today && (s.validTo === null || s.validTo >= today))
    .sort((a, b) => a.weekday - b.weekday)
}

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

export function useSavePlan(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ current, next, today }: { current: PlanSession[]; next: SessionDraft[]; today: LocalDate }) => {
      const { close, insert } = diffPlan(current, next, today)
      for (const c of close) {
        const { error } = await supabase.from('plan_sessions').update({ valid_to: c.validTo }).eq('id', c.id)
        if (error) throw error
      }
      if (insert.length) {
        const { error } = await supabase.from('plan_sessions').insert(
          insert.map((i) => ({
            user_id: userId, weekday: i.weekday, sport: i.sport, name: i.name,
            partner_ids: i.partnerIds, valid_from: i.validFrom,
          })),
        )
        if (error) throw error
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['plans'] }),
  })
}
