import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { kleinPfad, usePhotoUrl } from '../../lib/queries/book'
import { STEMPEL, useStempel, useStemple } from '../../lib/queries/stempel'
import { ruhig } from '../../lib/thema'
import { useSession } from '../auth/useSession'
import { meldeFoto } from '../../ui/wischen'
import { Linie } from '../../ui/icons'
import { toast } from '../../ui/toast'
import { StempelAuf } from './Bild'
import type { Post } from '../../../shared/domain/types.ts'
import { TIME_ZONE } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

interface Ziel { post: Post; wer: string; was: string; kachel: HTMLElement | null }
let ziel: Ziel | null = null
const hoerer = new Set<() => void>()
const setze = (z: Ziel | null) => { ziel = z; hoerer.forEach((h) => h()) }
/** Foto groß zeigen; es wächst aus der Kachel. */
export function zeigFoto(post: Post, wer: string, was: string, quelle: Element | null) {
  setze({ post, wer, was, kachel: quelle?.querySelector('img') ?? null })
}

export const wann = (iso: string) => de.common.uhr(new Date(iso).toLocaleString(de.common.gebiet, { timeZone: TIME_ZONE, weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }))
const KURVE = 'cubic-bezier(.32,.72,0,1)'
const rahmen = (r: { left: number; top: number; width: number; height: number }, rund: string) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: rund })

export function FotoEbene() {
  const z = useSyncExternalStore((h) => { hoerer.add(h); return () => { hoerer.delete(h) } }, () => ziel)
  return z && <Gross key={z.post.id} {...z} />
}

function Gross({ post, wer, was, kachel }: Ziel) {
  const uid = useSession().user?.id ?? '', box = useRef<HTMLDivElement>(null), bild = useRef<HTMLImageElement>(null), vorher = useRef(document.activeElement as HTMLElement | null)
  const scharf = usePhotoUrl(post.backPath), vorschau = usePhotoUrl(kleinPfad(post.backPath)), hinten = scharf.data ? scharf : vorschau, vorne = usePhotoUrl(post.frontPath), [getauscht, setGetauscht] = useState(false), [neu, setNeu] = useState(false)
  const [an, setAn] = useState(false), geht = useRef(false)
  const meiner = useStempel().data?.find((s) => s.postId === post.id && s.userId === uid)?.kind, stemple = useStemple(uid)
  const fremd = post.userId !== uid

  const platz = useCallback((e: Element) => {
    const a = e.getBoundingClientRect(), b = box.current!.getBoundingClientRect()
    return { left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height }
  }, [])
  const voll = () => ({ left: 0, top: 0, width: box.current!.clientWidth, height: box.current!.clientHeight })

  const zu = useCallback(async () => {
    if (geht.current) return
    geht.current = true
    const i = bild.current, el = box.current!
    el.querySelectorAll<HTMLElement>('.grund,.info,.rund,.stp,.selfie').forEach((e) => { e.style.transition = 'opacity .2s'; e.style.opacity = '0' })
    if (i?.animate && kachel?.isConnected) {
      const ab = i.style.transform ? platz(i) : voll()
      i.style.transform = ''
      await i.animate([rahmen(ab, '0px'), rahmen(platz(kachel), getComputedStyle(kachel.parentElement!).borderRadius)], { duration: ruhig() ? 1 : 320, easing: KURVE, fill: 'forwards' }).finished.catch(() => {})
      kachel.style.visibility = ''
    }
    setze(null)
    vorher.current?.focus?.({ preventScroll: true })
  }, [kachel, platz])

  useLayoutEffect(() => {
    const i = bild.current
    if (i && kachel && i.animate) {
      const r = platz(kachel)
      kachel.style.visibility = 'hidden'
      i.animate([rahmen(r, getComputedStyle(kachel.parentElement!).borderRadius), rahmen(voll(), '0px')], { duration: ruhig() ? 1 : 420, easing: KURVE })
    }
    const f = requestAnimationFrame(() => { setAn(true); box.current?.querySelector<HTMLElement>('.rund')?.focus({ preventScroll: true }) })
    return () => { cancelAnimationFrame(f); if (kachel) kachel.style.visibility = '' }
  }, [kachel, platz])

  useEffect(() => {
    const taste = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); void zu() } }
    document.addEventListener('keydown', taste, true)
    // wegziehen in jede Richtung
    meldeFoto(() => {
      const i = bild.current!, el = box.current!, grund = el.querySelector<HTMLElement>('.grund')!, rest = el.querySelectorAll<HTMLElement>('.info,.stp,.selfie,.rund')
      return {
        zieh(d, y) {
          const w = Math.hypot(d, y)
          i.style.transform = `translate(${d}px,${y}px) scale(${Math.max(0.62, 1 - w / 900)})`
          grund.style.transition = 'none'; grund.style.opacity = String(Math.max(0, 1 - w / 420))
          rest.forEach((e) => { e.style.transition = 'none'; e.style.opacity = String(Math.max(0, 1 - w / 120)) })
        },
        los(d, v, y) {
          if (Math.hypot(d, y) > 90 || Math.abs(v) > 0.5) { void zu(); return }
          i.animate([{ transform: i.style.transform }, { transform: 'none' }], { duration: ruhig() ? 1 : 260, easing: KURVE })
          i.style.transform = ''; grund.style.transition = ''; grund.style.opacity = ''
          rest.forEach((e) => { e.style.transition = ''; e.style.opacity = '' })
        },
      }
    })
    return () => { document.removeEventListener('keydown', taste, true); meldeFoto(null) }
  }, [zu])

  const gross = getauscht && vorne.data ? vorne.data : hinten.data, klein = getauscht ? hinten.data : vorne.data
  return (
    <div className={`voll${an ? ' on' : ''}`} id="foto" role="dialog" aria-modal="true" aria-label={de.foto.titel} ref={box}>
      <div className="grund" />
      {gross && <img ref={bild} src={gross} alt={`${wer}: ${was}`} className="gross" onClick={() => void zu()} />}
      <div className="info">
        <strong>{wer}</strong><span>{was}, {wann(post.createdAt)}</span>
        {post.caption && <p>{post.caption}</p>}
        {fremd && (
          <div className="stwahl an" role="group" aria-label={de.stempel.wahl}>
            {STEMPEL.map((k) => (
              <button key={k} className={neu && meiner === k ? 'platzt' : undefined} aria-pressed={meiner === k} onClick={() => {
                const weg = meiner === k
                setNeu(!weg)
                if (!weg) navigator.vibrate?.(18)
                void stemple(post.id, weg ? null : k).catch(() => toast(de.common.error))
              }}>{de.stempel[k]}</button>
            ))}
          </div>
        )}
      </div>
      <StempelAuf postId={post.id} neuVon={neu ? uid : null} />
      {klein && <button className="selfie" aria-label={de.foto.tauschen} onClick={() => setGetauscht(!getauscht)}><img src={klein} alt="" /></button>}
      <button className="rund" aria-label={de.foto.schliessen} onClick={() => void zu()}><Linie n="zu" /></button>
    </div>
  )
}
