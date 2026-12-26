import { callerId, cors, deps, geheim, richteMitteilungenEin } from '../_shared/deps.ts'
import { handleNotifyPost, handleNudge, handleRemind, handleStamp, type Result } from '../_shared/logic.ts'
import { TIME_ZONE } from '../../../shared/domain/types.ts'
import { toLocalDate } from '../../../shared/domain/week.ts'

// Alles, was eine Mitteilung auslöst: { art: 'anstupsen', toUserId } | { art: 'foto' | 'stempel', postId }.
// Die Datenbank ruft jede Stunde mit x-cron auf (Migration 20261226000002); den Schlüssel kennen nur sie und diese Funktion.
// verify_jwt ist aus, weil dieser Aufruf kein Konto hat; alle anderen müssen sich hier ausweisen.
async function antworte(req: Request): Promise<Result> {
  const jetzt = new Date(), cron = req.headers.get('x-cron')
  if (cron) {
    if (cron !== (await geheim('cron'))) return { status: 401, body: 'unauthorized' }
    await richteMitteilungenEin()
    const stunde = new Intl.DateTimeFormat('de-DE', { timeZone: TIME_ZONE, hour: '2-digit', hourCycle: 'h23' }).format(jetzt)
    return handleRemind(deps, toLocalDate(jetzt), parseInt(stunde))
  }
  const caller = await callerId(req)
  if (!caller) return { status: 401, body: 'unauthorized' }
  const { art, toUserId, postId } = await req.json().catch(() => ({}))
  if (art === 'anstupsen' && typeof toUserId === 'string') return handleNudge(deps, caller, toUserId, toLocalDate(jetzt))
  if (art === 'foto' && typeof postId === 'string') return handleNotifyPost(deps, caller, postId)
  if (art === 'stempel' && typeof postId === 'string') return handleStamp(deps, caller, postId)
  return { status: 400, body: 'bad request' }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const r = await antworte(req)
  return new Response(r.body, { status: r.status, headers: cors })
})
