import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../supabase'
import { de } from '../../i18n/de'
import type { LocalDate } from '../../../shared/domain/types.ts'

export interface Group { id: string; name: string; createdBy: string; crestColor: string; crestIcon: string }
export interface Member { userId: string; displayName: string; avatarPath: string | null; joinedOn: LocalDate }

export function inviteUrl(origin: string, token: string): string {
  return `${origin}/einladung/${token}`
}

export async function shareLink(url: string, nav: Navigator = navigator, text: string = de.invite.shareText): Promise<'shared' | 'copied'> {
  if (typeof nav.share === 'function') {
    await nav.share({ title: de.appName, text, url })
    return 'shared'
  }
  await nav.clipboard.writeText(url)
  return 'copied'
}

function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export function useMyGroups() {
  return useQuery({
    queryKey: ['groups'],
    queryFn: async (): Promise<Group[]> => {
      const { data, error } = await supabase.from('groups').select('id, name, created_by, crest_color, crest_icon').order('created_at')
      if (error) throw error
      return data.map((g) => ({ id: g.id, name: g.name, createdBy: g.created_by, crestColor: g.crest_color, crestIcon: g.crest_icon }))
    },
  })
}

export function useGroupMembers(groupId: string | undefined) {
  return useQuery({
    enabled: !!groupId,
    queryKey: ['members', groupId],
    queryFn: async (): Promise<Member[]> => {
      const { data, error } = await supabase
        .from('group_members')
        .select('user_id, joined_on, profiles(display_name, avatar_path)')
        .eq('group_id', groupId!)
      if (error) throw error
      return data.map((m) => ({
        userId: m.user_id,
        joinedOn: m.joined_on,
        displayName: m.profiles?.display_name ?? '?',
        avatarPath: m.profiles?.avatar_path ?? null,
      }))
    },
  })
}

export function useCreateGroup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase.rpc('create_group', { name })
      if (error) throw error
      return data as string
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['groups'] }),
  })
}

/** Name und Wappen; die Datenbank lässt das nur beim Ersteller zu. */
export function useUpdateGroup() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (g: Omit<Group, 'createdBy'>) => {
      const { error } = await supabase.from('groups').update({ name: g.name, crest_color: g.crestColor, crest_icon: g.crestIcon }).eq('id', g.id)
      if (error) throw error
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['groups'] }),
  })
}

export async function createInvite(groupId: string, userId: string): Promise<string> {
  const token = randomToken()
  const expires = new Date(Date.now() + 14 * 24 * 3600 * 1000).toISOString()
  const { error } = await supabase
    .from('group_invites')
    .insert({ token, group_id: groupId, created_by: userId, expires_at: expires })
  if (error) throw error
  return inviteUrl(window.location.origin, token)
}

export async function joinGroup(token: string): Promise<string> {
  const { data, error } = await supabase.rpc('join_group', { token })
  if (error) throw new Error(error.message)
  return data as string
}

export async function leaveGroup(groupId: string, userId: string): Promise<void> {
  const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId)
  if (error) throw error
}

/** Alle Personen aus allen meinen Gruppen (inkl. mir), mit frühestem Beitrittsdatum. */
export function useAllMembers() {
  return useQuery({
    queryKey: ['allMembers'],
    queryFn: async (): Promise<(Member & { groupId: string })[]> => {
      const { data, error } = await supabase
        .from('group_members')
        .select('group_id, user_id, joined_on, profiles(display_name, avatar_path)')
      if (error) throw error
      return data.map((m) => ({
        groupId: m.group_id,
        userId: m.user_id,
        joinedOn: m.joined_on,
        displayName: m.profiles?.display_name ?? '?',
        avatarPath: m.profiles?.avatar_path ?? null,
      }))
    },
  })
}
