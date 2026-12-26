import { useNavigate } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { Lade } from '../home/HomePage'
import { ClubView } from './ClubView'
import { EinladungEinfuegen } from './EinladungEinfuegen'
import { useClub } from './useClub'
import { de } from '../../i18n/de'

export function GroupsPage() {
  const { user } = useSession(), { groups, club } = useClub(), navigate = useNavigate()
  if (!groups.data) return <Lade fehler={groups.isError} />
  if (club && user) return <ClubView key={club.id} group={club} userId={user.id} />
  return (
    <>
      <section className="cover ohne" data-bild="hell">
        <span className="sucher" aria-hidden="true"><i /><i /><i /><i /></span>
        <div className="txt"><h1>{de.club.deiner}</h1><p>{de.club.ohneNamen}</p></div>
      </section>
      <div className="pad">
        <div className="leerraum" style={{ marginTop: 24 }}>
          <h2>{de.club.zusammen}</h2><p>{de.club.zusammenText}</p>
          <div className="nebeneinander"><button className="leise" onClick={() => void navigate('/gruppen/neu')}>{de.club.found}</button><EinladungEinfuegen /></div>
        </div>
        <div className="reihe"><h2>{de.club.baldFotos}</h2></div>
        <div className="wand">{[196, 150, 150, 196].map((h, i) => <div key={i} className="leer" style={{ height: h }} />)}</div>
      </div>
    </>
  )
}
