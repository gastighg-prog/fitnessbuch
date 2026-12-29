import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { DROPPED_KEY } from '../../lib/sync'
import { schalteAus } from '../push/usePush'

/** Alles, was von diesem Konto auf dem Gerät liegt; das Aussehen bleibt. */
export function raeumeAuf() {
  for (const k of ['fitnessbuch.cache', 'proof.training', 'proof.club', 'proof.antworten', 'proof.code', 'proof.profil', DROPPED_KEY]) localStorage.removeItem(k)
  void window.caches?.delete('proof-fotos').catch(() => {})
  void navigator.clearAppBadge?.()?.catch(() => {})
}

export function useAbmelden() {
  const qc = useQueryClient(), navigate = useNavigate()
  // Lokal abmelden (klappt auch offline) und die gespeicherten Daten des Kontos vom Gerät löschen
  return async () => {
    // solange wir noch angemeldet sind: sonst bekäme dieses Handy weiter Mitteilungen für jemand anderen
    await schalteAus()
    void navigate('/', { replace: true }) // wer sich danach anmeldet, fängt vorn an und nicht in den Einstellungen des anderen
    await supabase.auth.signOut({ scope: 'local' })
    qc.clear()
    raeumeAuf()
    void navigate('/login')
  }
}
