import { de } from '../../i18n/de'

/** Fehler der Anmeldung in einem Satz, mit dem man etwas anfangen kann; Unbekanntes behält seinen Grund. */
export function errorText(err: { code?: string; name?: string; message?: string }): string {
  if (err.name === 'AuthRetryableFetchError') return de.common.offline
  const bekannt = de.login.fehler[err.code as keyof typeof de.login.fehler]
  if (bekannt) return bekannt
  return err.message ? `${de.common.error} (${err.message})` : de.common.error
}
