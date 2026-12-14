import { callerId, cors, deps } from '../_shared/deps.ts'
import { handleNudge } from '../_shared/logic.ts'
import { toLocalDate } from '../../../shared/domain/week.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const from = await callerId(req)
  if (!from) return new Response('unauthorized', { status: 401, headers: cors })
  const { toUserId } = await req.json().catch(() => ({}))
  if (typeof toUserId !== 'string') return new Response('bad request', { status: 400, headers: cors })
  const r = await handleNudge(deps, from, toUserId, toLocalDate(new Date()))
  return new Response(r.body, { status: r.status, headers: cors })
})
