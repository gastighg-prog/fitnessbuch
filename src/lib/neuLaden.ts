export const neuLaden = () => location.reload()

const KEY = 'proof.neugeladen'
/**
 * Nach einem Update gibt es die Dateien der alten Version nicht mehr. Öffnet eine noch offene App dann eine Seite zum ersten Mal,
 * lädt sie sich einmal neu und ist danach auf dem neuen Stand. Höchstens einmal pro Minute, damit sie nie im Kreis lädt.
 */
export function startNachUpdate(): void {
  window.addEventListener('vite:preloadError', () => {
    if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 60_000) return
    sessionStorage.setItem(KEY, String(Date.now()))
    neuLaden()
  })
}
