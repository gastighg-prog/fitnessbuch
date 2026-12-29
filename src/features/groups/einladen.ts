import { createInvite, shareLink } from '../../lib/queries/groups'
import { toast } from '../../ui/toast'
import { de } from '../../i18n/de'

/** Einladungslink erzeugen und teilen. Text = in die Zwischenablage kopiert, false = hat nicht geklappt (schon gemeldet). */
export async function ladeEin(clubId: string, uid: string): Promise<string | false | void> {
  let link = ''
  try {
    link = await createInvite(clubId, uid)
    if ((await shareLink(link)) === 'copied') return de.invite.kopiert
  } catch (e) {
    const { name } = e as Error
    // Teilen-Menü geschlossen ist kein Fehler
    if (name === 'AbortError') return
    // Hat der Link bei schlechtem Netz zu lange gebraucht, will das iPhone fürs Teilen einen neuen Fingertipp
    if (name === 'NotAllowedError' && link) return void toast(de.invite.bereit, de.groups.invite, () => void shareLink(link).catch(() => {}))
    toast(navigator.onLine ? de.common.error : de.common.offline)
    return false
  }
}
