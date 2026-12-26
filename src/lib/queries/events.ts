import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import type { Database } from '../database.types'
import { toast } from '../../ui/toast'
import { de } from '../../i18n/de'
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
      return data.map(toEvent).filter((e) => !geloescht.has(e.id))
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

/** Gelöscht, aber noch zurückzuholen: so lange fehlen sie auch in frisch geladenen Listen. */
const geloescht = new Set<string>()

/** Der Termin ist sofort weg, die Datenbank löscht ihn erst nach fünf Sekunden oder wenn die App in den Hintergrund geht. */
export function loescheTermin(qc: QueryClient, { id, groupId, title }: ClubEvent): void {
  const queryKey = ['events', groupId]
  geloescht.add(id)
  qc.setQueryData<ClubEvent[]>(queryKey, (l) => l?.filter((e) => e.id !== id))
  const halt = () => { clearTimeout(uhr); document.removeEventListener('visibilitychange', weg); geloescht.delete(id) }
  const weg = async (imHintergrund?: Event) => {
    clearTimeout(uhr); document.removeEventListener('visibilitychange', weg)
    if (imHintergrund) toast(de.events.geloescht(title)) // ab jetzt ohne Rückgängig
    const { error } = await supabase.from('group_events').delete().eq('id', id)
    halt()
    if (error) toast(de.common.error)
    void qc.invalidateQueries({ queryKey })
  }
  const uhr = window.setTimeout(() => void weg(), 5000)
  document.addEventListener('visibilitychange', weg)
  toast(de.events.geloescht(title), de.common.undo, () => { halt(); void qc.invalidateQueries({ queryKey }) })
}
