// Deno-Implementierung der Abhängigkeiten (Supabase Edge Runtime)
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.50.0'
import webpush from 'npm:web-push@3.6.7'
import type { Deps } from './logic.ts'
import { addDays } from '../../../shared/domain/week.ts'

const url = Deno.env.get('SUPABASE_URL')!
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

webpush.setVapidDetails(
  Deno.env.get('VAPID_SUBJECT') ?? 'mailto:admin@example.com',
  Deno.env.get('VAPID_PUBLIC_KEY')!,
  Deno.env.get('VAPID_PRIVATE_KEY')!,
)

export const admin: SupabaseClient = createClient(url, serviceKey, { auth: { persistSession: false } })

export async function callerId(req: Request): Promise<string | null> {
  const token = req.headers.get('Authorization')?.replace('Bearer ', '')
  if (!token) return null
  const { data } = await admin.auth.getUser(token)
  return data.user?.id ?? null
}

export const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

export const deps: Deps = {
  async sharesGroup(a, b) {
    const { data } = await admin.rpc('shares_group', { a, b })
    return data === true
  },
  async displayName(id) {
    const { data } = await admin.from('profiles').select('display_name').eq('id', id).single()
    return data?.display_name ?? 'Jemand'
  },
  async weekActivity(userId, ws) {
    const we = addDays(ws, 6)
    const [p, po, j] = await Promise.all([
      admin.from('plan_sessions').select('*').eq('user_id', userId),
      admin.from('posts').select('*').eq('user_id', userId).gte('for_date', ws).lte('for_date', we),
      admin.from('jokers').select('*').eq('user_id', userId).gte('for_date', ws).lte('for_date', we),
    ])
    return {
      plans: (p.data ?? []).map((r) => ({ id: r.id, userId: r.user_id, weekday: r.weekday, sport: r.sport, name: r.name, partnerIds: r.partner_ids, validFrom: r.valid_from, validTo: r.valid_to })),
      posts: (po.data ?? []).map((r) => ({ id: r.id, userId: r.user_id, takenOn: r.taken_on, planSessionId: r.plan_session_id, forDate: r.for_date, createdAt: r.created_at })),
      jokers: (j.data ?? []).map((r) => ({ id: r.id, userId: r.user_id, planSessionId: r.plan_session_id, forDate: r.for_date, reason: r.reason })),
    }
  },
  async insertNudge(from, to, on) {
    const { error } = await admin.from('nudges').insert({ from_id: from, to_id: to, on_date: on })
    if (error?.code === '23505') return false
    if (error) throw error
    return true
  },
  async groupMates(userId) {
    const { data: mine } = await admin.from('group_members').select('group_id').eq('user_id', userId)
    const ids = (mine ?? []).map((m) => m.group_id)
    if (ids.length === 0) return []
    const { data } = await admin.from('group_members').select('user_id').in('group_id', ids)
    return [...new Set((data ?? []).map((m) => m.user_id as string))]
  },
  async getPost(id) {
    const { data: r } = await admin.from('posts').select('*').eq('id', id).maybeSingle()
    return r ? { id: r.id, userId: r.user_id, takenOn: r.taken_on, planSessionId: r.plan_session_id, forDate: r.for_date, createdAt: r.created_at } : null
  },
  async planName(id) {
    if (!id) return 'Extra-Training'
    const { data } = await admin.from('plan_sessions').select('name').eq('id', id).maybeSingle()
    return data?.name ?? 'Training'
  },
  async sendPush(userId, title, body, kind) {
    let q = admin.from('push_subscriptions').select('*').eq('user_id', userId)
    if (kind === 'post') q = q.eq('notify_posts', true)
    const { data } = await q
    for (const s of data ?? []) {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify({ title, body, url: '/' }),
        )
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await admin.from('push_subscriptions').delete().eq('id', s.id)
      }
    }
  },
}
