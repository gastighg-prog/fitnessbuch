import { useRef, type ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { de } from '../../i18n/de'
import { Figur } from '../../ui/Figur'
import { useSession } from './useSession'
import { Einrichten } from './Einrichten'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, profile, loading, refreshProfile } = useSession()
  const location = useLocation(), warDa = useRef(false)
  if (user) warDa.current = true
  // Wer sich gerade abgemeldet hat, fängt danach auf Home an; nur wer von außen kommt, landet wieder auf seiner Seite.
  // Google und Apple hängen den Grund an die Adresse, wenn jemand dort abbricht
  if (!loading && !user) return <Navigate to="/login" replace state={{ from: warDa.current ? '/' : location.pathname, abbruch: /[?&#]error=/.test(location.search + location.hash) }} />
  // ohne Profil weiß niemand, ob das Konto neu ist: erst laden, dann fragen
  if (loading || !profile) {
    return (
      <main className="phone mitte">
        <Figur groesse={160} />
        {loading ? <span className="visually-hidden" role="status">{de.common.loading}</span>
          : <><p role="alert">{de.common.offline}</p><button className="leise" onClick={() => void refreshProfile()}>{de.common.retry}</button></>}
      </main>
    )
  }
  if (!profile.display_name) return <Einrichten />
  return <>{children}</>
}
