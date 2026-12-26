// Zeichnet das Logo (die Scheibe zwinkert, drei Striche für den Klick) und legt alle Symbole in public/ ab: node scripts/logo.mjs
// HTML statt SVG, weil Metall und Glas Kegelverläufe und Unschärfe brauchen. Browser wie bei den Tests: CHROME_PATH.
import { starte } from '../e2e/hilfe.mjs'

const R = 42, L = 30, VERSATZ = 5 // Radius der Scheibe und der Linse, Versatz nach links unten; alles in Prozent der Kante
const css = `
*{position:absolute;box-sizing:border-box}html,body{position:static;margin:0;background:none}
.logo{overflow:hidden;width:calc(100*var(--u));height:calc(100*var(--u));background:radial-gradient(120% 110% at 28% 12%,#ffa06b 0,#ff7a3d 30%,#ff6526 58%,#ee4a0c 100%)}
.alles,.feld,svg{inset:0;width:100%;height:100%}.feld{translate:calc(-${VERSATZ}*var(--u)) calc(${VERSATZ}*var(--u))}
.hof,.schatten,.kreis{left:50%;top:50%;translate:-50% -50%;border-radius:50%}
.hof{width:calc(${2.5 * R}*var(--u));height:calc(${2.5 * R}*var(--u));background:radial-gradient(closest-side,#ffd9b866 60%,#ffd9b800)}
.schatten{width:calc(${1.96 * R}*var(--u));height:calc(${1.96 * R}*var(--u));translate:-50% calc(-50% + 4.6*var(--u));background:#7a1c00;opacity:.62;filter:blur(calc(3.6*var(--u)))}
.platte{width:calc(${2 * R}*var(--u));height:calc(${2 * R}*var(--u));background:radial-gradient(circle at 32% 20%,#50535a 0,#2c2e33 26%,#1a1b1e 55%,#0e0f11 100%);box-shadow:inset 0 calc(.7*var(--u)) calc(.9*var(--u)) #ffffff5c,inset 0 calc(-1.3*var(--u)) calc(1.8*var(--u)) #000000b0}
.platte::before{content:"";position:absolute;inset:0;border-radius:50%;background:conic-gradient(from 18deg,#fff0 0,#ffffff2e 26deg,#fff0 58deg,#fff0 146deg,#ffffff1c 176deg,#fff0 214deg,#fff0 262deg,#ffffff24 296deg,#fff0 332deg);mask:radial-gradient(closest-side,#0000 62%,#000 66%,#000 93%,#0000 97%)}
.rille{width:calc(${1.79 * R}*var(--u));height:calc(${1.79 * R}*var(--u));border:calc(.55*var(--u)) solid #0a0b0c;box-shadow:0 calc(.28*var(--u)) 0 #ffffff33,inset 0 calc(.28*var(--u)) 0 #ffffff14}
.ring{width:calc(${2 * L + 5.4}*var(--u));height:calc(${2 * L + 5.4}*var(--u));background:conic-gradient(from 300deg,#fff 0,#f2f4f7 28deg,#9aa1ab 74deg,#5f656e 118deg,#c9ced6 160deg,#fff 196deg,#aab0ba 236deg,#6d737d 280deg,#dfe3e8 326deg,#fff 360deg);box-shadow:0 calc(.9*var(--u)) calc(1.6*var(--u)) #000c,inset 0 0 calc(.5*var(--u)) #fff8}
.fassung{width:calc(${2 * L + 1.5}*var(--u));height:calc(${2 * L + 1.5}*var(--u));background:#050607}
.linse{width:calc(${2 * L}*var(--u));height:calc(${2 * L}*var(--u));overflow:hidden;background:radial-gradient(circle at 33% 22%,#6f9ae6 0,#33589f 17%,#172a55 40%,#0a1127 66%,#05070f 100%);box-shadow:inset 0 calc(-2*var(--u)) calc(4*var(--u)) #ff6a2b5c,inset 0 calc(1.4*var(--u)) calc(3*var(--u)) #000a}
.linse::before,.linse::after{content:"";position:absolute;inset:0;border-radius:50%}
.linse::before{background:radial-gradient(circle,#ffffffb8 0,#ffffff52 100%);mask:radial-gradient(circle at 63% 68%,#0000 0 62.5%,#000 66%);opacity:.62;filter:blur(calc(.3*var(--u)));scale:.93}
.linse::after{background:#ff9a63;mask:radial-gradient(circle at 40% 36%,#0000 0 68%,#000 74%);opacity:.55;filter:blur(calc(.55*var(--u)));scale:.95}
.gesicht{filter:drop-shadow(0 calc(.5*var(--u)) calc(.7*var(--u)) #0009)}`
const links = 50 - L * 0.35, rechts = 50 + L * 0.37, hoehe = 50 - L * 0.12
const gesicht = (farbe) => `<ellipse cx="${links}" cy="${hoehe}" rx="${L * 0.165}" ry="${L * 0.285}" fill="${farbe}" stroke="none"/><path d="M${rechts - L * 0.23} ${hoehe + L * 0.07}q${L * 0.23} ${-L * 0.3} ${L * 0.46} 0" stroke-width="${L * 0.125}"/><path d="M${50 - L * 0.25} ${50 + L * 0.35}q${L * 0.25} ${L * 0.27} ${L * 0.5} 0" stroke-width="${L * 0.12}"/>`
const klick = 'M71.4 11.6 73 5.4M80.6 19.4 87.4 12.6M88.4 28.6 94.6 27'
/** groesse < 1 lässt Rand für Handys, die das Symbol rund ausschneiden */
const logo = (px, groesse) => `<style>${css}</style><div class="logo" style="--u:${px / 100}px"><div class="alles" style="scale:${groesse}">
  <div class="feld"><i class="hof"></i><i class="schatten"></i><i class="kreis platte"></i><i class="kreis rille"></i><i class="kreis ring"></i><i class="kreis fassung"></i><i class="kreis linse"></i>
    <svg class="gesicht" viewBox="0 0 100 100"><defs><linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#dfe6f2"/></linearGradient></defs><g fill="none" stroke="#fff" stroke-linecap="round">${gesicht('url(#w)')}</g></svg></div>
  <svg viewBox="0 0 100 100"><path d="${klick}" stroke="#fff" stroke-width="4.6" stroke-linecap="round" style="filter:drop-shadow(0 .5px .6px #a8330099)"/></svg></div></div>`
/** Android zeigt neben der Uhr nur Weiß und Durchsichtig: eine Scheibe, aus der das Gesicht ausgeschnitten ist */
const zeichen = (px) => `<style>${css}</style><div style="width:${px}px;height:${px}px"><svg viewBox="0 0 100 100"><mask id="m"><rect width="100" height="100" fill="#fff"/><g fill="none" stroke="#000" stroke-linecap="round" transform="translate(50 50) scale(1.35) translate(-50 -50)">${gesicht('#000')}</g></mask><circle cx="50" cy="50" r="48" fill="#fff" mask="url(#m)"/></svg></div>`

const { browser } = await starte(), seite = await (await browser.newContext()).newPage()
for (const [datei, px, html] of [['icons/proof-192.png', 192, logo(192, 1)], ['icons/proof-512.png', 512, logo(512, 1)], ['icons/proof-rund-512.png', 512, logo(512, 0.74)], ['icons/proof-32.png', 32, logo(32, 1)], ['icons/zeichen-96.png', 96, zeichen(96)], ['apple-touch-icon.png', 180, logo(180, 1)]]) {
  await seite.setViewportSize({ width: px, height: px })
  await seite.setContent(html)
  await seite.screenshot({ path: `public/${datei}`, omitBackground: true })
}
await browser.close()
