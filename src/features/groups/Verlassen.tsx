import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { leaveGroup } from '../../lib/queries/groups'
import { useSession } from '../auth/useSession'
import { Kopf, useSchliessen, Voll } from '../../ui/Voll'
import { toast } from '../../ui/toast'
import { useClub } from './useClub'
import { de } from '../../i18n/de'

/** Club verlassen, mit Nachfrage. */
export function Verlassen() {
  const { groupId } = useParams(), { clubs } = useClub(), club = clubs.find((g) => g.id === groupId)
  if (!club) return null
  return <Voll name={de.groups.leave} ziel="/gruppen"><Kopf titel={de.groups.leave} /><Frage id={club.id} name={club.name} /></Voll>
}

function Frage({ id, name }: { id: string; name: string }) {
  const uid = useSession().user!.id, qc = useQueryClient(), navigate = useNavigate(), zu = useSchliessen(), [busy, setBusy] = useState(false)
  async function geh() {
    setBusy(true)
    try { await leaveGroup(id, uid) } catch { setBusy(false); toast(de.common.error); return }
    void navigate('/gruppen', { replace: true })
    for (const k of ['groups', 'members', 'allMembers', 'plans', 'activity']) void qc.invalidateQueries({ queryKey: [k] })
    toast(de.groups.left(name))
  }
  return (
    <>
      <p className="rat2">{de.groups.leaveText(name)}</p>
      <div className="zweier"><button className="leise zart" onClick={zu}>{de.common.cancel}</button><button className="leise" disabled={busy} onClick={() => void geh()}>{de.groups.leave}</button></div>
    </>
  )
}
