// Prüft die Edge Functions gegen das lokale Supabase: node scripts/check-functions.mjs
import { createClient } from '@supabase/supabase-js'
const URL = 'http://127.0.0.1:54321'
const SERVICE = process.env.SERVICE_ROLE_KEY
const ANON = process.env.ANON_KEY
const admin = createClient(URL, SERVICE, { auth: { persistSession: false } })

async function user(email) {
  const { data } = await admin.auth.admin.createUser({ email, password: 'pw-123456', email_confirm: true })
  const c = createClient(URL, ANON, { auth: { persistSession: false } })
  await c.auth.signInWithPassword({ email, password: 'pw-123456' })
  await c.from('profiles').update({ display_name: email.split('@')[0] }).eq('id', data.user.id)
  return { id: data.user.id, c }
}
const stamp = Date.now()
const a = await user(`anna${stamp}@t.de`)
const b = await user(`ben${stamp}@t.de`)
const { data: gid } = await a.c.rpc('create_group', { name: 'Test' })
await a.c.from('group_invites').insert({ token: 't' + stamp, group_id: gid, created_by: a.id, expires_at: new Date(Date.now() + 864e5).toISOString() })
await b.c.rpc('join_group', { token: 't' + stamp })
const wd = ((new Date().getDay() + 6) % 7) + 1
await b.c.from('plan_sessions').insert({ user_id: b.id, weekday: wd, sport: 'laufen', name: 'Lauf', valid_from: '2026-01-01' })
await b.c.from('push_subscriptions').insert({ user_id: b.id, endpoint: 'https://example.invalid/push/' + stamp, p256dh: 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', auth: 'tBHItJI5svbpez7KI4CCXg' })

const call = (c, fn, body) => c.functions.invoke(fn, { body }).then((r) => r.error?.context?.status ?? 200)
console.log('nudge 1 ->', await call(a.c, 'mitteilungen', { art: 'anstupsen', toUserId: b.id }))
console.log('nudge 2 ->', await call(a.c, 'mitteilungen', { art: 'anstupsen', toUserId: b.id }))
console.log('nudge self ->', await call(a.c, 'mitteilungen', { art: 'anstupsen', toUserId: a.id }))
const { data: post } = await a.c.from('posts').insert({ id: crypto.randomUUID(), client_id: crypto.randomUUID(), user_id: a.id, taken_on: new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date()), back_path: 'x' }).select().single()
console.log('notify own ->', await call(a.c, 'mitteilungen', { art: 'foto', postId: post.id }))
console.log('passwort-link ohne Admin (403) ->', await call(a.c, 'passwort-link', { userId: b.id }))
console.log('notify foreign ->', await call(b.c, 'mitteilungen', { art: 'foto', postId: post.id }))
