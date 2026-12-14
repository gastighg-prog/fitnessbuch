import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useSession } from '../auth/useSession'

export function RequireAdmin({ children }: { children: ReactNode }) {
  const { profile, loading } = useSession()
  if (loading) return null
  if (!profile?.is_admin) return <Navigate to="/" replace />
  return <>{children}</>
}
