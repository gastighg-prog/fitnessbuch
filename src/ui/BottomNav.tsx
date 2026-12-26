import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AccountIcon, CameraIcon, HomeIcon, Linie, PlanIcon, type LinieName } from './icons'
import { tippe, type Bereich } from './wischen'
import { de } from '../i18n/de'

export interface Kurzbefehl { icon: LinieName; text: string; tun: () => void }
interface Props { bereich: Bereich; club: ReactNode; kurz: Partial<Record<Bereich, () => Kurzbefehl[]>>; onNochmal: (b: Bereich) => void; verdeckt?: boolean }

const KNOEPFE: { v: Bereich; pfad: string; name: string; icon: ReactNode }[] = [
  { v: 'home', pfad: '/', name: de.nav.home, icon: <HomeIcon /> },
  { v: 'plan', pfad: '/plan', name: de.nav.plan, icon: <PlanIcon /> },
  { v: 'club', pfad: '/gruppen', name: de.nav.groups, icon: null },
  { v: 'konto', pfad: '/account', name: de.nav.account, icon: <AccountIcon /> },
]

/** Schwebende Leiste. Gedrückt halten öffnet Abkürzungen. */
export function BottomNav({ bereich, club, kurz, onNochmal, verdeckt }: Props) {
  const nav = useRef<HTMLElement>(null), mark = useRef<HTMLSpanElement>(null), navigate = useNavigate()
  const [liste, setListe] = useState<Kurzbefehl[] | null>(null), [offen, setOffen] = useState(false), uhr = useRef(0)

  useLayoutEffect(() => {
    const stell = () => { const b = nav.current?.querySelector<HTMLElement>(`[data-v=${bereich}]`); if (b && mark.current) mark.current.style.transform = `translateX(${b.offsetLeft - 7}px)` }
    stell()
    addEventListener('resize', stell)
    return () => removeEventListener('resize', stell)
  }, [bereich])
  useEffect(() => {
    if (!offen) return
    const zu = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); setOffen(false) } }
    document.addEventListener('keydown', zu)
    return () => document.removeEventListener('keydown', zu)
  }, [offen])

  function halten(v: Bereich) {
    clearTimeout(uhr.current)
    uhr.current = window.setTimeout(() => {
      const l = kurz[v]?.() ?? []
      if (!l.length) return
      setListe(l); setOffen(true)
      nav.current?.classList.remove('klein')
      nav.current?.dispatchEvent(new Event('langgedrueckt', { bubbles: true }))
      navigator.vibrate?.(12)
    }, 420)
  }
  const los = () => clearTimeout(uhr.current)

  const knopf = ({ v, pfad, name, icon }: (typeof KNOEPFE)[number]) => (
    <Link key={v} to={pfad} data-v={v} aria-label={name} aria-current={v === bereich ? 'page' : undefined} draggable={false}
      onClick={(e) => { tippe(e.currentTarget); if (v === bereich) onNochmal(v) }}
      onPointerDown={() => halten(v)} onPointerUp={los} onPointerCancel={los} onPointerLeave={los} onContextMenu={(e) => e.preventDefault()}>
      {v === 'club' ? club : icon}
    </Link>
  )
  return (
    <>
      <nav className="nav" id="nav" aria-label={de.nav.menu} ref={nav} inert={verdeckt}>
        <span className="mark" ref={mark} />
        {KNOEPFE.slice(0, 2).map(knopf)}
        <Link to="/post" className="cam" aria-label={de.nav.post} draggable={false} onClick={(e) => { e.preventDefault(); tippe(e.currentTarget); void navigate('/post') }}><CameraIcon /></Link>
        {KNOEPFE.slice(2).map(knopf)}
        <div className={`navm${offen ? ' on' : ''}`} role="menu" inert={!offen}>
          {liste?.map((k) => <button key={k.text} role="menuitem" onClick={() => { setOffen(false); k.tun() }}><Linie n={k.icon} />{k.text}</button>)}
        </div>
      </nav>
      <div className={`navg${offen ? ' on' : ''}`} onClick={() => setOffen(false)} />
    </>
  )
}
