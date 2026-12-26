import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { User } from '@supabase/supabase-js'
import { gemerkterNutzer } from '../../lib/sitzung'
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

const KEY = 'proof.profil'
const gemerkt = (uid: string): Profile | null => {
  try { const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Profile | null; return p?.id === uid ? p : null } catch { return null }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  // Wer schon einmal da war, sieht die App sofort, auch ohne Netz; Supabase prüft die Sitzung im Hintergrund
  const [user, setUser] = useState<User | null>(gemerkterNutzer)
  const [profile, setProfile] = useState<Profile | null>(() => (user ? gemerkt(user.id) : null))
  const [loading, setLoading] = useState(!profile)
  const wer = useRef<string | null>(profile?.id ?? null) // zu wem das geladene Profil gehört

  const loadProfile = useCallback(async (u: User | null) => {
    if (!u) { setProfile(null); return }
    const { data, error } = await supabase.from('profiles').select('id, display_name, avatar_path, is_admin').eq('id', u.id).single()
    if (data) localStorage.setItem(KEY, JSON.stringify(data))
    // Ohne Netz gilt das zuletzt geladene Profil weiter
    setProfile((old) => (error ? (old?.id === u.id ? old : gemerkt(u.id)) : data))
  }, [])

  useEffect(() => {
    // gleiche Person (neues Token): nichts neu zeichnen
    const setze = (u: User | null) => setUser((alt) => (alt?.id === u?.id ? alt : u))
    supabase.auth.getSession().then(async ({ data }) => {
      const u = data.session?.user ?? gemerkterNutzer()
      setze(u)
      await loadProfile(u)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      // Ohne Netz kommt hier "keine Sitzung", obwohl sie noch gespeichert ist; beim Abmelden ist sie vorher gelöscht
      const u = session?.user ?? gemerkterNutzer()
      setze(u)
      if (!u) { wer.current = null; setProfile(null); return }
      if (wer.current !== u.id) { wer.current = u.id; setProfile(null); setLoading(true) }
      void loadProfile(u).finally(() => setLoading(false))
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
