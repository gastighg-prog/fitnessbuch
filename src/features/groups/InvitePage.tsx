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
  const [error, setError] = useState<string | null>(null), [versuch, setVersuch] = useState(0)

  useEffect(() => {
    if (!token) return
    let cancelled = false
    joinGroup(token)
      .then(async () => {
        await qc.invalidateQueries()
        if (!cancelled) navigate('/', { replace: true })
      })
      .catch((e: { message: string; code?: string }) => {
        if (cancelled) return
        // P0001: die Datenbank hat Nein gesagt; alles andere ist Netz oder Server, und der Link gilt noch
        setError(e.code !== 'P0001' ? de.common.offline : /voll/i.test(e.message) ? de.invite.full : de.invite.expired)
      })
    return () => { cancelled = true }
  }, [token, navigate, qc, versuch])

  return (
    <main className="phone mitte">
      <Figur groesse={160} laune={error ? 'schlaf' : ''} />
      {error ? <><p role="alert">{error}</p>{error === de.common.offline && <button className="leise" onClick={() => { setError(null); setVersuch(versuch + 1) }}>{de.common.retry}</button>}<button className="leise" onClick={() => void navigate('/', { replace: true })}>{de.invite.zurApp}</button></> : <p role="status">{de.invite.joining}</p>}
    </main>
  )
}
