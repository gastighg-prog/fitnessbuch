import type { Joker, LocalDate, PlanSession, Post } from '../../../shared/domain/types.ts'
import { anlass } from '../../../shared/domain/anlass.ts'
import { weekSlots } from '../../../shared/domain/status.ts'
import { wochentage } from '../../../shared/domain/tage.ts'
import { weekStart } from '../../../shared/domain/week.ts'
import { meldungen, SPRACHEN, type Meldungen, type Sprache } from '../../../src/i18n/mitteilungen.ts'
import { inSprache } from '../../../src/i18n/woerter.ts'

export type Woche = { plans: PlanSession[]; posts: Post[]; jokers: Joker[] }
export interface Schalter { erinnern?: boolean; coachPush?: boolean; stempel?: boolean; sonder?: { bis: LocalDate } | null; sprache?: string }

export interface Deps {
  sharesGroup: (a: string, b: string) => Promise<boolean>
  displayName: (id: string) => Promise<string>
  weekActivity: (userId: string, weekStart: LocalDate) => Promise<Woche>
  /** false, wenn heute schon angestupst */
  insertNudge: (from: string, to: string, on: LocalDate) => Promise<boolean>
  groupMates: (userId: string) => Promise<string[]>
  getPost: (id: string) => Promise<Post | null>
  planName: (planSessionId: string | null) => Promise<string>
  /** Stempel dieser Person auf dem Foto */
  stampOf: (postId: string, userId: string) => Promise<'stark' | 'respekt' | 'maschine' | null>
  /** Schalter aus den Einstellungen; leer, wenn nie etwas umgestellt wurde */
  prefs: (userId: string) => Promise<Schalter>
  /** alle, die Mitteilungen eingeschaltet haben */
  subscribers: () => Promise<string[]>
  /** merkt sich, was schon geschickt wurde; false = gab es schon */
  once: (userId: string, key: string) => Promise<boolean>
  /** heute und nudge: es ist noch ein Training offen, das App-Symbol bekommt eine rote 1 */
  sendPush: (userId: string, title: string, body: string, kind: 'nudge' | 'post' | 'heute' | 'andere', url?: string) => Promise<void>
}

export interface Result { status: number; body: string }

const TITLE = 'Proof'
/** Texte in der Sprache der Person, die die Mitteilung bekommt; `w` übersetzt den Namen eines Trainings. */
function texte(p: Schalter): { t: Meldungen; w: (training: string) => string } {
  const s = p.sprache && Object.hasOwn(SPRACHEN, p.sprache) ? (p.sprache as Sprache) : 'de'
  return { t: meldungen[s], w: (x) => inSprache(x, s) }
}

/** Stunde in Berlin, in der die Erinnerung kommt */
export const ERINNERN_UM = 16

export async function handleNudge(d: Deps, from: string, to: string, today: LocalDate): Promise<Result> {
  if (from === to) return { status: 400, body: 'self' }
  if (!(await d.sharesGroup(from, to))) return { status: 403, body: 'not in group' }
  const ws = weekStart(today)
  const { plans, posts, jokers } = await d.weekActivity(to, ws)
  const open = weekSlots(plans, posts, jokers, to, ws, today, '0000-01-01')
    .filter((s) => s.date === today && s.state === 'offen')
  if (open.length === 0) return { status: 400, body: 'nothing open' }
  if (!(await d.insertNudge(from, to, today))) return { status: 429, body: 'already nudged' }
  const [name, { t, w }] = await Promise.all([d.displayName(from), d.prefs(to).then(texte)])
  await d.sendPush(to, TITLE, t.stupst(name, open.map((s) => w(s.session.name)).join(', ')), 'nudge')
  return { status: 200, body: 'ok' }
}

export async function handleNotifyPost(d: Deps, caller: string, postId: string): Promise<Result> {
  const post = await d.getPost(postId)
  if (!post || post.userId !== caller) return { status: 403, body: 'not your post' }
  if (!(await d.once(caller, `post:${postId}`))) return { status: 200, body: 'already sent' }
  const [name, what, mates] = await Promise.all([d.displayName(caller), d.planName(post.planSessionId), d.groupMates(caller)])
  for (const m of mates.filter((x) => x !== caller)) {
    const { t, w } = texte(await d.prefs(m))
    await d.sendPush(m, TITLE, t.trainiert(name, w(what)), 'post')
  }
  return { status: 200, body: 'ok' }
}

/** Jemand hat ein Foto gestempelt: eine Mitteilung an die Person auf dem Foto, auch wenn der Stempel noch wechselt. */
export async function handleStamp(d: Deps, caller: string, postId: string): Promise<Result> {
  const [post, kind] = await Promise.all([d.getPost(postId), d.stampOf(postId, caller)])
  if (!post || !kind || post.userId === caller) return { status: 403, body: 'no stamp' }
  const p = await d.prefs(post.userId)
  if (p.stempel === false) return { status: 200, body: 'off' }
  if (!(await d.once(post.userId, `stempel:${postId}:${caller}`))) return { status: 200, body: 'already sent' }
  await d.sendPush(post.userId, TITLE, texte(p).t.stempel[kind](await d.displayName(caller)), 'andere')
  return { status: 200, body: 'ok' }
}

/** Einmal am Tag: Hat der Coach einen Grund, meldet er sich, sonst kommt höchstens die Erinnerung ans Training. */
export async function handleRemind(d: Deps, today: LocalDate, hour: number): Promise<Result> {
  if (hour !== ERINNERN_UM) return { status: 200, body: 'not now' }
  let n = 0
  for (const u of await d.subscribers()) {
    try {
      const [p, w] = await Promise.all([d.prefs(u), d.weekActivity(u, weekStart(today))])
      const tage = wochentage(w.plans, w.posts, w.jokers, u, today), jetzt = tage.find((t) => t.date === today)!
      const a = p.coachPush === false ? null : anlass(tage, today, !!p.sonder && p.sonder.bis >= today)
      const { t, w: wort } = texte(p)
      const text = a ? (a.art === 'verpasst' ? t.verpasst(a.n) : t.serie)
        : p.erinnern !== false && jetzt.stand === 'offen' && jetzt.t ? t.wartet(wort(jetzt.t.name)) : null
      if (!text || !(await d.once(u, `tag:${today}`))) continue
      await d.sendPush(u, a ? t.coach : TITLE, text, jetzt.stand === 'offen' ? 'heute' : 'andere', a ? '/coach' : '/')
      n++
    } catch (e) { console.error('Erinnerung', u, e) } // einer mit Problem hält die anderen nicht auf
  }
  return { status: 200, body: `sent ${n}` }
}
