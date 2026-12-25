import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../../lib/supabase'

export interface Profile {
  id: string
  display_name: string | null
  avatar_path: string | null
  is_admin: boolean
}

export interface SessionState {
  user: User | null
  profile: Profile | null
  loading: boolean
  refreshProfile: () => Promise<void>
}

export const SessionContext = createContext<SessionState>({
  user: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
})

export function useSession(): SessionState {
  return useContext(SessionContext)
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u) { setProfile(null); return }
    const { data, error } = await supabase.from('profiles').select('id, display_name, avatar_path, is_admin').eq('id', u.id).single()
    // Neuladen ohne Netz darf das schon geladene Profil nicht löschen
    setProfile((old) => (error ? (old?.id === u.id ? old : null) : data))
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setUser(data.session?.user ?? null)
      await loadProfile(data.session?.user ?? null)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null)
      void loadProfile(session?.user ?? null)
    })
    return () => sub.subscription.unsubscribe()
  }, [loadProfile])

  const refreshProfile = useCallback(() => loadProfile(user), [loadProfile, user])

  return (
    <SessionContext.Provider value={{ user, profile, loading, refreshProfile }}>
      {children}
    </SessionContext.Provider>
  )
}
