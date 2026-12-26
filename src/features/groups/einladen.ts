import { createInvite, shareLink } from '../../lib/queries/groups'
import { toast } from '../../ui/toast'
import { de } from '../../i18n/de'

/** Einladungslink erzeugen und teilen. */
export async function ladeEin(clubId: string, uid: string): Promise<void> {
  try {
    if ((await shareLink(await createInvite(clubId, uid))) === 'copied') toast(de.invite.copied)
  } catch (e) {
    // Teilen-Menü geschlossen ist kein Fehler
    if ((e as Error).name !== 'AbortError') toast(de.common.error)
  }
}
