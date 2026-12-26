import type { QueryClient } from '@tanstack/react-query'
import { canUseJoker, jokerDateAllowed } from '../../../shared/domain/joker.ts'
import type { Tag } from '../../../shared/domain/tage.ts'
import type { Joker, LocalDate, Post } from '../../../shared/domain/types.ts'
import { toast } from '../../ui/toast'
import type { Meine } from '../meine'
import { supabase } from '../supabase'
import { de } from '../../i18n/de'

/** Joker setzen und zurücknehmen, sofort sichtbar. Grund bleibt immer "pause": warum jemand aussetzt, geht den Club nichts an. */
export function jokerHandlung(qc: QueryClient, m: Meine, limit: number) {
  const aktuell = () => qc.getQueryCache().findAll({ queryKey: ['activity', [m.uid]] })
  const male = (fn: (j: Joker[]) => Joker[]) => aktuell().forEach((q) => qc.setQueryData<{ posts: Post[]; jokers: Joker[] }>(q.queryKey, (alt) => alt && { ...alt, jokers: fn(alt.jokers) }))
  const fertig = (error: { message: string } | null) => {
    void qc.invalidateQueries({ queryKey: ['activity'] })
    if (error) toast(/Limit/.test(error.message) ? de.joker.limitReached : de.common.error)
    return !error
  }
  return {
    frei: (date: LocalDate) => jokerDateAllowed(date, m.heute) && canUseJoker(m.jokers, date, limit),
    async setze(tag: Tag): Promise<boolean> {
      if (!tag.slot) return false
      const zeile = { plan_session_id: tag.slot.session.id, for_date: tag.date, reason: 'pause' as const }
      male((j) => [...j, { id: 'neu', userId: m.uid, planSessionId: zeile.plan_session_id, forDate: tag.date, reason: 'pause' }])
      const { error } = await supabase.from('jokers').insert({ user_id: m.uid, ...zeile })
      return fertig(error)
    },
    async nimmWeg(tag: Tag): Promise<boolean> {
      male((j) => j.filter((x) => x.forDate !== tag.date))
      const { error } = await supabase.from('jokers').delete().match({ user_id: m.uid, for_date: tag.date })
      return fertig(error)
    },
  }
}
