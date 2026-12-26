import { useSyncExternalStore } from 'react'
import { useMyGroups } from '../../lib/queries/groups'

const KEY = 'proof.club'
const hoerer = new Set<() => void>()
export function waehleClub(id: string) { localStorage.setItem(KEY, id); hoerer.forEach((h) => h()) }

/** Der gewählte Club; Home und Club zeigen immer denselben. */
export function useClub() {
  const groups = useMyGroups()
  const id = useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h) } }, () => localStorage.getItem(KEY))
  return { groups, clubs: groups.data ?? [], club: groups.data?.find((g) => g.id === id) ?? groups.data?.[0] }
}
