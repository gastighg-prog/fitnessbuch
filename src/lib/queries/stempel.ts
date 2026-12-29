import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'

export const STEMPEL = ['stark', 'respekt', 'maschine'] as const
export type StempelArt = (typeof STEMPEL)[number]
export interface Stempel { postId: string; userId: string; kind: StempelArt }

/** Alle Stempel, die ich sehen darf: auf eigenen Fotos und denen aus meinen Clubs. */
export function useStempel() {
  return useQuery({
    queryKey: ['stempel'],
    queryFn: async (): Promise<Stempel[]> => {
      // shortcut: nur die letzten 1000 Stempel, nach Fotos laden, wenn Clubs so viel stempeln
      const { data, error } = await supabase.from('stamps').select('post_id, user_id, kind').order('created_at', { ascending: false }).limit(1000)
      if (error) throw error
      return data.reverse().map((s) => ({ postId: s.post_id, userId: s.user_id, kind: s.kind as StempelArt }))
    },
  })
}

let kette: Promise<unknown> = Promise.resolve()

/** Stempel setzen, wechseln oder mit null wegnehmen. Wirkt sofort; der Server bekommt eins nach dem anderen, sonst gewinnt bei schnellem Tippen das Falsche. */
export function useStemple(uid: string) {
  const qc = useQueryClient()
  return async (postId: string, kind: StempelArt | null): Promise<void> => {
    const alle = qc.getQueryData<Stempel[]>(['stempel']) ?? [], meiner = (s: Stempel) => s.postId === postId && s.userId === uid
    const da = alle.some(meiner)
    qc.setQueryData<Stempel[]>(['stempel'], [...alle.filter((s) => !meiner(s)), ...(kind ? [{ postId, userId: uid, kind }] : [])])
    const lauf = kette.then(async () => {
      const t = supabase.from('stamps')
      return !kind ? await t.delete().match({ post_id: postId, user_id: uid })
        : da ? await t.update({ kind }).match({ post_id: postId, user_id: uid })
          : await t.insert({ post_id: postId, user_id: uid, kind })
    })
    kette = lauf.catch(() => {})
    const { error } = await lauf
    if (error) { await qc.invalidateQueries({ queryKey: ['stempel'] }); throw error }
    if (kind && !da) void supabase.functions.invoke('mitteilungen', { body: { art: 'stempel', postId } }).catch(() => {})
  }
}
