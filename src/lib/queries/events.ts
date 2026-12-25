import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import type { Database } from '../database.types'
import type { ClubEvent, EventKind } from '../../../shared/domain/club.ts'

type EventRow = Database['public']['Tables']['group_events']['Row'] & { event_rsvps: { user_id: string }[] }
export type EventInput = Pick<ClubEvent, 'kind' | 'title' | 'startsAt' | 'location' | 'note'> & { id?: string }

export function toEvent(r: EventRow): ClubEvent {
  return {
    id: r.id, groupId: r.group_id, createdBy: r.created_by, kind: r.kind as EventKind, title: r.title,
    startsAt: r.starts_at, location: r.location, note: r.note, going: r.event_rsvps.map((x) => x.user_id),
  }
}

export function useEvents(groupId: string | undefined) {
  return useQuery({
    enabled: !!groupId,
    queryKey: ['events', groupId],
    queryFn: async (): Promise<ClubEvent[]> => {
      const { data, error } = await supabase.from('group_events').select('*, event_rsvps(user_id)').eq('group_id', groupId!).order('starts_at')
      if (error) throw error
      return data.map(toEvent)
    },
  })
}

export async function setRsvp(eventId: string, userId: string, going: boolean): Promise<void> {
  const row = { event_id: eventId, user_id: userId }
  const { error } = going
    ? await supabase.from('event_rsvps').upsert(row, { ignoreDuplicates: true })
    : await supabase.from('event_rsvps').delete().match(row)
  if (error) throw error
}

function useEventMutation<T>(groupId: string, mutationFn: (v: T) => Promise<void>) {
  const qc = useQueryClient()
  return useMutation({ mutationFn, onSuccess: () => qc.invalidateQueries({ queryKey: ['events', groupId] }) })
}

export function useRsvp(groupId: string, userId: string) {
  return useEventMutation(groupId, (v: { eventId: string; going: boolean }) => setRsvp(v.eventId, userId, v.going))
}

export function useSaveEvent(groupId: string, userId: string) {
  return useEventMutation(groupId, async ({ id, startsAt, ...rest }: EventInput) => {
    const values = { ...rest, starts_at: startsAt }
    const { error } = id
      ? await supabase.from('group_events').update(values).eq('id', id)
      : await supabase.from('group_events').insert({ ...values, group_id: groupId, created_by: userId })
    if (error) throw error
  })
}

export function useDeleteEvent(groupId: string) {
  return useEventMutation(groupId, async (id: string) => {
    const { error } = await supabase.from('group_events').delete().eq('id', id)
    if (error) throw error
  })
}
