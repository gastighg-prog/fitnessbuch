import type { Database } from '../database.types'
import type { Joker, PlanSession, Post, Sport, Weekday } from '../../../shared/domain/types.ts'

type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']

export function toPlanSession(r: Row<'plan_sessions'>): PlanSession {
  return {
    id: r.id, userId: r.user_id, weekday: r.weekday as Weekday, sport: r.sport as Sport, name: r.name,
    partnerIds: r.partner_ids, validFrom: r.valid_from, validTo: r.valid_to,
    details: r.details as PlanSession['details'],
  }
}

export function toPost(r: Row<'posts'>): Post {
  return {
    id: r.id, userId: r.user_id, takenOn: r.taken_on, planSessionId: r.plan_session_id, forDate: r.for_date,
    createdAt: r.created_at, backPath: r.back_path, frontPath: r.front_path, caption: r.caption,
  }
}

export function toJoker(r: Row<'jokers'>): Joker {
  return { id: r.id, userId: r.user_id, planSessionId: r.plan_session_id, forDate: r.for_date, reason: r.reason as Joker['reason'] }
}
