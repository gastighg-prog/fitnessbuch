import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react'

/** Die Hantelscheibe mit Gesicht. id macht Verläufe und Bögen eindeutig, wenn mehrere auf der Seite sind. */
export function figurHtml(id: string): string {
  return `<div class="figur"><div class="plate"><svg class="spin" viewBox="0 0 260 260"><defs><radialGradient id="${id}g"><stop offset=".3" stop-color="#1b1b1e"/><stop offset=".62" stop-color="#2a2a2e"/><stop offset=".86" stop-color="#1c1c1f"/><stop offset="1" stop-color="#101012"/></radialGradient><path id="${id}o" d="M44 130a86 86 0 0 1 172 0"/><path id="${id}u" d="M28 130a102 102 0 0 0 204 0"/></defs><circle cx="130" cy="130" r="129" fill="url(#${id}g)"/><circle cx="130" cy="130" r="119" fill="none" stroke="#8d939b" stroke-width="3"/><g fill="#f4f5f6" font-family="Plus Jakarta Sans Variable,sans-serif" font-weight="800" text-anchor="middle"><text font-size="27" letter-spacing="3"><textPath href="#${id}o" startOffset="50%">PROOF</textPath></text><text font-size="20" letter-spacing="2"><textPath href="#${id}u" startOffset="50%">20 KG</textPath></text></g><circle cx="35" cy="130" r="4" fill="#ff6a2b"/><circle cx="225" cy="130" r="4" fill="#ff6a2b"/></svg><div class="sheen"></div><div class="lens"><div class="barrel"><svg viewBox="0 0 120 120"><defs><path id="${id}r" d="M60 109a49 49 0 1 1 .1 0"/></defs><text font-family="Plus Jakarta Sans Variable,sans-serif" font-weight="700" font-size="8" letter-spacing="1.1" fill="#c4c8cd"><textPath href="#${id}r" startOffset="50%" text-anchor="middle">PROOF 35 mm 1:1.8</textPath></text><circle cx="60" cy="110" r="2" fill="#ff6a2b"/></svg><div class="glass"><div class="face"><i class="eye"></i><i class="eye"></i><i class="mouth"></i></div></div></div></div></div></div>`
}

export type Laune = '' | 'schlaf' | 'froh' | 'jubel'

/** Drehtempo der Scheibe weich ändern, statt zu springen. */
export function tempo(fig: Element | null, ziel: number, ab?: number) {
  const an = fig?.querySelector('.spin')?.getAnimations?.()[0]
  if (!an) return
  let v = ab ?? an.playbackRate
  const lauf = () => {
    v += (ziel - v) * 0.07
    if (Math.abs(ziel - v) < 0.02) v = ziel
    an.playbackRate = v
    if (v !== ziel && fig?.isConnected) requestAnimationFrame(lauf)
  }
  lauf()
}

export function Figur({ groesse, laune = '' }: { groesse: number; laune?: Laune }) {
  const id = 'f' + useId().replace(/\W/g, '')
  const html = useMemo(() => ({ __html: figurHtml(id) }), [id])
  const box = useRef<HTMLDivElement>(null)
  // Winkel beim ersten Zeichnen merken, damit neue Figuren dort weiterdrehen, wo die alten waren
  const [t] = useState(() => `${-((performance.now() / 1000) % 26).toFixed(2)}s`)
  useEffect(() => { if (laune === 'jubel') tempo(box.current, 1, 26) }, [laune])
  return (
    <div ref={box} className={`fig ${laune}`} aria-hidden="true" dangerouslySetInnerHTML={html}
      style={{ '--g': `${groesse}px`, '--k': groesse / 260, '--t': t } as CSSProperties} />
  )
}
