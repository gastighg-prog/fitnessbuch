import { de } from '../../i18n/de'

export function isIosBrowser(ua: string, standalone: boolean): boolean {
  return /iPhone|iPad|iPod/.test(ua) && !standalone
}

function detectStandalone(): boolean {
  return window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
}

export function InstallHint({ ua = navigator.userAgent, standalone = detectStandalone() }: { ua?: string; standalone?: boolean }) {
  if (!isIosBrowser(ua, standalone)) return null
  return (
    <section className="card" style={{ border: '1px solid var(--accent)' }}>
      <strong>{de.push.installTitle}</strong>
      <p className="muted" style={{ marginBottom: 0 }}>{de.push.installSteps}</p>
    </section>
  )
}
