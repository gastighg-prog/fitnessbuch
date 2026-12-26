import { admin, callerId, cors } from '../_shared/deps.ts'

// Neues Passwort ohne E-Mail: { userId } -> { token }. Nur Admins; der Admin schickt den Link selbst, zum Beispiel über WhatsApp.
// Der Schlüssel gilt eine Stunde und nur einmal, ein neuer macht den alten ungültig. verify_jwt ist aus, ausgewiesen wird sich hier.
const antwort = (status: number, body: object) => Response.json(body, { status, headers: cors })

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const caller = await callerId(req)
  if (!caller) return antwort(401, { error: 'unauthorized' })
  const { data: ich, error: keinProfil } = await admin.from('profiles').select('is_admin').eq('id', caller).maybeSingle()
  if (keinProfil) return antwort(500, { error: 'profile' })
  if (ich?.is_admin !== true) return antwort(403, { error: 'forbidden' })
  const { userId } = await req.json().catch(() => ({}))
  if (typeof userId !== 'string') return antwort(400, { error: 'bad request' })
  const { data: wer } = await admin.auth.admin.getUserById(userId)
  if (!wer.user?.email) return antwort(404, { error: 'not found' })
  const { data, error } = await admin.auth.admin.generateLink({ type: 'recovery', email: wer.user.email })
  if (error) return antwort(500, { error: 'link' })
  return antwort(200, { token: data.properties.hashed_token })
})
