import { useEffect, useRef, useState } from 'react'
import type { Kurzbefehl } from './BottomNav'
import { Linie } from './icons'
import { de } from '../i18n/de'

/** Plus-Knopf, der sich zum Menü öffnet und dabei zum Kreuz wird. */
export function PlusMenue({ befehle }: { befehle: Kurzbefehl[] }) {
  const [offen, setOffen] = useState(false), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!offen) return
    box.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus({ preventScroll: true })
    const taste = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); setOffen(false); box.current?.querySelector('button')?.focus() } }
    const daneben = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOffen(false) }
    document.addEventListener('keydown', taste); document.addEventListener('pointerdown', daneben)
    return () => { document.removeEventListener('keydown', taste); document.removeEventListener('pointerdown', daneben) }
  }, [offen])
  return (
    <div className={`plusm${offen ? ' on' : ''}`} ref={box}>
      <button className="rund" aria-label={offen ? de.header.zu : de.header.neu} aria-haspopup="menu" aria-expanded={offen} onClick={() => setOffen(!offen)}><Linie n="plus" /></button>
      <div role="menu" aria-label={de.header.neu} inert={!offen}>
        {befehle.map((b, i) => <button key={b.text} role="menuitem" style={{ '--i': i } as React.CSSProperties} onClick={() => { setOffen(false); b.tun() }}><Linie n={b.icon} />{b.text}</button>)}
      </div>
    </div>
  )
}
