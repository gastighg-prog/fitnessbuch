import { deps, geheim, richteMitteilungenEin } from '../_shared/deps.ts'
import { handleRemind } from '../_shared/logic.ts'
import { TIME_ZONE } from '../../../shared/domain/types.ts'
import { toLocalDate } from '../../../shared/domain/week.ts'

// Ruft nur die Datenbank auf, jede Stunde (Migration 20261226000002_mitteilungen.sql). Ausweis ist ein Schlüssel, den nur beide kennen.
Deno.serve(async (req) => {
  const soll = await geheim('cron')
  if (!soll || req.headers.get('x-cron') !== soll) return new Response('unauthorized', { status: 401 })
  await richteMitteilungenEin()
  const jetzt = new Date(), stunde = Number(new Intl.DateTimeFormat('de-DE', { timeZone: TIME_ZONE, hour: '2-digit', hourCycle: 'h23' }).format(jetzt).replace(/\D/g, ''))
  const r = await handleRemind(deps, toLocalDate(jetzt), stunde)
  return new Response(r.body, { status: r.status })
})
