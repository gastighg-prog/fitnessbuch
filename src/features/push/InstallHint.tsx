import { de } from '../../i18n/de'
import { isStandalone } from '../../lib/platform'

export function isIosBrowser(ua: string, standalone: boolean): boolean {
  return /iPhone|iPad|iPod/.test(ua) && !standalone
}

export function InstallHint({ ua = navigator.userAgent, standalone = isStandalone() }: { ua?: string; standalone?: boolean }) {
  if (!isIosBrowser(ua, standalone)) return null
  return <section className="hinweis"><strong>{de.push.installTitle}</strong><p>{de.push.installSteps}</p></section>
}
