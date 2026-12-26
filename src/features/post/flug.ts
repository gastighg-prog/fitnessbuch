import { ruhig } from '../../lib/thema'
import { feiere } from './feier'

const px = (r: { left: number; top: number; width: number; height: number }, rund: string) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, borderRadius: rund })
const bild = () => new Promise<void>((r) => requestAnimationFrame(() => r()))

/** Das neue Foto fliegt aus der Kamera an seinen Platz in der Woche. */
export async function fliege(src: string, erstes: boolean): Promise<void> {
  const phone = document.getElementById('phone'), home = document.getElementById('home')
  if (!phone || !home || !phone.animate) return feiere()
  const f = document.createElement('img')
  f.className = 'flug'; f.src = src; f.alt = ''
  Object.assign(f.style, px({ left: 0, top: 0, width: phone.clientWidth, height: phone.clientHeight }, '0px'))
  phone.append(f)
  await bild(); await bild()
  // Woche ins Bild holen, damit man sieht, wo das Foto landet
  const film = home.querySelector<HTMLElement>('.film'), rahmen = document.getElementById('rahmen')
  if (film && rahmen) {
    const oben = film.getBoundingClientRect().bottom - home.getBoundingClientRect().top + home.scrollTop
    home.scrollTop = Math.max(0, oben - phone.clientHeight + 150)
    rahmen.style.visibility = 'hidden'
    const a = rahmen.getBoundingClientRect(), b = phone.getBoundingClientRect()
    await f.animate([{}, px({ left: a.left - b.left, top: a.top - b.top, width: a.width, height: a.height }, '9px')], { duration: ruhig() ? 1 : 760, easing: 'cubic-bezier(.5,0,.15,1)', fill: 'forwards' }).finished.catch(() => {})
    rahmen.style.visibility = ''
    rahmen.classList.add('plopp')
    if (erstes && !ruhig()) konfetti(phone, { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2 })
  }
  f.remove()
  feiere()
  setTimeout(() => home.scrollTo({ top: 0, behavior: ruhig() ? 'auto' : 'smooth' }), 900)
}

function konfetti(phone: HTMLElement, von: { x: number; y: number }) {
  for (let i = 0; i < 26; i++) {
    const k = document.createElement('i'), w = Math.random() * Math.PI * 2, s = 70 + Math.random() * 130
    k.className = 'konf'
    Object.assign(k.style, { left: `${von.x}px`, top: `${von.y}px`, background: ['#ff6a2b', '#f5f6f7', '#8d939b'][i % 3] })
    phone.append(k)
    k.animate([
      { transform: 'none', opacity: 1 },
      { transform: `translate(${Math.cos(w) * s}px,${Math.sin(w) * s - 60}px) rotate(${200 * Math.random()}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${Math.cos(w) * s * 1.2}px,${Math.sin(w) * s + 170}px) rotate(${500 * Math.random()}deg)`, opacity: 0 },
    ], { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => k.remove()
  }
}
