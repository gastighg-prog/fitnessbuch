import { useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import type { Joker, LocalDate } from '../../../shared/domain/types.ts'

export function useSetJoker(userId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (j: { planSessionId: string; forDate: LocalDate; reason: Joker['reason'] }) => {
      const { error } = await supabase.from('jokers').insert({
        user_id: userId, plan_session_id: j.planSessionId, for_date: j.forDate, reason: j.reason,
      })
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['activity'] }),
  })
}
