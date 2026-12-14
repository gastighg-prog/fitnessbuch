import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toJoker } from './mappers'
import { monthRange } from '../../../shared/domain/week.ts'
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
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['activity'] }), qc.invalidateQueries({ queryKey: ['monthJokers'] })]),
  })
}

/** Eigene Joker im Monat von `day` (für das Limit; unabhängig vom geladenen Wochenbereich). */
export function useMonthJokers(userId: string, day: LocalDate) {
  const [from, to] = monthRange(day)
  return useQuery({
    queryKey: ['monthJokers', userId, from],
    queryFn: async (): Promise<Joker[]> => {
      const { data, error } = await supabase.from('jokers').select('*').eq('user_id', userId).gte('for_date', from).lte('for_date', to)
      if (error) throw error
      return data.map(toJoker)
    },
  })
}
