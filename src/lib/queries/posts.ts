import { useQuery } from '@tanstack/react-query'
import { supabase } from '../supabase'
import { resizeJpeg } from '../image'
import { alle } from './alle'
import { toJoker, toPost } from './mappers'
import { PermanentError, type PendingPost, type SendResult } from '../outbox'
import type { Joker, LocalDate, Post } from '../../../shared/domain/types.ts'

export async function sendPost(p: PendingPost): Promise<SendResult> {
  const base = `${p.userId}/${p.clientId}`
  const backPath = `${base}/back.jpg`
  const frontPath = p.front ? `${base}/front.jpg` : null
  const up1 = await supabase.storage.from('photos').upload(backPath, p.back, { contentType: 'image/jpeg', upsert: true })
  if (up1.error) throw up1.error
  if (p.front && frontPath) {
    const up2 = await supabase.storage.from('photos').upload(frontPath, p.front, { contentType: 'image/jpeg', upsert: true })
    if (up2.error) throw up2.error
  }
  // kleine Fassung für alle Listen; lässt sie sich nicht rechnen, tut es das große Bild auch
  const klein = await resizeJpeg(p.back, 720, 0.72).catch(() => p.back)
  const up3 = await supabase.storage.from('photos').upload(`${base}/klein.jpg`, klein, { contentType: 'image/jpeg', upsert: true })
  if (up3.error) throw up3.error
  const { error } = await supabase.from('posts').insert({
    id: p.clientId, client_id: p.clientId, user_id: p.userId, taken_on: p.takenOn,
    plan_session_id: p.planSessionId, for_date: p.forDate, back_path: backPath, front_path: frontPath, caption: p.caption,
  })
  if (error) {
    const code = (error as { code?: string }).code ?? ''
    if (code === '23505') return 'duplicate'
    // Regel- oder Rechteverstoß: Wiederholen hilft nicht
    if (code === 'P0001' || code === '42501' || code.startsWith('23')) throw new PermanentError(error.message)
    throw error
  }
  // Mitteilung an die Gruppe; ein Fehler hier darf den Post nicht aufhalten
  await supabase.functions.invoke('mitteilungen', { body: { art: 'foto', postId: p.clientId } }).catch(() => {})
  return 'ok'
}

/** Posts und Joker dieser Personen, deren Datum im Bereich liegt (für Wochenstatus und Buch). */
export function useActivity(userIds: string[], from: LocalDate, to: LocalDate) {
  return useQuery({
    enabled: userIds.length > 0,
    queryKey: ['activity', [...userIds].sort(), from, to],
    queryFn: async (): Promise<{ posts: Post[]; jokers: Joker[] }> => {
      const [posts, jokers] = await Promise.all([
        alle((a, z) => supabase.from('posts').select('*').in('user_id', userIds)
          .or(`and(taken_on.gte.${from},taken_on.lte.${to}),and(for_date.gte.${from},for_date.lte.${to})`)
          .order('created_at').order('id').range(a, z)),
        alle((a, z) => supabase.from('jokers').select('*').in('user_id', userIds).gte('for_date', from).lte('for_date', to).order('id').range(a, z)),
      ])
      return { posts: posts.map(toPost), jokers: jokers.map(toJoker) }
    },
  })
}
