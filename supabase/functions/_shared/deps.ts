// Deno-Implementierung der Abhängigkeiten (Supabase Edge Runtime)
import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.50.0'
import webpush from 'npm:web-push@3.6.7'
import type { Deps, Schalter } from './logic.ts'
import { addDays } from '../../../shared/domain/week.ts'

const url = Deno.env.get('SUPABASE_URL')!
const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

export const admin: SupabaseClient = createClient(url, serviceKey, { auth: { persistSession: false } })

/** Geheimes des Servers. Die Tabelle ist für alle außer der Service-Rolle gesperrt. */
export async function geheim(key: string): Promise<string | null> {
  const { data, error } = await admin.from('server_secrets').select('value').eq('key', key).maybeSingle()
  if (error) throw error
  return data?.value ?? null
}

/**
 * Schlüsselpaar für Mitteilungen: beim ersten Mal erzeugt der Server es selbst, der private Teil verlässt ihn nie.
 * Der öffentliche Teil steht in app_settings, damit die App damit Mitteilungen einschalten kann.
 */
export async function richteMitteilungenEin(): Promise<void> {
  let paar = await geheim('vapid')
  if (!paar) {
    await admin.from('server_secrets').upsert({ key: 'vapid', value: JSON.stringify(webpush.generateVAPIDKeys()) }, { onConflict: 'key', ignoreDuplicates: true })
    paar = await geheim('vapid') // zwei gleichzeitig: es gilt, was zuerst da war
  }
  const { publicKey, privateKey } = JSON.parse(paar!) as { publicKey: string; privateKey: string }
  await admin.from('app_settings').upsert({ key: 'vapid_public_key', value: publicKey })
  webpush.setVapidDetails(Deno.env.get('VAPID_SUBJECT') ?? 'https://fitnesapp-ivory.vercel.app', publicKey, privateKey)
}
let bereit: Promise<void> | null = null
const eingerichtet = () => (bereit ??= richteMitteilungenEin().catch((e) => { bereit = null; throw e }))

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
      admin.from('posts').select('*').eq('user_id', userId).or(`and(taken_on.gte.${ws},taken_on.lte.${we}),and(for_date.gte.${ws},for_date.lte.${we})`),
      admin.from('jokers').select('*').eq('user_id', userId).gte('for_date', ws).lte('for_date', we),
    ])
    for (const r of [p, po, j]) if (r.error) throw r.error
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
  async stampOf(postId, userId) {
    const { data } = await admin.from('stamps').select('kind').eq('post_id', postId).eq('user_id', userId).maybeSingle()
    return data?.kind ?? null
  },
  async prefs(userId) {
    const { data } = await admin.from('training_prefs').select('data').eq('user_id', userId).maybeSingle()
    return (data?.data ?? {}) as Schalter
  },
  async subscribers() {
    const { data, error } = await admin.from('push_subscriptions').select('user_id')
    if (error) throw error
    return [...new Set((data ?? []).map((s) => s.user_id as string))]
  },
  async once(userId, key) {
    const { error } = await admin.from('push_sent').insert({ user_id: userId, key })
    if (error?.code === '23505') return false
    if (error) throw error
    return true
  },
  async sendPush(userId, title, body, kind, url = '/') {
    let q = admin.from('push_subscriptions').select('*').eq('user_id', userId)
    if (kind === 'post') q = q.eq('notify_posts', true)
    const { data } = await q
    if (!data?.length) return
    await eingerichtet()
    for (const s of data) {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify({ title, body, url, offen: kind === 'nudge' || kind === 'heute' }))
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode
        if (code === 404 || code === 410) await admin.from('push_subscriptions').delete().eq('id', s.id)
        else console.error('Mitteilung', code, (e as Error).message)
      }
    }
  },
}
