import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { useCreateGroup, useUpdateGroup, type Group } from '../../lib/queries/groups'
import { useSession } from '../auth/useSession'
import { Kopf, useSchliessen, Voll } from '../../ui/Voll'
import { Knopf } from '../../ui/Knopf'
import { toast } from '../../ui/toast'
import { Crest, CREST_COLORS, CREST_ICONS, type CrestColor, type CrestIcon } from './Crest'
import { EinladungEinfuegen } from './EinladungEinfuegen'
import { useClub, waehleClub } from './useClub'
import { de } from '../../i18n/de'

/** Club gründen (/gruppen/neu) oder Name und Wappen ändern (/gruppen/:groupId/bearbeiten). */
export function ClubSeite() {
  const { groupId } = useParams(), { clubs } = useClub(), uid = useSession().user?.id, club = clubs.find((g) => g.id === groupId)
  // ändern darf nur, wer den Club gegründet hat
  if (groupId && clubs.length && club?.createdBy !== uid) return <Navigate to="/gruppen" replace />
  if (groupId && !club) return null
  const titel = club ? de.club.edit : de.club.found
  return <Voll name={titel} ziel="/gruppen"><Kopf titel={titel} /><Formular club={club} /></Voll>
}

export function Formular({ club }: { club?: Group }) {
  const create = useCreateGroup(), update = useUpdateGroup(), navigate = useNavigate(), zu = useSchliessen()
  const [name, setName] = useState(club?.name ?? ''), [color, setColor] = useState(club?.crestColor ?? 'blau'), [icon, setIcon] = useState(club?.crestIcon ?? 'blitz')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const id = club?.id ?? await create.mutateAsync(name.trim())
      await update.mutateAsync({ id, name: name.trim(), crestColor: color, crestIcon: icon })
      if (club) return zu()
      waehleClub(id)
      void navigate('/gruppen', { replace: true })
    } catch { toast(de.common.error) } finally { setBusy(false) }
  }

  return (
    <form onSubmit={submit}>
      <div className="wappengross"><Crest color={color} icon={icon} size={112} /></div>
      <label className="beschriftung" htmlFor="club-name">{de.club.name}</label>
      <input className="feld" id="club-name" required maxLength={60} value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
      <fieldset className="wappenwahl">
        <legend>{de.club.color}</legend>
        {(Object.keys(CREST_COLORS) as CrestColor[]).map((c) => (
          <label key={c}><input type="radio" name="crest-color" className="visually-hidden" aria-label={de.club.colors[c]} checked={color === c} onChange={() => setColor(c)} /><Crest color={c} icon={icon} size={34} /></label>
        ))}
      </fieldset>
      <fieldset className="wappenwahl">
        <legend>{de.club.icon}</legend>
        {(Object.keys(CREST_ICONS) as CrestIcon[]).map((i) => (
          <label key={i}><input type="radio" name="crest-icon" className="visually-hidden" aria-label={de.club.icons[i]} checked={icon === i} onChange={() => setIcon(i)} /><Crest color={color} icon={i} size={34} /></label>
        ))}
      </fieldset>
      <Knopf type="submit" className="haupt" style={{ marginTop: 28 }} laeuft={busy} fehlt={!name.trim() && de.club.nameFehlt}>{club ? de.common.save : de.club.found}</Knopf>
      {!club && <p style={{ textAlign: 'center', marginTop: 10 }}><EinladungEinfuegen /></p>}
    </form>
  )
}
