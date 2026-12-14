import { useMemo } from 'react'
import { useGroupMembers } from './groups'
import { usePlansOf } from './plan'
import { useActivity } from './posts'
import { groupStreak, groupWeek, MAX_STREAK_WEEKS, type GroupMember } from '../../../shared/domain/group.ts'
import { addDays, weekStart } from '../../../shared/domain/week.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'

/** Alles, was Startseite und Buch für eine Gruppe brauchen, ab `from` bis Ende dieser Woche. */
export function useGroupData(groupId: string | undefined, today: LocalDate, weeksBack: number) {
  const members = useGroupMembers(groupId)
  const ids = useMemo(() => members.data?.map((m) => m.userId) ?? [], [members.data])
  const thisWeek = weekStart(today)
  const earliestJoin = members.data?.map((m) => m.joinedOn).sort()[0] ?? thisWeek
  const streakFrom = [weekStart(earliestJoin), addDays(thisWeek, -7 * MAX_STREAK_WEEKS)].sort().reverse()[0]
  const viewFrom = addDays(thisWeek, -7 * weeksBack)
  const from = streakFrom < viewFrom ? streakFrom : viewFrom
  const plans = usePlansOf(ids)
  const activity = useActivity(ids, from, addDays(thisWeek, 6))

  return useMemo(() => {
    if (!members.data || !plans.data || !activity.data) return { loading: true as const }
    const gm: GroupMember[] = members.data.map((m) => ({ userId: m.userId, joinedOn: m.joinedOn }))
    const { posts, jokers } = activity.data
    const weeks = Array.from({ length: weeksBack + 1 }, (_, i) => addDays(thisWeek, -7 * i)).map((ws) => ({
      weekStart: ws,
      memberWeeks: groupWeek(gm, plans.data, posts, jokers, ws, today),
      posts: posts.filter((p) => p.takenOn >= ws && p.takenOn <= addDays(ws, 6)),
    }))
    return {
      loading: false as const,
      members: members.data,
      plans: plans.data,
      posts,
      jokers,
      weeks,
      streak: groupStreak(gm, plans.data, posts, jokers, today),
    }
  }, [members.data, plans.data, activity.data, weeksBack, thisWeek, today])
}
