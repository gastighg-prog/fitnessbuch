import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { joinGroup } from '../../lib/queries/groups'
import { Figur } from '../../ui/Figur'
import { de } from '../../i18n/de'

export function InvitePage() {
  const { token } = useParams()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    joinGroup(token)
      .then(async () => {
        await qc.invalidateQueries()
        if (!cancelled) navigate('/', { replace: true })
      })
      .catch((e: Error) => {
        if (cancelled) return
        setError(/voll/i.test(e.message) ? de.invite.full : de.invite.expired)
      })
    return () => { cancelled = true }
  }, [token, navigate, qc])

  return (
    <main className="phone mitte">
      <Figur groesse={160} laune={error ? 'schlaf' : ''} />
      {error ? <><p role="alert">{error}</p><button className="leise" onClick={() => void navigate('/', { replace: true })}>{de.invite.zurApp}</button></> : <p role="status">{de.invite.joining}</p>}
    </main>
  )
}
