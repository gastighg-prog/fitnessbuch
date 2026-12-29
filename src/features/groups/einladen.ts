import { createInvite, shareLink } from '../../lib/queries/groups'
import { toast } from '../../ui/toast'
import { de } from '../../i18n/de'

/** Teilen-Menü, sonst Zwischenablage. false: beides will einen neuen Fingertipp */
async function gib(link: string): Promise<'geteilt' | 'kopiert' | false> {
  try {
    return (await shareLink(link)) === 'copied' ? 'kopiert' : 'geteilt'
  } catch (e) {
    // Teilen-Menü geschlossen ist kein Fehler
    if ((e as Error).name === 'AbortError') return 'geteilt'
    return navigator.clipboard.writeText(link).then(() => 'kopiert' as const, () => false as const)
  }
}

/** Einladungslink erzeugen und teilen. Text = in die Zwischenablage kopiert, false = hat nicht geklappt (schon gemeldet). */
export async function ladeEin(clubId: string, uid: string): Promise<string | false | void> {
  let link: string
  try { link = await createInvite(clubId, uid) } catch { toast(navigator.onLine ? de.common.error : de.common.offline); return false }
  const r = await gib(link)
  if (r === 'kopiert') return de.invite.kopiert
  // Hat der Link bei schlechtem Netz zu lange gebraucht, will das iPhone fürs Teilen einen neuen Fingertipp
  if (!r) toast(de.invite.bereit, de.groups.invite, () => void gib(link).then((x) => { if (x !== 'geteilt') toast(x ? de.invite.copied : de.common.error) }))
}
