// Kleines Supabase im Arbeitsspeicher für die Browser-Tests: Anmeldung, Tabellen, Fotos, die eigenen Funktionen.
// Kein Ersatz für supabase/tests: die Zugriffsregeln sind hier nur so weit nachgebaut, dass Freunde einander sehen.
import { createServer } from 'node:http'
import { randomUUID as id } from 'node:crypto'

const PORT = Number(process.env.FAKE_PORT ?? 54399)
const heute = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' }).format(new Date())
const PK = { training_prefs: ['user_id'], app_settings: ['key'], push_subscriptions: ['endpoint'], event_rsvps: ['event_id', 'user_id'], stamps: ['post_id', 'user_id'], group_members: ['group_id', 'user_id'] }
const STANDARD = {
  plan_sessions: () => ({ id: id(), partner_ids: [], valid_to: null, details: {} }), posts: () => ({ created_at: new Date().toISOString(), caption: null, front_path: null }), jokers: () => ({ id: id() }),
  groups: () => ({ id: id(), crest_color: 'kupfer', crest_icon: 'blitz', created_at: new Date().toISOString() }), group_events: () => ({ id: id(), created_at: new Date().toISOString() }), stamps: () => ({ created_at: new Date().toISOString() }),
  push_subscriptions: () => ({ id: id(), notify_posts: true }), coach_sentences: () => ({ id: Date.now(), on_date: heute() }), training_logs: () => ({ created_at: new Date().toISOString() }), error_log: () => ({ id: Date.now(), created_at: new Date().toISOString() }),
}
let db, dateien, konten, aufrufe, mailcode
const leeren = () => {
  db = Object.fromEntries(['profiles', 'groups', 'group_members', 'group_invites', 'group_events', 'event_rsvps', 'plan_sessions', 'plan_templates', 'posts', 'jokers', 'stamps', 'training_prefs', 'training_logs', 'coach_sentences', 'push_subscriptions', 'error_log', 'app_settings'].map((t) => [t, []]))
  db.app_settings.push({ key: 'dual_photo_default', value: true }, { key: 'joker_limit_per_month', value: 2 })
  dateien = new Map(); konten = new Map(); aufrufe = []; mailcode = false
}
leeren()

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const nutzer = (k) => ({ id: k.id, aud: 'authenticated', role: 'authenticated', email: k.email, app_metadata: {}, user_metadata: k.meta ?? {}, created_at: k.seit })
function sitzung(k) {
  const exp = Math.floor(Date.now() / 1000) + 36000
  return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: k.id, exp, role: 'authenticated' })}.x`, token_type: 'bearer', expires_in: 36000, expires_at: exp, refresh_token: `r-${k.id}`, user: nutzer(k) }
}
const werIst = (req) => { try { return JSON.parse(Buffer.from(req.headers.authorization.split('.')[1], 'base64url')).sub ?? null } catch { return null } }
const clubsVon = (u) => db.group_members.filter((m) => m.user_id === u).map((m) => m.group_id)
const freund = (u, v) => u === v || db.group_members.some((m) => m.user_id === v && clubsVon(u).includes(m.group_id))
const SICHT = {
  profiles: (u, r) => freund(u, r.id), groups: (u, r) => clubsVon(u).includes(r.id), group_members: (u, r) => clubsVon(u).includes(r.group_id), group_events: (u, r) => clubsVon(u).includes(r.group_id),
  plan_sessions: (u, r) => freund(u, r.user_id), posts: (u, r) => freund(u, r.user_id), jokers: (u, r) => freund(u, r.user_id), training_prefs: (u, r) => r.user_id === u, training_logs: (u, r) => r.user_id === u, push_subscriptions: (u, r) => r.user_id === u,
}

const wert = (v) => (v === 'null' ? null : v === 'true' ? true : v === 'false' ? false : v)
function bedingung(spalte, ausdruck) {
  const [op, ...rest] = ausdruck.split('.'), w = rest.join('.')
  const vgl = (f) => (r) => r[spalte] != null && f(String(r[spalte]), w)
  if (op === 'eq') return (r) => String(r[spalte]) === String(wert(w))
  if (op === 'is') return (r) => r[spalte] === wert(w)
  if (op === 'gte') return vgl((a, b) => (isNaN(+a) ? a >= b : +a >= +b))
  if (op === 'lte') return vgl((a, b) => a <= b)
  if (op === 'in') { const l = w.slice(1, -1).split(',').map((x) => x.replace(/^"|"$/g, '')); return (r) => l.includes(String(r[spalte])) }
  throw new Error('Filter fehlt im Nachbau: ' + ausdruck)
}
// or=(and(a.gte.x,a.lte.y),and(...))
const oder = (s) => { const teile = [...s.matchAll(/and\(([^)]*)\)/g)].map((m) => m[1].split(',').map((x) => { const [c, ...r] = x.split('.'); return bedingung(c, r.join('.')) })); return (r) => teile.some((t) => t.every((f) => f(r))) }
const mitAnhang = (t, r) => ({
  ...r, ...(t === 'group_members' || t === 'posts' ? { profiles: db.profiles.find((p) => p.id === r.user_id) ?? null } : {}),
  ...(t === 'group_events' ? { event_rsvps: db.event_rsvps.filter((x) => x.event_id === r.id) } : {}), ...(t === 'groups' ? { group_members: db.group_members.filter((m) => m.group_id === r.id).map((m) => mitAnhang('group_members', m)) } : {}),
})
function wahl(t, u, q) {
  const f = [...q].flatMap(([k, v]) => (['select', 'order', 'limit', 'offset', 'on_conflict', 'columns'].includes(k) ? [] : [k === 'or' ? oder(v) : bedingung(k, v)]))
  return db[t].filter((r) => (SICHT[t]?.(u, r) ?? true) && f.every((x) => x(r)))
}

const FUNKTIONEN = {
  create_group(u, { name }) { const g = { ...STANDARD.groups(), name, created_by: u }; db.groups.push(g); db.group_members.push({ group_id: g.id, user_id: u, joined_on: heute() }); return g.id },
  join_group(u, { token }) {
    const e = db.group_invites.find((x) => x.token === token)
    if (!e) throw { status: 400, code: 'P0001', message: 'Einladung ungültig oder abgelaufen' }
    if (!clubsVon(u).includes(e.group_id)) db.group_members.push({ group_id: e.group_id, user_id: u, joined_on: heute() })
    return e.group_id
  },
  change_plan(u, { close_ids, close_on, remove_ids, new_rows }) {
    const fest = (s) => db.posts.some((p) => p.plan_session_id === s.id) || db.jokers.some((j) => j.plan_session_id === s.id), gestern = (d) => { const x = new Date(`${d}T00:00:00Z`); x.setUTCDate(x.getUTCDate() - 1); return x.toISOString().slice(0, 10) }
    db.plan_sessions = db.plan_sessions.filter((s) => s.user_id !== u || !remove_ids.includes(s.id) || fest(s))
    for (const s of db.plan_sessions) if (s.user_id === u) { if (remove_ids.includes(s.id)) s.valid_to = gestern(s.valid_from); else if (close_ids.includes(s.id)) s.valid_to = close_on < gestern(s.valid_from) ? gestern(s.valid_from) : close_on }
    db.plan_sessions.push(...new_rows.map((r) => ({ ...STANDARD.plan_sessions(), ...r, user_id: u })))
    return null
  },
  delete_account(u) { for (const t of Object.keys(db)) db[t] = db[t].filter((r) => r.user_id !== u && r.id !== u); for (const [m, k] of konten) if (k.id === u) konten.delete(m); return null },
}

function tabelle(req, t, u, q, body) {
  const einzeln = (req.headers.accept ?? '').includes('vnd.pgrst.object'), zurueck = (req.headers.prefer ?? '').includes('return=representation')
  if (!db[t]) throw { status: 404, code: '42P01', message: `Tabelle ${t} fehlt im Nachbau` }
  if (req.method === 'GET') {
    let l = wahl(t, u, q).map((r) => mitAnhang(t, r))
    for (const o of (q.get('order') ?? '').split(',').filter(Boolean).reverse()) { const [c, r] = o.split('.'); l = l.sort((a, b) => (a[c] < b[c] ? -1 : a[c] > b[c] ? 1 : 0) * (r === 'desc' ? -1 : 1)) }
    // wie der echte Server: nie mehr als 1000 Zeilen auf einmal
    l = l.slice(+(q.get('offset') ?? 0)).slice(0, Math.min(1000, +(q.get('limit') ?? 1000)))
    if (einzeln && l.length !== 1) throw { status: 406, code: 'PGRST116', message: 'nicht genau eine Zeile', details: `The result contains ${l.length} rows` }
    return einzeln ? l[0] : l
  }
  if (req.method === 'POST') {
    const neu = [body].flat(), pk = (q.get('on_conflict') ?? '').split(',').filter(Boolean), schl = pk.length ? pk : PK[t] ?? ['id'], prefer = req.headers.prefer ?? ''
    for (const r of neu) {
      const da = db[t].find((x) => schl.every((k) => r[k] !== undefined && x[k] === r[k]))
      if (da && prefer.includes('merge')) Object.assign(da, r)
      else if (da && prefer.includes('ignore')) continue
      else if (da) throw { status: 409, code: '23505', message: 'doppelt' }
      else {
        if (t === 'jokers' && db.jokers.filter((j) => j.user_id === u && j.for_date.slice(0, 7) === r.for_date.slice(0, 7)).length >= db.app_settings.find((s) => s.key === 'joker_limit_per_month').value) throw { status: 400, code: 'P0001', message: 'Joker-Limit erreicht' }
        db[t].push({ ...STANDARD[t]?.(), ...(['posts', 'jokers', 'stamps', 'training_prefs', 'training_logs'].includes(t) ? { user_id: u } : {}), ...r })
      }
    }
    return zurueck ? (einzeln ? db[t].at(-1) : db[t].slice(-neu.length)) : undefined
  }
  const l = wahl(t, u, q)
  if (req.method === 'PATCH') { l.forEach((r) => Object.assign(r, body)); return zurueck ? l : undefined }
  if (req.method === 'DELETE') { db[t] = db[t].filter((r) => !l.includes(r)); return zurueck ? l : undefined }
}

const KOPF = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*', 'access-control-expose-headers': '*' }
createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`), pfad = url.pathname, q = url.searchParams
  const antwort = (status, x, typ = 'application/json') => { res.writeHead(status, { ...KOPF, 'content-type': typ }); res.end(x === undefined ? '' : typ === 'application/json' ? JSON.stringify(x) : x) }
  if (req.method === 'OPTIONS') return antwort(200, undefined)
  const stuecke = []
  for await (const s of req) stuecke.push(s)
  const roh = Buffer.concat(stuecke), json = () => (roh.length ? JSON.parse(roh.toString()) : {}), u = werIst(req)
  try {
    // für die Tests: Stand setzen und ansehen
    if (pfad === '/_test/leeren') { leeren(); return antwort(200, {}) }
    if (pfad === '/_test/db') { if (req.method === 'POST') for (const [t, l] of Object.entries(json())) db[t].push(...l); return antwort(200, db) }
    if (pfad === '/_test/konto') { const k = json(), n = { seit: new Date().toISOString(), ...k, id: k.id ?? id() }; konten.set(k.email, n); db.profiles.push({ id: n.id, display_name: k.name ?? null, avatar_path: null, is_admin: !!k.admin }); return antwort(200, sitzung(n)) }
    if (pfad === '/_test/datei') { dateien.set(q.get('pfad'), roh); return antwort(200, {}) }
    if (pfad === '/_test/aufrufe') return antwort(200, aufrufe)
    if (pfad === '/_test/mailcode') { mailcode = json().an; return antwort(200, {}) }

    if (pfad === '/auth/v1/signup') {
      const { email, password } = json()
      const da = konten.get(email)
      // wie Supabase mit „Confirm email“: bekannte Adressen verrät nur die leere Liste, unbestätigte behalten ihr erstes Passwort
      if (da && mailcode) return antwort(200, { ...nutzer(da), identities: da.code ? [{}] : [] })
      if (da) return antwort(422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' })
      const k = { id: id(), email, password, seit: new Date().toISOString(), ...(mailcode ? { code: '123456' } : {}) }
      konten.set(email, k); db.profiles.push({ id: k.id, display_name: null, avatar_path: null, is_admin: false })
      return antwort(200, mailcode ? { ...nutzer(k), identities: [{}] } : sitzung(k))
    }
    if (pfad === '/auth/v1/token') {
      const { email, password, refresh_token } = json(), k = refresh_token ? [...konten.values()].find((x) => `r-${x.id}` === refresh_token) : konten.get(email)
      if (!k || (!refresh_token && k.password !== password)) return antwort(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' })
      if (k.code) return antwort(400, { code: 400, error_code: 'email_not_confirmed', msg: 'Email not confirmed' })
      return antwort(200, sitzung(k))
    }
    if (pfad === '/auth/v1/resend') return antwort(200, {})
    // der Link stünde in der Mail; die Tests lesen ihn aus den Aufrufen
    if (pfad === '/auth/v1/recover') { const k = konten.get(json().email); if (k) { k.link = id(); k.neu = '123456' } aufrufe.push({ name: 'recover', an: json().email, link: k?.link ?? null }); return antwort(200, {}) }
    if (pfad === '/auth/v1/verify' && json().token && json().type === 'recovery') { const k = konten.get(json().email); if (!k?.neu || k.neu !== json().token) return antwort(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' }); delete k.neu; delete k.link; return antwort(200, sitzung(k)) }
    if (pfad === '/auth/v1/verify' && json().token) { const k = konten.get(json().email); if (!k?.code || k.code !== json().token) return antwort(403, { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' }); delete k.code; return antwort(200, sitzung(k)) }
    if (pfad === '/auth/v1/verify') { const k = [...konten.values()].find((x) => x.link && x.link === json().token_hash); if (!k) return antwort(403, { code: 403, error_code: 'otp_expired', msg: 'Email link is invalid or has expired' }); delete k.link; delete k.neu; return antwort(200, sitzung(k)) }
    if (pfad === '/auth/v1/user' && req.method === 'PUT') { const k = [...konten.values()].find((x) => x.id === u); if (!k) return antwort(401, {}); k.password = json().password; return antwort(200, nutzer(k)) }
    if (pfad === '/auth/v1/user') { const k = [...konten.values()].find((x) => x.id === u); return k ? antwort(200, nutzer(k)) : antwort(401, {}) }
    if (pfad === '/auth/v1/settings') return antwort(200, { external: { google: true, email: true, apple: false } })
    if (pfad === '/auth/v1/logout') return antwort(204)
    if (pfad.startsWith('/rest/v1/rpc/')) { const f = FUNKTIONEN[pfad.slice(13)]; if (!f) throw { status: 404, message: 'Funktion fehlt im Nachbau' }; return antwort(200, f(u, json())) }
    if (pfad.startsWith('/rest/v1/')) { const x = tabelle(req, pfad.slice(9), u, q, req.method === 'GET' || req.method === 'DELETE' ? null : json()); return antwort(x === undefined ? (req.method === 'POST' ? 201 : 204) : 200, x) }
    if (pfad.startsWith('/storage/v1/object/sign/photos/')) {
      const p = decodeURIComponent(pfad.slice(31))
      if (req.method === 'POST') return dateien.has(p) ? antwort(200, { signedURL: `/object/sign/photos/${p}?token=x` }) : antwort(400, { statusCode: '404', error: 'not_found', message: 'Object not found' })
      return antwort(200, dateien.get(p), 'image/jpeg')
    }
    if (pfad === '/storage/v1/object/list/photos') { // eine Ebene: Dateien mit Kennung, Ordner ohne
      const { prefix } = json(), da = new Map([...dateien.keys()].filter((k) => k.startsWith(prefix + '/')).map((k) => { const [name, ...rest] = k.slice(prefix.length + 1).split('/'); return [name, { name, id: rest.length ? null : name }] }))
      return antwort(200, [...da.values()])
    }
    if (pfad === '/storage/v1/object/photos' && req.method === 'DELETE') { for (const p of json().prefixes) dateien.delete(p); return antwort(200, []) }
    if (pfad.startsWith('/storage/v1/object/photos/')) {
      const p = decodeURIComponent(pfad.slice(26)), grenze = /boundary=(.*)$/.exec(req.headers['content-type'] ?? '')?.[1]
      let inhalt = roh
      if (grenze) { const teil = roh.toString('latin1').split('--' + grenze).find((x) => /Content-Type: image/i.test(x)); inhalt = Buffer.from(teil.slice(teil.indexOf('\r\n\r\n') + 4, -2), 'latin1') }
      dateien.set(p, inhalt)
      return antwort(200, { Key: `photos/${p}`, Id: id() })
    }
    if (pfad === '/functions/v1/passwort-link') { if (!db.profiles.find((p) => p.id === u)?.is_admin) return antwort(403, { error: 'forbidden' }); const k = [...konten.values()].find((x) => x.id === json().userId); k.link = id(); return antwort(200, { token: k.link }) }
    if (pfad.startsWith('/functions/v1/')) { aufrufe.push({ name: pfad.slice(14), von: u, ...json() }); return antwort(200, 'ok', 'text/plain') }
    antwort(404, { message: `${req.method} ${pfad} fehlt im Nachbau` })
  } catch (e) {
    if (!e.status) console.error(req.method, req.url, e)
    antwort(e.status ?? 500, { code: e.code ?? 'XX000', message: e.message ?? String(e), details: e.details ?? null, hint: null })
  }
}).listen(PORT, () => console.log(`Nachbau läuft auf ${PORT}`))
