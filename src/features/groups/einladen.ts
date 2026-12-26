import { createInvite, shareLink } from '../../lib/queries/groups'
import { toast } from '../../ui/toast'
import { de } from '../../i18n/de'

/** Einladungslink erzeugen und teilen. Text = in die Zwischenablage kopiert, false = hat nicht geklappt (schon gemeldet). */
export async function ladeEin(clubId: string, uid: string): Promise<string | false | void> {
  try {
    if ((await shareLink(await createInvite(clubId, uid))) === 'copied') return de.invite.kopiert
  } catch (e) {
    // Teilen-Menü geschlossen ist kein Fehler
    if ((e as Error).name !== 'AbortError') { toast(de.common.error); return false }
  }
}
