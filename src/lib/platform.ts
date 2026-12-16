/** true, wenn die App vom Home-Bildschirm gestartet wurde (installierte Web-App). */
export function isStandalone(): boolean {
  const nav = window.navigator as Navigator & { standalone?: boolean }
  if (nav.standalone) return true
  return typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches
}
