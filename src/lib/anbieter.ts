import { useEffect, useState } from 'react'

const url = import.meta.env.VITE_SUPABASE_URL ?? 'http://127.0.0.1:54321', key = import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'missing-key'

/** Apple nur anbieten, wenn es in Supabase eingeschaltet ist; sonst endet der Knopf in einer Fehlermeldung. */
export function useAppleAn(): boolean {
  const [an, setAn] = useState(false)
  useEffect(() => {
    const ab = new AbortController()
    fetch(`${url}/auth/v1/settings`, { headers: { apikey: key }, signal: ab.signal })
      .then((r) => r.json()).then((d: { external?: { apple?: boolean } }) => setAn(d.external?.apple === true), () => {})
    return () => ab.abort()
  }, [])
  return an
}
