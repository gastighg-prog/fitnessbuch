import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ziehZu } from './ziehen'
import { de } from '../i18n/de'

/** Blatt von unten, lässt sich nach unten wegziehen. Liegt über der Leiste, mit `hoch` auch über ganzen Seiten. */
export function Blatt({ offen, onZu, children, titel, hoch }: { offen: boolean; onZu: () => void; children: ReactNode; titel: string; hoch?: boolean }) {
  const [da, setDa] = useState(offen)
  const [an, setAn] = useState(false)
  const bogen = useRef<HTMLDivElement>(null)
  // beim Zufahren bleibt der letzte Inhalt stehen
  const inhalt = useRef(children)
  if (offen) inhalt.current = children

  useEffect(() => {
    if (!offen) { setAn(false); const t = setTimeout(() => setDa(false), 330); return () => clearTimeout(t) }
    setDa(true)
    const vorher = document.activeElement as HTMLElement | null
    const f = requestAnimationFrame(() => { setAn(true); if (!bogen.current?.contains(document.activeElement)) bogen.current?.focus({ preventScroll: true }) })
    return () => { cancelAnimationFrame(f); if (vorher?.isConnected) vorher.focus({ preventScroll: true }) }
  }, [offen])
  useEffect(() => {
    if (!offen) return
    const zu = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onZu() } }
    document.addEventListener('keydown', zu, true)
    return () => document.removeEventListener('keydown', zu, true)
  }, [offen, onZu])
  const zu = useRef(onZu)
  zu.current = onZu
  useEffect(() => { const b = bogen.current; if (offen && da && b) return ziehZu(b, b.previousElementSibling as HTMLElement, () => zu.current()) }, [offen, da])

  if (!da && !offen) return null
  return createPortal(
    <div className={`blatt${an && offen ? ' on' : ''}${hoch ? ' hoch' : ''}`} role="dialog" aria-modal="true" aria-label={titel} inert={!offen}>
      <button className="grund" aria-label={de.book.close} tabIndex={-1} onClick={onZu} />
      <div className="bogen" ref={bogen} tabIndex={-1}>{offen ? children : inhalt.current}</div>
    </div>,
    document.getElementById('phone') ?? document.body,
  )
}
