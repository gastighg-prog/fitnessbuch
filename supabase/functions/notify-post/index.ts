import { callerId, cors, deps } from '../_shared/deps.ts'
import { handleNotifyPost, handleStamp } from '../_shared/logic.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const caller = await callerId(req)
  if (!caller) return new Response('unauthorized', { status: 401, headers: cors })
  const { postId, stamp } = await req.json().catch(() => ({}))
  if (typeof postId !== 'string') return new Response('bad request', { status: 400, headers: cors })
  const r = await (stamp === true ? handleStamp : handleNotifyPost)(deps, caller, postId)
  return new Response(r.body, { status: r.status, headers: cors })
})
