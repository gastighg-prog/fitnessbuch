import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { de } from '../../i18n/de'
import { useSession } from './useSession'
import { ProfileSetup } from './ProfileSetup'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, profile, loading } = useSession()
  const location = useLocation()
  if (loading) return <p className="page muted">{de.common.loading}</p>
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!profile?.display_name) return <ProfileSetup />
  return <>{children}</>
}
