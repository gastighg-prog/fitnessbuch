import { useEffect, type RefObject } from 'react'

/** Tastatur offen: die Fläche endet über ihr, sonst liegt das Eingabefeld darunter. Die Klasse macht Seiten kompakter (app.css). */
export function useTastatur(flaeche: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const stell = () => {
      const el = flaeche.current
      if (!el) return
      const tippt = /^(INPUT|TEXTAREA)$/.test(document.activeElement?.tagName ?? '') && innerHeight - vv.height > 120
      el.classList.toggle('tastatur', tippt)
      el.style.height = tippt ? `${vv.height}px` : ''
      if (tippt) window.scrollTo(0, 0)
    }
    vv.addEventListener('resize', stell)
    return () => vv.removeEventListener('resize', stell)
  }, [flaeche])
}
