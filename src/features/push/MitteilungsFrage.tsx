import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { addDays } from '../../../shared/domain/week.ts'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { Blatt } from '../../ui/Blatt'
import { Figur } from '../../ui/Figur'
import { Knopf } from '../../ui/Knopf'
import { toast } from '../../ui/toast'
import { usePush } from './usePush'
import { de } from '../../i18n/de'

/** "wie oft gefragt, zuletzt am"; gilt für dieses Handy */
export const GEFRAGT = 'proof.mitteilungen'
const stand = (): [number, LocalDate] => { const [n, am] = (localStorage.getItem(GEFRAGT) ?? '').split(' '); return [Number(n) || 0, am ?? ''] }
/** Einmal gleich, nach „Später“ in drei Tagen noch einmal, dann nie wieder: in den Einstellungen geht es immer. */
export function darfFragen(heute: LocalDate): boolean {
  const [n, am] = stand()
  return n === 0 || (n === 1 && heute >= addDays(am, 3))
}

/** Fragt auf Home von selbst, ob Mitteilungen an sollen. Erst die eigene Frage, dann die vom Handy: ein Nein dort lässt sich nur noch in dessen Einstellungen ändern. */
export function MitteilungsFrage({ uid, heute }: { uid: string; heute: LocalDate }) {
  const push = usePush(uid), home = useLocation().pathname === '/', [offen, setOffen] = useState(false)
  const fragt = home && push.geprueft && push.status === 'off'
  useEffect(() => {
    if (!fragt || !darfFragen(heute)) return
    // Home soll erst angekommen sein
    const t = setTimeout(() => { localStorage.setItem(GEFRAGT, `${stand()[0] + 1} ${heute}`); setOffen(true) }, 1200)
    return () => clearTimeout(t)
  }, [fragt, heute])
  const zu = useCallback(() => setOffen(false), [])

  async function an() {
    const ok = await push.subscribe()
    // „Nein“ auf die Frage vom Handy ist eine Antwort und kein Fehler
    if (!ok && Notification.permission !== 'granted') { zu(); return }
    if (!ok) { toast(de.push.fehler); return false }
    setTimeout(zu, 900)
    return de.push.an
  }
  return (
    <Blatt offen={offen && home} onZu={zu} titel={de.push.frage}>
      <div className="mfrage"><Figur groesse={120} laune="froh" /></div>
      <h2>{de.push.frage}</h2><p className="unter">{de.push.frageText}</p>
      <Knopf className="haupt" tun={an}>{de.push.enable}</Knopf>
      <button className="textk breit" onClick={zu}>{de.anmeldung.spaeter}</button>
    </Blatt>
  )
}
