import type { Joker, LocalDate, PlanSession, Post } from '../../../shared/domain/types.ts'
import { weekSlots } from '../../../shared/domain/status.ts'
import { weekStart } from '../../../shared/domain/week.ts'

export interface Deps {
  sharesGroup: (a: string, b: string) => Promise<boolean>
  displayName: (id: string) => Promise<string>
  weekActivity: (userId: string, weekStart: LocalDate) => Promise<{ plans: PlanSession[]; posts: Post[]; jokers: Joker[] }>
  /** false, wenn heute schon angestupst */
  insertNudge: (from: string, to: string, on: LocalDate) => Promise<boolean>
  groupMates: (userId: string) => Promise<string[]>
  getPost: (id: string) => Promise<Post | null>
  planName: (planSessionId: string | null) => Promise<string>
  sendPush: (userId: string, title: string, body: string, kind: 'nudge' | 'post') => Promise<void>
}

export interface Result { status: number; body: string }

const TITLE = 'Fitnessbuch'

export async function handleNudge(d: Deps, from: string, to: string, today: LocalDate): Promise<Result> {
  if (from === to) return { status: 400, body: 'self' }
  if (!(await d.sharesGroup(from, to))) return { status: 403, body: 'not in group' }
  const ws = weekStart(today)
  const { plans, posts, jokers } = await d.weekActivity(to, ws)
  const open = weekSlots(plans, posts, jokers, to, ws, today, '0000-01-01')
    .filter((s) => s.date === today && s.state === 'offen')
  if (open.length === 0) return { status: 400, body: 'nothing open' }
  if (!(await d.insertNudge(from, to, today))) return { status: 429, body: 'already nudged' }
  const name = await d.displayName(from)
  await d.sendPush(to, TITLE, `${name} stupst dich an: ${open.map((s) => s.session.name).join(', ')} steht noch aus 💪`, 'nudge')
  return { status: 200, body: 'ok' }
}

export async function handleNotifyPost(d: Deps, caller: string, postId: string): Promise<Result> {
  const post = await d.getPost(postId)
  if (!post || post.userId !== caller) return { status: 403, body: 'not your post' }
  const [name, what, mates] = await Promise.all([d.displayName(caller), d.planName(post.planSessionId), d.groupMates(caller)])
  for (const m of mates.filter((x) => x !== caller)) {
    await d.sendPush(m, TITLE, `${name} hat trainiert: ${what}`, 'post')
  }
  return { status: 200, body: 'ok' }
}
