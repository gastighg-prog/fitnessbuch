import { de } from '../../i18n/de'

/** So viele Zeichen fehlen noch; nur Leerzeichen zählen nicht. Sonst bleibt das Passwort genau so, wie es getippt ist. */
export const fehltAmPasswort = (p: string) => (p.trim() ? Math.max(0, 8 - p.length) : 8)

/** Fehler der Anmeldung in einem Satz, mit dem man etwas anfangen kann; Unbekanntes behält seinen Grund. */
export function errorText(err: { code?: string; name?: string; status?: number; message?: string }): string {
  // Supabase nennt auch eigene Serverfehler so, nur ohne Status war wirklich kein Netz da
  if (err.name === 'AuthRetryableFetchError' && !err.status) return de.common.offline
  if (/sending .*email/i.test(err.message ?? '')) return de.login.mailFehlt
  const bekannt = de.login.fehler[err.code as keyof typeof de.login.fehler]
  if (bekannt) return bekannt
  return err.message ? `${de.common.error} (${err.message})` : de.common.error
}
