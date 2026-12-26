import { useEffect, useState } from 'react'
import { SUPABASE_KEY, SUPABASE_URL } from './sitzung'

/** Apple nur anbieten, wenn es in Supabase eingeschaltet ist; sonst endet der Knopf in einer Fehlermeldung. */
export function useAppleAn(): boolean {
  const [an, setAn] = useState(false)
  useEffect(() => {
    const ab = new AbortController()
    fetch(`${SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: SUPABASE_KEY }, signal: ab.signal })
      .then((r) => r.json()).then((d: { external?: { apple?: boolean } }) => setAn(d.external?.apple === true), () => {})
    return () => ab.abort()
  }, [])
  return an
}
