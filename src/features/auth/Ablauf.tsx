import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { EVENT_NAMEN, passend, pruefe, REZEPT, tageBis } from '../../../shared/training/event.ts'
import { AUSWAHL, EXTRAS, FESTER_SPORT, genugZeit, hinweis } from '../../../shared/training/planer.ts'
import type { Einheit } from '../../../shared/training/plan.ts'
import type { Fest } from '../../../shared/training/typen.ts'
import { ruhig } from '../../lib/thema'
import { today } from '../../lib/today'
import { ErklaerungKnopf, RegelnKnopf } from '../../ui/Erklaerung'
import { figurHtml } from '../../ui/Figur'
import { Knopf, wackle } from '../../ui/Knopf'
import { Rad, ZEIT_RAD, type RadArt } from '../../ui/Rad'
import { SprachWahl } from '../../ui/SprachWahl'
import { toast } from '../../ui/toast'
import { alsVorlieben, alterPruefen, eventAus, hatTage, jahreAlt, merkeAntworten, merkeCode, mitAusdauer, planAus, vergissCode, wartetAufCode, type Antworten } from './antworten'
import { dauer } from '../plan/texte'
import { fehltAmPasswort } from './fehler'
import { EventGenauer, EventKann, EventWahl, EventWann, ZielWahl } from './ZielFragen'
import { AppleIcon, EyeIcon, GoogleIcon } from './icons'
import { de } from '../../i18n/de'
import { datum, wort } from '../../i18n/sprache'

type Seite = 'holen' | 'start' | 'name' | 'bday' | 'ziel' | 'event' | 'genauer' | 'wann' | 'kann' | 'fest' | 'ort' | 'fav' | 'extra' | 'days' | 'konto' | 'mail' | 'pass' | 'code' | 'fertig'
export type Weg = 'apple' | 'google'
export interface Konto {
  apple: boolean
  /** zurück von Google oder Apple, ohne dass es geklappt hat */
  fehler?: string
  /** zuerst zeigen, wie die App auf den Home-Bildschirm kommt */
  holen?: boolean
  /** Einladungslink, der dabei nicht verloren gehen darf */
  einladung?: string
  mitAnbieter: (weg: Weg) => Promise<string | null>
  /** Fehlertext oder null; bei "gibt es schon" wechselt der Ablauf zur Anmeldung, bei "code" fragt er nach dem Code aus der Mail */
  mitMail: (art: 'anmelden' | 'neu', email: string, passwort: string) => Promise<{ text: string; gibtEs?: boolean; code?: boolean } | null>
  mitCode: (email: string, code: string, passwort: string, neuesPasswort: boolean) => Promise<string | null>
  neuerCode: (email: string) => Promise<string | null>
  /** schickt den Link für ein neues Passwort per Mail */
  vergessen: (email: string) => Promise<string | null>
}
interface Props {
  start: Antworten
  /** Fragen, die gestellt werden; ohne Konto kommt am Ende die Anmeldung */
  fragen: ('name' | 'bday' | 'plan')[]
  konto?: Konto
  /** letzter Knopf und was er tut */
  fertigText: string
  onFertig: (a: Antworten, plan: Einheit[]) => Promise<void>
  /** oben rechts oder Pfeil am Anfang: überspringen, schließen */
  raus?: { text: string; tun: () => void }
  alterPlan?: Einheit[]
}

const t = de.anmeldung
const ORTE = ['studio', 'cali', 'beides', 'ohne'] as const
const SEIT: Record<'monate' | 'jahre', RadArt> = {
  monate: { min: 1, max: 11, px: 30, marken: { 1: '1', 3: '3', 6: '6', 9: '9', 11: '11' }, name: t.monate, zahl: (v) => v, wort: (v) => (v > 1 ? t.monate : t.monat), text: (v) => `${v} ${v > 1 ? t.monate : t.monat}` },
  jahre: { min: 1, max: 20, px: 20, marken: { 1: '1', 5: '5', 10: '10', 15: '15', 20: '20+' }, name: t.jahre, zahl: (v) => (v > 19 ? '20+' : v), wort: (v) => (v > 1 ? t.jahre : t.jahr), text: (v) => (v > 19 ? `20+ ${t.jahre}` : `${v} ${v > 1 ? t.jahre : t.jahr}`) },
}
const ZULETZT = 'proof.zuletzt'
/** So lange lässt Supabase zwischen zwei Mails an dieselbe Adresse warten */
const PAUSE = 60
/** Ziffern im Code; muss zu „Email OTP Length“ bei Supabase passen */
const STELLEN = 6

// Scheibe mit Blende und Blitz: beim Fertigwerden macht sie ein Foto
const LAMELLEN = Array.from({ length: 7 }, (_, i) => `<g transform="rotate(${(i * 360) / 7})"><g clip-path="url(#keil)"><rect class="lam" x="0" y="-70" width="140" height="140"/></g><path d="M0 0Q20 -2 41 -20" fill="none"/></g>`).join('')
const SCHEIBE = figurHtml('anm').replace(/^<div class="figur"><div class="plate">|<\/div><\/div>$/g, '')
  .replace('<div class="face">', `<svg viewBox="-41 -41 82 82" style="position:absolute;inset:0;width:100%;height:100%"><defs><clipPath id="keil"><path d="M0 0 140 -67.4V67.4z"/></clipPath></defs><g id="iris">${LAMELLEN}</g></svg><div class="face">`)
const PLATTE = { __html: `<div class="halo"></div><div class="halo"></div>${SCHEIBE}<div class="flash"></div>` }

function typVon(a: Antworten): string {
  if (a.ziel === 'event') return t.typ.event
  const tage = [...a.days, ...a.fest.map((f) => f.d)], sport = [...a.extra, ...a.fest.map((f) => f.name)]
  if (tage.every((d) => d > 4)) return t.typ.wochenende
  if (tage.length > 5) return t.typ.taeglich
  if (a.mode === 'ohne') return sport.every((x) => x === 'Schwimmen') ? t.typ.wasser : t.typ.ausdauer
  if (a.extra.length > 1 || a.fest.length || a.mode === 'beides') return t.typ.vielseitig
  return a.mode === 'cali' ? t.typ.cali : t.typ.studio
}

/** Eine Frage pro Bildschirm, begleitet von der Hantelscheibe; am Ende steht der Wochenplan. */
export function Ablauf({ start, fragen, konto, fertigText, onFertig, raus, alterPlan }: Props) {
  const [a, setA] = useState(start), [bday, setBday] = useState(['', '', '']), [gesendet, setGesendet] = useState(() => (konto && !konto.fehler ? wartetAufCode() : null)), [email, setEmail] = useState(gesendet?.mail ?? ''), [code, setCode] = useState(''), [passwort, setPasswort] = useState(''), [zeigen, setZeigen] = useState(false)
  // Alle Fragen schon beantwortet, aber noch kein Konto: gleich dort weitermachen, statt von vorn zu fragen
  const bekannt = !!konto && start.alt && !!start.name && !!start.ziel && !!start.mode && hatTage(start)
  const [login, setLogin] = useState((!!konto?.fehler && !bekannt) || !!gesendet?.neu), [fehler, setFehler] = useState(konto?.fehler ?? ''), [busy, setBusy] = useState(false), [bei, setBei] = useState<Weg | null>(null), [kopiert, setKopiert] = useState(false)
  // Sport, dessen Tage gerade gewählt werden
  const [sport, setSport] = useState<Pick<Fest, 'name' | 'min'> | null>(null)
  const ohne = a.mode === 'ohne', wettkampf = a.ziel === 'event', ausdauer = mitAusdauer(a), genauer = a.event === 'sport' || a.event === 'eigen'
  const schritte = useMemo<Seite[]>(() => [
    ...(fragen.includes('name') ? ['name' as const] : []), ...(fragen.includes('bday') ? ['bday' as const] : []),
    ...(fragen.includes('plan') ? ['ziel' as const, ...(wettkampf ? ['event' as const, ...(genauer ? ['genauer' as const] : []), 'wann' as const, ...(ausdauer ? ['kann' as const] : [])] : []), 'fest' as const, 'ort' as const, ...(wettkampf ? [] : [...(ohne ? [] : ['fav' as const]), 'extra' as const]), 'days' as const] : []), ...(konto ? ['konto' as const] : []),
  ], [fragen, ohne, konto, wettkampf, ausdauer, genauer])
  const [s, setS] = useState<Seite>(!konto ? schritte[0] ?? 'fertig' : gesendet ? 'code' : bekannt || konto.fehler ? 'konto' : konto.holen ? 'holen' : 'start')
  const verlauf = useRef<Seite[]>([...(bekannt ? ['start' as const, ...schritte.slice(0, -1)] : konto?.fehler || gesendet ? ['start' as const] : []), ...(gesendet ? ['konto' as const, 'mail' as const, ...(gesendet.neu ? ['pass' as const] : [])] : [])]), nurLogin = useRef(login)
  const box = useRef<HTMLDivElement>(null), scheibe = useRef<HTMLDivElement>(null), nummer = useRef<HTMLDivElement>(null), dreh = useRef({ ang: -8, vel: 300 }), davor = useRef<Seite | null>(null)
  const alter = alterPruefen(bday), jung = s === 'bday' && alter === 'jung'
  const v = useMemo(() => alsVorlieben(a), [a]), plan = useMemo(() => (s === 'fertig' ? planAus({ ...v, fest: a.fest }, alterPlan) : []), [s, v, a.fest, alterPlan])
  const aendere = (teil: Partial<Antworten>) => setA((x) => ({ ...x, ...teil }))
  // anderer Tag oder andere Ausdauer: der Weg zum Event fängt heute neu an, ein neuer Name ändert daran nichts
  const neuesEvent = (teil: Partial<Antworten>) => aendere('eventName' in teil ? teil : { ...teil, seit0: '' })
  useEffect(() => { if (konto) merkeAntworten(a) }, [a, konto])

  const bereit: Record<Seite, boolean> = {
    holen: true, start: true, name: !!a.name.trim(), bday: alter === 'ok' || (a.alt && bday.every((x) => !x)), ziel: !!a.ziel, event: !!a.event, genauer: a.event === 'eigen' ? !!a.fokus : !!a.sportart.trim(), wann: !!a.am && a.am > today(), kann: true, fest: !sport || a.fest.some((f) => f.name === sport.name), ort: !!a.mode, fav: a.fav.length > 0, extra: !ohne || a.extra.length + a.fest.length > 0, days: hatTage(a), konto: true,
    mail: /^\S+@\S+\.\S+$/.test(email.trim()), pass: login ? passwort.length > 0 : !fehltAmPasswort(passwort), code: code.length === STELLEN, fertig: true,
  }

  const geh = useCallback((nach: Seite, richtung = 1) => {
    box.current!.style.setProperty('--dir', String(richtung))
    dreh.current.vel += richtung * 620
    setFehler('')
    setS(nach)
  }, [])
  const abschnitt = (x: Seite) => box.current?.querySelector<HTMLElement>(`.schritt[data-s=${x}]`)

  // Wechsel: der alte Schritt geht zur einen Seite, der neue kommt von der anderen
  useLayoutEffect(() => {
    const neu = abschnitt(s), alt = davor.current ? abschnitt(davor.current) : null, erstes = davor.current === null
    if (alt && alt !== neu) alt.classList.remove('on')
    neu?.classList.add('pre'); void neu?.offsetWidth; neu?.classList.remove('pre'); neu?.classList.add('on')
    davor.current = s
    if (erstes) return
    if (s === 'fertig') setTimeout(() => { box.current?.classList.add('snap'); setTimeout(() => box.current?.classList.remove('snap'), 230) }, 620)
    neu?.querySelector<HTMLElement>('input:not(.own,[type=range]),h2')?.focus({ preventScroll: true })
  }, [s])

  // Scheibe und Startnummer sitzen immer im freien Platz über der Frage
  const stelle = useCallback(() => {
    const b = box.current, sec = abschnitt(davor.current ?? s)
    if (!b || !sec) return
    // vom Knopf aus messen: sein Abstand zum Rand enthält den Home-Balken des Handys
    const seite = davor.current ?? s, knopf = b.querySelector<HTMLElement>('.foot')!, rand = b.clientHeight - knopf.offsetTop - knopf.offsetHeight
    const unten = knopf.classList.contains('gone') ? rand + 12 : rand + knopf.offsetHeight + (seite === 'start' ? 38 : 26)
    sec.style.bottom = `${unten}px`
    const kopf = b.querySelector<HTMLElement>('.head')!.offsetTop + 60
    sec.style.setProperty('--platz', `${b.clientHeight - unten - kopf}px`)
    const platz = b.clientHeight - unten - sec.offsetHeight - kopf - 18, mitte = kopf + platz / 2, bib = ['fest', 'fav', 'extra', 'days', 'event', 'genauer', 'wann', 'kann'].includes(seite)
    const setze = (el: HTMLElement | null, groesse: number, max: number, zeig: boolean, rot: number) => {
      if (!el) return
      const k = Math.min(max, platz / groesse), da = zeig && platz > 70
      el.style.transform = `translateY(${mitte - groesse / 2}px) scale(${da ? Math.max(k, 0.2) : 0.35}) rotate(${da ? rot : rot - 14}deg)`
      el.style.opacity = da ? '1' : '0'; el.style.pointerEvents = da ? '' : 'none'
    }
    setze(scheibe.current, 260, seite === 'start' ? 1 : seite === 'fertig' ? 0.72 : 0.62, !bib, 0)
    setze(nummer.current, nummer.current?.offsetHeight ?? 1, 1, bib, { fest: 1.8, fav: -2.5, extra: -1, days: 1.5, event: -2, genauer: 1.6, wann: 1.2, kann: -1.2 }[seite as string] ?? 0)
    const i = Math.max(0, ['start', 'name', 'bday', 'ort', 'fav', 'extra', 'days', 'konto', 'fertig'].indexOf(({ mail: 'konto', pass: 'konto', code: 'konto', ziel: 'ort', event: 'fav', genauer: 'fav', wann: 'extra', kann: 'days', fest: 'extra' } as Record<string, string>)[seite] ?? seite)), w = [[0, 0], [40, -30], [110, 40], [60, 110], [-20, 130], [70, -90], [130, 50], [90, -40], [20, -140]][i]
    b.querySelectorAll<HTMLElement>('.sky i').forEach((e, j) => { e.style.transform = `translate(${j ? -w[0] : w[0]}px,${w[1 - j]}px)` })
  }, [s])
  useLayoutEffect(stelle)
  useEffect(() => {
    if (typeof ResizeObserver !== 'function') return
    const beob = new ResizeObserver(stelle)
    beob.observe(box.current!)
    box.current!.querySelectorAll('.schritt').forEach((e) => beob.observe(e))
    void document.fonts?.ready.then(stelle)
    return () => beob.disconnect()
  }, [stelle])

  // die Scheibe dreht sich von selbst und lässt sich drehen; einmal herum heißt los
  const weiterRef = useRef<() => void>(() => {}), zug = useRef<{ a: number; t: number; weit: number } | null>(null)
  useEffect(() => {
    let f = 0, letzt = performance.now()
    const svg = scheibe.current?.querySelector<SVGElement>('svg.spin'), still = ruhig()
    const tick = (jetzt: number) => {
      const d = Math.min((jetzt - letzt) / 1000, 0.05), r = dreh.current
      letzt = jetzt
      if (!zug.current) { const ziel = box.current?.classList.contains('young') || still ? 0 : 16; r.vel += (ziel - r.vel) * Math.min(1, d * (ziel ? 1.7 : 4)); if (still) r.vel = 0; r.ang += r.vel * d }
      if (svg) svg.style.transform = `rotate(${r.ang}deg)`
      f = requestAnimationFrame(tick)
    }
    f = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(f)
  }, [])
  const winkel = (e: React.PointerEvent) => { const r = scheibe.current!.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI }
  const zieh = {
    onPointerDown: (e: React.PointerEvent) => { scheibe.current!.setPointerCapture(e.pointerId); zug.current = { a: winkel(e), t: e.timeStamp, weit: 0 }; dreh.current.vel = 0 },
    onPointerMove: (e: React.PointerEvent) => {
      const z = zug.current
      if (!z || jung) return
      const w = winkel(e), d = ((((w - z.a + 540) % 360) + 360) % 360) - 180, dt = Math.max(e.timeStamp - z.t, 1)
      dreh.current.ang += d; dreh.current.vel = 0.6 * dreh.current.vel + ((0.4 * d) / dt) * 1000
      zug.current = { a: w, t: e.timeStamp, weit: z.weit + Math.abs(d) }
      if (zug.current.weit > 300 && s === 'start') { zug.current = null; weiterRef.current() }
    },
    onPointerUp: () => { if (zug.current && zug.current.weit < 4 && !jung) dreh.current.vel = 700; zug.current = null },
  }

  async function weiter() {
    if (busy) return
    if (!bereit[s]) {
      if (jung) return
      wackle(abschnitt(s))
      const f = [...(abschnitt(s)?.querySelectorAll<HTMLInputElement>('input:not(.own,[type=range])') ?? [])]
      ;(f.find((e) => !e.value) ?? f[0])?.focus({ preventScroll: true })
      return
    }
    if (s === 'holen') { await navigator.clipboard.writeText(konto!.einladung!).then(() => setKopiert(true), () => toast(de.common.error)); return }
    if (s === 'bday') aendere({ alt: true })
    if (s === 'fertig') { setBusy(true); try { await onFertig(a, plan) } finally { setBusy(false) } return }
    if (s === 'code') return pruefeCode(code)
    // zurückgegangen und wieder hier: der Code an diese Adresse gilt noch
    if (s === 'pass' && !login && !gesendet?.neu && gesendet?.mail === email.trim()) { verlauf.current.push(s); return geh('code') }
    if (s === 'pass') {
      setBusy(true)
      const f = await konto!.mitMail(login ? 'anmelden' : 'neu', email.trim(), passwort)
      setBusy(false)
      if (!f) { localStorage.setItem(ZULETZT, 'mail'); return }
      if (f.code) { setGesendet(merkeCode(email.trim())); setCode(''); verlauf.current.push(s); geh('code'); setFehler(f.text); return }
      if (f.gibtEs) setLogin(true)
      setFehler(f.text); wackle(abschnitt('pass'))
      return
    }
    verlauf.current.push(s)
    if (s === 'mail') return geh('pass')
    geh(s === 'start' ? schritte[0] : schritte[schritte.indexOf(s) + 1] ?? 'fertig')
  }
  weiterRef.current = () => void weiter()
  async function pruefeCode(w: string) {
    setBusy(true); setFehler('')
    const f = await konto!.mitCode(email.trim(), w, passwort, !!gesendet?.neu)
    setBusy(false)
    if (!f) { vergissCode(); localStorage.setItem(ZULETZT, 'mail'); return }
    setFehler(f); wackle(box.current?.querySelector('.ziffern'))
  }
  /** Die letzte Ziffer schickt ab. Sind schon alle da, war der Code falsch: dann fängt die nächste Eingabe von vorn an. */
  function tippeCode(feld: string) {
    if (busy) return
    const z = feld.replace(/\D/g, ''), w = code.length < STELLEN || z.length === STELLEN ? z.slice(-STELLEN) : z.slice(STELLEN).slice(-STELLEN)
    setFehler(''); setCode(w)
    if (w.length === STELLEN) void pruefeCode(w)
  }
  async function nochmal() {
    const neu = !!gesendet?.neu
    setBusy(true); setFehler('')
    const f = await konto![neu ? 'vergessen' : 'neuerCode'](email.trim())
    setBusy(false)
    if (f) { setFehler(f); wackle(abschnitt('code')); return }
    setGesendet(merkeCode(email.trim(), neu)); setCode(''); toast(t.codeNeu)
  }
  /** Passwort vergessen: ein Tipp, und der Code ist unterwegs. Ob es den Account gibt, verrät die App nicht. */
  async function vergessen() {
    const mail = email.trim()
    // eben erst geschickt: der Code gilt noch, eine zweite Mail gäbe es ohnehin nicht
    if (!gesendet?.neu || gesendet.mail !== mail || Date.now() - gesendet.am > PAUSE * 1000) {
      setBusy(true); setFehler('')
      const f = await konto!.vergessen(mail)
      setBusy(false)
      if (f) { setFehler(f); wackle(abschnitt('pass')); return }
      setGesendet(merkeCode(mail, true)); setCode('')
    }
    verlauf.current.push(s)
    geh('code')
  }
  function zurueck() {
    const p = verlauf.current.pop()
    if (!p) return raus?.tun()
    // eine E-Mail, die es schon gibt, schaltet auf Anmelden um; mit einer anderen geht Registrieren wieder
    if (p === 'start') nurLogin.current = false
    setLogin(nurLogin.current)
    geh(p, -1)
  }
  async function anbieter(weg: Weg) {
    setFehler('')
    merkeAntworten(a)
    localStorage.setItem(ZULETZT, weg)
    setBei(weg)
    const f = await konto!.mitAnbieter(weg).finally(() => setBei(null))
    if (f && davor.current === 'konto') { setFehler(f); wackle(abschnitt('konto')) }
  }

  // steht auf dem grauen Knopf, solange etwas fehlt
  const fehlt = bereit[s] ? '' : s === 'ziel' || s === 'wann' || s === 'event' ? de.ziel.fehlt[s] : s === 'genauer' ? de.ziel.fehlt[a.event === 'eigen' ? 'fokus' : 'sportart'] : s === 'name' ? de.profile.fehlt : jung ? t.fehlt.jung : s === 'pass' && !login ? de.passwort.nochZeichen(fehltAmPasswort(passwort)) : t.fehlt[s as keyof typeof t.fehlt]
  const nr = s === 'mail' || s === 'pass' || s === 'code' ? schritte.length : schritte.indexOf(s) + 1, mitBalken = nr > 0 && !login && s !== 'fertig', zuletzt = localStorage.getItem(ZULETZT)
  const e = wettkampf ? eventAus(a) : undefined, urteil = e && pruefe(e, a.days.length + passend(e, a.fest)), festText = festAlsText(a.fest)
  const alle = wettkampf ? [a.event && (wort(a.sportart) || de.ziel.events[a.event]), a.am && datum(a.am, { day: 'numeric', month: 'long' }), e && `${tageBis(e, today())} ${de.ziel.tage(tageBis(e, today()))}`].filter((x): x is string => !!x) : [...new Set([...a.fest.map((f) => f.name), ...a.fav, ...a.extra])].map((x) => wort(x)), wer = a.name.trim() || de.common.you, felder = Math.max(alle.length, s === 'days' && !wettkampf ? 0 : 3)
  const Schritt = (x: Seite, titel: ReactNode, inhalt: ReactNode) => <section className="schritt" key={x} data-s={x} id={x === 'start' || x === 'ort' ? x : undefined} inert={x !== s}><h2 tabIndex={-1}>{titel}</h2>{inhalt}</section>
  const zahl = a.days.length + a.fest.length
  const genug = s === 'fertig' && !e ? genugZeit(v, plan) : 0
  const hatStart = !!konto, pfeil = s !== 'holen' && s !== 'start' && s !== 'fertig' && (verlauf.current.length > 0 || !!raus) || (s === 'fertig' && !konto && verlauf.current.length > 0)
  const wischZahl = (l: string[], x: string, max: number) => (l.includes(x) ? l.filter((y) => y !== x) : l.length < max ? [...l, x] : null)

  return (
    <div className={`anm${jung ? ' young' : ''}${login ? ' login' : ''}`} data-s={s} ref={box}
      onKeyDown={(e) => { if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT' && !(e.target as HTMLElement).classList.contains('own')) { e.preventDefault(); void weiter() } }}>
      <div className="sky" aria-hidden="true"><i /><i /></div>
      <div className="head">
        {s === 'start' || s === 'holen' ? <SprachWahl /> : <button className={`back${pfeil ? '' : ' gone'}`} aria-label={de.common.back} onClick={zurueck}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg></button>}
        <div className={`prog${mitBalken ? '' : ' gone'}`}><div className="bar"><b style={{ transform: `scaleX(${nr / Math.max(1, schritte.length)})` }} /></div><span>{mitBalken ? t.schritt(nr, schritte.length) : ''}</span></div>
        {s === 'holen' ? <button className="in" onClick={() => geh('start')}>{t.spaeter}</button>
          : s === 'start' ? <button className="in" onClick={() => { setLogin(true); nurLogin.current = true; verlauf.current.push('start'); geh('konto') }}>{de.login.signIn}</button>
          : raus && s !== 'fertig' ? <button className="in" onClick={raus.tun}>{raus.text}</button> : <span />}
      </div>

      <div className="obj plate" ref={scheibe} aria-hidden="true" {...zieh} onPointerCancel={zieh.onPointerUp} dangerouslySetInnerHTML={PLATTE} />
      <div className="obj bib" ref={nummer} aria-hidden="true"><u /><u />
        <div className="band">PROOF</div>
        <div className="row"><div className="who" style={{ fontSize: Math.max(22, Math.min(46, 300 / wer.length)) }}>{wer}</div>
          <div className={`cnt${s === 'days' && zahl ? ' on' : ''}`}><span className="roll"><span style={{ transform: `translateY(${-52 * zahl}px)` }}>{[0, 1, 2, 3, 4, 5, 6, 7].map((n) => <b key={n}>{n}</b>)}</span></span><small>×</small></div></div>
        <div className="slots">{Array.from({ length: felder }, (_, i) => <span key={i} className={alle[i] ? 'full' : ''}><em>{alle[i] ?? (wettkampf ? '' : i + 1)}</em></span>)}</div>
        <div className="pins">{de.plan.weekdaysShort.map((d, i) => <i key={d} className={a.days.includes(i) || a.fest.some((f) => f.d === i) ? 'on' : ''}>{d}</i>)}</div>
      </div>

      {konto?.holen && Schritt('holen', <>{de.holen.zuerst} <em>{de.holen.aufsHandy}</em></>, <ol className="holen">
        <li><i>1</i><div><strong>{de.holen.teilen}<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M8 10H5v11h14V10h-3" /></svg></strong><small>{de.holen.teilenUnter}</small></div></li>
        <li><i>2</i><div><strong>{de.holen.wahl}</strong><small>{de.holen.wahlUnter}</small></div></li>
        <li><i>3</i><div><strong>{de.holen.oeffne}</strong><small>{konto.einladung ? de.holen.oeffneMitEinladung : de.holen.oeffneUnter}</small></div></li>
      </ol>)}
      {hatStart && Schritt('start', <em>{t.hey}</em>, <p className="sub">{t.heyText}</p>)}
      {schritte.includes('name') && Schritt('name', <>{t.schoen} <em>{t.wieHeisst}</em></>, <div><label htmlFor="aName">{de.profile.dein}</label><input id="aName" maxLength={40} autoComplete="given-name" autoCapitalize="words" enterKeyHint="next" placeholder={t.vorname} value={a.name} onChange={(e) => aendere({ name: e.target.value })} /></div>)}
      {schritte.includes('bday') && Schritt('bday', <>{t.hi(a.name.trim())} <em>{t.geburtstag}</em></>, <>
        <div><div className="date" style={{ marginTop: 18 }}>
          {[t.tag, t.monatWort, t.jahrWort].map((n, i) => (
            <input key={n} inputMode="numeric" maxLength={i < 2 ? 2 : 4} placeholder={t.felder[i]} aria-label={n} autoComplete="off" value={bday[i]}
              onChange={(e) => {
                let w = e.target.value.replace(/\D/g, '')
                if (i < 2 && w.length === 1 && +w > (i ? 1 : 3)) w = '0' + w
                setBday(bday.map((x, k) => (k === i ? w : x)))
                if (i < 2 && w.length === 2) (e.target.nextElementSibling as HTMLElement | null)?.focus({ preventScroll: true })
              }}
              onKeyDown={(e) => { if (e.key === 'Backspace' && !bday[i] && i) (e.currentTarget.previousElementSibling as HTMLElement).focus({ preventScroll: true }) }} />
          ))}
        </div></div>
        <p className={`sub${alter === 'jung' || alter === 'falsch' ? ' bad' : ''}`} role="status">{alter === 'jung' ? t.zuJung : alter === 'falsch' ? t.datumFalsch : alter === 'ok' && jahreAlt(bday)! < 16 ? t.eltern : t.warumAlter}</p></>)}
      {schritte.includes('ziel') && Schritt('ziel', <>{de.ziel.was} <em>{de.ziel.deinZiel}</em></>, <ZielWahl a={a} aendere={aendere} />)}
      {schritte.includes('event') && Schritt('event', <>{de.ziel.welches} <em>{de.ziel.wofuer}</em></>, <EventWahl a={a} aendere={neuesEvent} jahre={jahreAlt(bday)} />)}
      {schritte.includes('genauer') && Schritt('genauer', a.event === 'eigen' ? <>{de.ziel.worumGeht} <em>{de.ziel.dabei}</em></> : <>{de.ziel.welcheSportart} <em>{de.ziel.istEs}</em></>, <EventGenauer a={a} aendere={neuesEvent} />)}
      {schritte.includes('wann') && Schritt('wann', <>{de.ziel.wann} <em>{de.ziel.soWeit}</em></>, <EventWann a={a} aendere={neuesEvent} />)}
      {schritte.includes('kann') && Schritt('kann', <>{de.ziel.wieLang} <em>{de.ziel.amStueck}</em></>, <EventKann a={a} aendere={neuesEvent} />)}
      {schritte.includes('fest') && Schritt('fest', <>{t.machstDu} <em>{t.einenSport}</em></>, <>
        <p className="sub">{t.festText}</p>
        <Auswahl basis={FESTER_SPORT} eigene={[...new Set([...a.fest.map((f) => f.name), ...(sport ? [sport.name] : [])])].filter((x) => !FESTER_SPORT.includes(x))} liste={[...a.fest.map((f) => f.name), ...(sport ? [sport.name] : [])]} feld={de.plan.deineSportart}
          klein={(x) => tageVon(a.fest, x)} onEigene={(name) => setSport({ name, min: 90 })}
          onWahl={(x) => { if (sport?.name === x) { setSport(null); aendere({ fest: a.fest.filter((f) => f.name !== x) }) } else setSport({ name: x, min: a.fest.find((f) => f.name === x)?.min ?? 90 }) }} />
        <FestTage fest={a.fest} sport={sport} onMin={(min) => { setSport({ ...sport!, min }); aendere({ fest: a.fest.map((f) => (f.name === sport!.name ? { ...f, min } : f)) }) }}
          onTag={(d) => aendere(a.fest.some((f) => f.d === d) ? { fest: a.fest.filter((f) => f.d !== d) } : { fest: [...a.fest, { ...sport!, d }], days: a.days.filter((x) => x !== d) })} /></>)}
      {schritte.includes('ort') && Schritt('ort', <>{t.undWo} <em>{t.trainierstDu}</em></>, <>
        <div className="orte">{ORTE.filter((m) => m !== 'ohne' || (a.ziel !== 'muskeln' && a.ziel !== 'kraft')).map((m) => (
          <button key={m} aria-pressed={a.mode === m} onClick={() => aendere({ mode: m, fav: a.fav.filter((f) => AUSWAHL[m][f] || (m !== 'ohne' && a.own.includes(f))) })}><span><strong>{t.orte[m][0]}</strong><small>{t.orte[m][1]}</small></span><i /></button>
        ))}</div>
        <div><label id="sLabel">{t.wieLange}</label>
          <div className="zeit" role="group" aria-labelledby="sLabel">{(['neu', 'monate', 'jahre'] as const).map((x) => <button key={x} aria-pressed={a.seit === x} onClick={() => aendere({ seit: x })}>{t.seit[x]}</button>)}</div>
          <div className={`auf${a.seit !== 'neu' ? ' on' : ''}`} inert={a.seit === 'neu'}><div>{a.seit === 'jahre' ? <Rad key="j" art={SEIT.jahre} wert={a.jahre} onWert={(jahre) => aendere({ jahre })} /> : <Rad key="m" art={SEIT.monate} wert={a.monate} onWert={(monate) => aendere({ monate })} />}</div></div>
        </div></>)}
      {schritte.includes('fav') && Schritt('fav', <>{t.deineDrei} <em>{t.lieblinge}</em></>, <>
        <p className="sub" role="status">{a.fav.length === 3 ? t.dreiReichen : t.vonDrei(a.fav.length)}</p>
        <Auswahl basis={Object.keys(AUSWAHL[a.mode || 'beides'])} eigene={[...new Set([...a.own, ...a.fav.filter((f) => !AUSWAHL[a.mode || 'beides'][f])])]} liste={a.fav} voll={a.fav.length === 3} feld={t.deineUebung}
          onWahl={(x) => { const l = wischZahl(a.fav, x, 3); if (l) aendere({ fav: l }); else wackle(nummer.current) }} onEigene={(x) => aendere({ own: [...a.own, x], fav: a.fav.length < 3 ? [...a.fav, x] : a.fav })} /></>)}
      {schritte.includes('extra') && Schritt('extra', ohne && !a.fest.length ? <>{t.wasMachst} <em>{t.amLiebsten}</em></> : <>{t.wasNoch} <em>{t.inDenPlan}</em></>, <>
        <p className="sub">{ohne && !a.fest.length ? t.sovielDuWillst : t.keinMuss}</p>
        <Auswahl basis={EXTRAS.filter((x) => !a.fest.some((f) => f.name === x))} eigene={a.ownX} liste={a.extra} feld={de.plan.deineSportart} onWahl={(x) => { const l = wischZahl(a.extra, x, 9); if (l) aendere({ extra: l }) }} onEigene={(x) => aendere({ ownX: [...a.ownX, x], extra: a.extra.length < 9 ? [...a.extra, x] : a.extra })} /></>)}
      {schritte.includes('days') && Schritt('days', <>{festText ? t.anWelchenNoch : t.anWelchen} <em>{t.legstDuLos}</em></>, <>
        <p className="sub" role="status">{festText && `${festText}. `}{urteil && a.days.length && !urteil.tage ? de.ziel.mehrTage(REZEPT[a.event as keyof typeof REZEPT].tage) : zahl === 7 && a.days.length ? t.sieben : festText ? t.dazu(a.days.length) : a.days.length ? t.proWoche(a.days.length) : t.jederzeit}</p>
        <div className="days">{de.plan.weekdaysShort.map((d, i) => { const f = a.fest.find((x) => x.d === i); return <button key={d} aria-label={f ? `${de.plan.weekdays[i]}: ${wort(f.name)}` : de.plan.weekdays[i]} disabled={!!f} aria-pressed={!!f || a.days.includes(i)} onClick={() => aendere({ days: a.days.includes(i) ? a.days.filter((x) => x !== i) : [...a.days, i] })}>{d}</button> })}</div>
        <div className="mitrad"><label>{ZEIT_RAD.name}</label><Rad art={ZEIT_RAD} wert={a.min} onWert={(min) => aendere({ min })} /></div></>)}
      {konto && Schritt('konto', login ? <>{t.schoenDich} <em>{t.wiederzusehen}</em></> : <>{t.letzteFrage} <em>{t.womit}</em></>, <div className="ways">
        {konto.apple && <Knopf className="way top" laeuft={bei === 'apple'} onClick={() => void anbieter('apple')}>{zuletzt === 'apple' && <span className="last">{t.zuletzt}</span>}<AppleIcon />{de.login.continueWith('Apple')}</Knopf>}
        <Knopf className={`way${konto.apple ? '' : ' top'}`} laeuft={bei === 'google'} onClick={() => void anbieter('google')}>{zuletzt === 'google' && <span className="last">{t.zuletzt}</span>}<GoogleIcon />{de.login.continueWith('Google')}</Knopf>
        <button className="way calm" onClick={() => { verlauf.current.push('konto'); geh('mail') }}>{zuletzt === 'mail' && <span className="last">{t.zuletzt}</span>}{de.login.withEmail}</button>
        {fehler && s === 'konto' && <p className="sub bad" role="alert">{fehler}</p>}
        {!login && <p className="sub">{t.einverstanden} {t.zustimmen}</p>}
        <p className="zweitexte"><ErklaerungKnopf /><RegelnKnopf /></p>
      </div>)}
      {hatStart && Schritt('mail', <>{t.allesKlar} <em>{t.wieMail}</em></>, <div><label htmlFor="aMail">{de.login.email}</label><input id="aMail" type="email" autoComplete="email" autoCapitalize="none" spellCheck={false} enterKeyHint="next" placeholder={de.login.emailPlaceholder} value={email} onChange={(e) => setEmail(e.target.value)} /></div>)}
      {hatStart && Schritt('pass', login ? <>{t.undDein} <em>{t.passwort}</em></> : <>{t.undNoch} <em>{t.einPasswort}</em></>, <>
        <div className="passwort"><label htmlFor="aPass">{login ? de.login.password : de.login.passwordHint}</label>
          <input id="aPass" type={zeigen ? 'text' : 'password'} autoComplete={login ? 'current-password' : 'new-password'} enterKeyHint="done" value={passwort} onChange={(e) => { setPasswort(e.target.value); setFehler('') }} />
          <button type="button" aria-label={zeigen ? de.login.hidePassword : de.login.showPassword} onClick={() => setZeigen(!zeigen)}><EyeIcon off={zeigen} /></button></div>
        {fehler && s === 'pass' && <p className="sub bad" role="alert">{fehler}</p>}
        {login && s === 'pass' && <button type="button" className="nochmal" disabled={busy} onClick={() => void vergessen()}>{de.login.forgot}</button>}</>)}
      {hatStart && Schritt('code', <>{t.schauIn} <em>{t.deineMails}</em></>, <>
        <p className="sub">{gesendet?.neu ? de.login.codeWenn(email.trim()) : <>{t.codeAn} <b>{email.trim()}</b>.</>}{!fehler && ` ${t.codeSpam}`}</p>
        <div><Ziffern wert={code} falsch={!!fehler && code.length === STELLEN} onWert={tippeCode} /></div>
        {fehler && s === 'code' && <p className="sub bad" role="alert">{fehler}</p>}
        {s === 'code' && gesendet && <Nochmal key={gesendet.am} ab={gesendet.am + PAUSE * 1000} aus={busy} text={[t.codeNochmal, t.codeIn]} tun={() => void nochmal()} />}</>)}
      {Schritt('fertig', <>{t.duBist(a.name.trim())} <em>{s === 'fertig' ? typVon(a) : ''}</em></>, <>
        <p className="sub">{e ? `${e.name || wort(EVENT_NAMEN[e.art])}: ${de.ziel.nochTage(tageBis(e, today()))}` : t.fertigText}</p>
        <ul className="plan">
          {plan.map((x) => <li key={x.d}><Tagesplan t={x} onOffen={stelle} /></li>)}
          {s === 'fertig' && <li className="rat">{(e ? [urteil!.zeit !== 'gut' && de.ziel.urteil[urteil!.zeit], de.ziel.hinweis, plan.some((x) => x.wochen) && de.ziel.laenger] : [de.plan.rat[hinweis(v, plan)], genug > 0 && de.plan.zeitReicht(dauer(genug), v.stufe === 'neu'), !ohne && de.plan.steigern(v.mode === 'cali', v.stufe === 'neu')]).filter(Boolean).join(' ')}</li>}
        </ul></>)}

      <div className={`foot${s === 'konto' || (s === 'holen' && !konto?.einladung) ? ' gone' : ''}`}>
        <button className={`main knopf${busy ? ' dreht' : ''}`} aria-disabled={!bereit[s]} aria-busy={busy} onClick={() => void weiter()}>
          <span className="kn-text">{fehlt ? fehlt : s === 'holen' ? (kopiert ? <><svg className="haken" viewBox="0 0 24 24" aria-hidden="true"><path pathLength={1} d="m5 12.5 4.5 4.5L19 7.5" /></svg>{de.holen.kopiert}</> : de.holen.kopieren) : s === 'start' ? t.los : s === 'fertig' ? fertigText : s === 'pass' ? (login ? de.login.signIn : de.login.register) : s === 'code' ? t.bestaetigen : s === 'fest' && !a.fest.length ? t.keinSport : s === 'extra' && !a.extra.length ? t.ohneExtras : de.common.next}</span>
          {busy && <span className="kn-stand" role="status"><i className="kn-rad" aria-hidden="true" /><span className="visually-hidden">{de.common.loading}</span></span>}
        </button>
        {s === 'start' && <p className="hint">{t.oderDrehen}</p>}
      </div>
    </div>
  )
}

/** Ein Kästchen pro Ziffer, darüber ein einziges echtes Feld: so klappen Einfügen, der Vorschlag vom iPhone und das Vorlesen. */
function Ziffern({ wert, falsch, onWert }: { wert: string; falsch: boolean; onWert: (x: string) => void }) {
  return (
    <div className="ziffern" data-falsch={falsch || undefined}>
      <input id="aCode" aria-label={t.code} aria-invalid={falsch || undefined} inputMode="numeric" autoComplete="one-time-code" enterKeyHint="done" value={wert} onChange={(e) => onWert(e.target.value)}
        onSelect={({ currentTarget: f }) => { if (f.selectionStart !== f.value.length) f.setSelectionRange(f.value.length, f.value.length) }} />
      {Array.from({ length: STELLEN }, (_, i) => <i key={i} aria-hidden="true" className={i === wert.length ? 'an' : undefined}>{wert[i] && <b>{wert[i]}</b>}</i>)}
    </div>
  )
}

/** Neue Mail erst nach der Pause, bis dahin zählt der Knopf herunter. */
function Nochmal({ ab, aus, text, tun }: { ab: number; aus: boolean; text: [string, (sekunden: number) => string]; tun: () => void }) {
  const [jetzt, setJetzt] = useState(Date.now), rest = Math.ceil((ab - jetzt) / 1000)
  useEffect(() => {
    if (rest <= 0) return
    const uhr = setInterval(() => setJetzt(Date.now()), 1000)
    return () => clearInterval(uhr)
  }, [rest <= 0]) // eslint-disable-line react-hooks/exhaustive-deps
  return <button type="button" className="nochmal" disabled={aus || rest > 0} onClick={tun}>{rest > 0 ? text[1](rest) : text[0]}</button>
}

function Tagesplan({ t: x, onOffen }: { t: Einheit; onOffen: () => void }) {
  return (
    <details name="tag" onToggle={(e) => { onOffen(); if (e.currentTarget.open) e.currentTarget.scrollIntoView?.({ block: 'nearest', behavior: ruhig() ? 'auto' : 'smooth' }) }}>
      <summary><i>{de.plan.weekdaysShort[x.d]}</i><div><strong>{wort(x.name)}</strong><span>{x.art === 'kraft' ? de.plan.caMitUebungen(dauer(x.min), x.zahl ?? 0) : dauer(x.min)}</span></div>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg></summary>
      <div className="ueb">
        {x.art === 'kraft' && <p className="warm">{de.plan.aufwaermen(x.warm ?? 0)}</p>}
        {x.bloecke.map((b, i) => (
          <div key={i} className={b.length > 1 ? 'paar' : undefined}>
            {b.map((z) => <div key={z.name} className="zeile"><b>{wort(z.name)}{z.tipp && <small>{wort(z.tipp)}</small>}</b><span>{z.saetze > 1 ? `${z.saetze} × ` : ''}{wort(z.wdh)}</span></div>)}
            {b.length > 1 && <em>{de.plan.imWechsel}</em>}
          </div>
        ))}
      </div>
    </details>
  )
}

const tageVon = (fest: Fest[], name: string) => fest.filter((f) => f.name === name).map((f) => f.d).sort((x, y) => x - y).map((d) => de.plan.weekdaysShort[d]).join(', ')
/** "Tennis: Di, Do. Boxen: Fr" */
const festAlsText = (fest: Fest[]) => [...new Set(fest.map((f) => f.name))].map((n) => `${wort(n)}: ${tageVon(fest, n)}`).join('. ')

const DAUER = [45, 60, 90, 120]
/** An welchen Tagen und wie lange: klappt auf, sobald ein Sport angetippt ist. */
function FestTage({ fest, sport, onTag, onMin }: { fest: Fest[]; sport: Pick<Fest, 'name' | 'min'> | null; onTag: (d: number) => void; onMin: (min: number) => void }) {
  // beim Zuklappen bleibt der letzte Sport stehen
  const letzter = useRef(sport), da = sport ?? letzter.current
  if (sport) letzter.current = sport
  return (
    <div className={`auf${sport ? ' on' : ''}`} inert={!sport}><div>{da && <>
      <label id="fTage">{t.festTage(wort(da.name))}</label>
      <div className="days" role="group" aria-labelledby="fTage">{de.plan.weekdaysShort.map((d, i) => { const f = fest.find((x) => x.d === i); return <button key={d} aria-label={de.plan.weekdays[i]} aria-pressed={f?.name === da.name} disabled={!!f && f.name !== da.name} onClick={() => onTag(i)}>{d}</button> })}</div>
      <label id="fDauer">{t.festDauer}</label>
      <div className="zeit" role="group" aria-labelledby="fDauer">{DAUER.map((m) => <button key={m} aria-pressed={da.min === m} onClick={() => onMin(m)}>{wort(`${m} Min.`)}</button>)}</div>
    </>}</div></div>
  )
}

/** Knöpfe zum Auswählen, dazu ein Feld für Eigenes. */
function Auswahl({ basis, eigene, liste, voll, feld, klein, onWahl, onEigene }: { basis: string[]; eigene: string[]; liste: string[]; voll?: boolean; feld: string; klein?: (x: string) => string; onWahl: (x: string) => void; onEigene: (x: string) => void }) {
  const [auf, setAuf] = useState(false), alle = [...basis, ...eigene], zu = useRef(false)
  const fertig = (w: string) => {
    if (zu.current) return
    zu.current = true
    const x = w.trim().replace(/\s+/g, ' ')
    setAuf(false)
    if (x && alle.some((y) => [y, wort(y)].some((z) => z.toLowerCase() === x.toLowerCase()))) toast(t.schonDa)
    else if (x) onEigene(x)
  }
  return (
    <div className={`chips${voll ? ' genug' : ''}`}>
      {alle.map((x) => <button key={x} className="chip" aria-pressed={liste.includes(x)} onClick={() => onWahl(x)}>{wort(x)}{klein?.(x) && <small>{klein(x)}</small>}</button>)}
      {auf ? <input className="own" autoFocus maxLength={24} placeholder={feld} aria-label={feld} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); fertig(e.currentTarget.value) } }} onBlur={(e) => fertig(e.target.value)} />
        : <button className="chip" onClick={() => { zu.current = false; setAuf(true) }}>{t.eigene}</button>}
    </div>
  )
}
