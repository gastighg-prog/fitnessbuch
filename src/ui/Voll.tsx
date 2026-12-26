import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ruhig } from '../lib/thema'
import { meldeSeite } from './wischen'
import { Linie } from './icons'
import { de } from '../i18n/de'

/** Zurück im Verlauf, oder zum Ziel, wenn die Seite direkt geöffnet wurde. */
export function useZurueck(ziel: string): () => void {
  const nav = useNavigate()
  return useCallback(() => {
    if (((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0) void nav(-1)
    else void nav(ziel, { replace: true })
  }, [nav, ziel])
}

const Schliessen = createContext<() => void>(() => {})
/** Schließt die ganze Seite mit Übergang. */
export const useSchliessen = () => useContext(Schliessen)

interface Props { id?: string; name: string; ziel: string; klasse?: string; seite?: string; wisch?: boolean; children: ReactNode }

/** Ganze Seite über den vier Bereichen: kommt von rechts und lässt sich nach rechts wegwischen. */
export function Voll({ id, name, ziel, klasse = 'seitlich einf', seite, wisch = true, children }: Props) {
  const el = useRef<HTMLDivElement>(null), [an, setAn] = useState(false), zurueck = useZurueck(ziel), geht = useRef(false)
  const zu = useCallback(() => {
    if (geht.current) return
    geht.current = true
    el.current?.classList.remove('on')
    setTimeout(zurueck, ruhig() || !el.current ? 0 : 280)
  }, [zurueck])
  useEffect(() => {
    const f = requestAnimationFrame(() => { setAn(true); if (!el.current?.contains(document.activeElement)) el.current?.focus({ preventScroll: true }) }) // wer schon tippt, behält den Fokus
    return () => cancelAnimationFrame(f)
  }, [])
  useEffect(() => meldeSeite(el.current!, wisch ? zurueck : null), [wisch, zurueck])
  useEffect(() => {
    const taste = (e: KeyboardEvent) => { if (e.key === 'Escape' && !e.defaultPrevented && el.current?.parentElement?.querySelector(':scope>.voll:last-of-type') === el.current) { e.preventDefault(); zu() } }
    document.addEventListener('keydown', taste)
    return () => document.removeEventListener('keydown', taste)
  }, [zu])
  return (
    <div className={`voll ${klasse}${an ? ' on' : ''}`} id={id} data-seite={seite} role="dialog" aria-label={name} ref={el} tabIndex={-1}>
      <Schliessen value={zu}>{children}</Schliessen>
    </div>
  )
}

/** Kopf einer ganzen Seite mit Pfeil zurück. */
export function Kopf({ titel }: { titel: string }) {
  const zu = useSchliessen()
  return <header><button className="rund" aria-label={de.common.back} onClick={zu}><Linie n="links" /></button><h1>{titel}</h1></header>
}
