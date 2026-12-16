import { useEffect } from 'react'
import { useSession } from './useSession'
import { de } from '../../i18n/de'

/** Ziel nach Google/Apple im Fenster der Home-Bildschirm-App: Sitzung ist gespeichert, Fenster schließt sich. */
export function AuthDonePage() {
  const { user, loading } = useSession()
  useEffect(() => {
    if (!user) return
    const t = window.setTimeout(() => window.close(), 600)
    window.close()
    return () => window.clearTimeout(t)
  }, [user])
  if (loading) return <p className="page muted">{de.common.loading}</p>
  return (
    <main className="page" style={{ textAlign: 'center', paddingTop: '30vh' }}>
      {user
        ? <><h2>{de.login.doneTitle}</h2><p className="muted">{de.login.doneHint}</p></>
        : <p>{de.login.doneFailed}</p>}
    </main>
  )
}
