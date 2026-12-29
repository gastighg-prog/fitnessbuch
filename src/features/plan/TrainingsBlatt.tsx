import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useMeine, usePlanHandlung, type Meine, type PlanHandlung } from '../../lib/meine'
import { jokerHandlung } from '../../lib/queries/jokers'
import { settingsOrDefault, useSettings } from '../../lib/queries/settings'
import { useAllMembers } from '../../lib/queries/groups'
import { istHalten } from '../../../shared/training/ablauf.ts'
import { aendereUebung, flach, mitZeit, neuesTraining, neueUebung, ordne, SPORTARTEN } from '../../../shared/training/bearbeiten.ts'
import { KATALOG } from '../../../shared/training/katalog.ts'
import { GRUPPE } from '../../../shared/training/planer.ts'
import type { Einheit } from '../../../shared/training/plan.ts'
import type { Uebung } from '../../../shared/training/typen.ts'
import { addDays } from '../../../shared/domain/week.ts'
import { Avatar } from '../../ui/Avatar'
import { Blatt } from '../../ui/Blatt'
import { Linie } from '../../ui/icons'
import { Rad, ZEIT_RAD } from '../../ui/Rad'
import { toast } from '../../ui/toast'
import { ersteUebung, hatFigur, UebungsFigur, UebungsKarte } from '../../ui/UebungsFigur'
import { klappe, wischZeile } from '../../ui/ziehen'
import { speichereLauf } from '../training/stand'
import { useBlatt, zeigBlatt } from './blattStore'
import { Leichter } from './Leichter'
import { dauer, kurz } from './texte'
import { Uebungsliste } from './Uebungsliste'
import { de } from '../../i18n/de'
import { sprache, wort } from '../../i18n/sprache'

/** Das Blatt von unten: neues Training, Training ändern, Technik einer Übung. */
export function TrainingsBlatt() {
  const ziel = useBlatt(), { m } = useMeine(), handlung = usePlanHandlung(m)
  const zu = useCallback(() => zeigBlatt(null), [])
  const titel = !ziel ? '' : ziel.art === 'neu' ? de.header.planTraining : ziel.art === 'technik' ? wort(ziel.name) : ziel.art === 'leichter' ? de.training.zuSchwer : de.plan.trainingAendern
  return (
    <Blatt offen={!!ziel && (ziel.art === 'technik' || !!m)} onZu={zu} titel={titel} hoch={ziel?.art === 'technik' || ziel?.art === 'leichter'}>
      {ziel?.art === 'technik' && <><UebungsKarte name={ziel.name} />{m && <button className="leise zart breit" onClick={() => zeigBlatt({ ...ziel, art: 'leichter' })}>{de.training.zuSchwer}</button>}<button className="leise breit" onClick={zu}>{de.book.close}</button></>}
      {ziel?.art === 'leichter' && m && handlung && <Leichter name={ziel.name} m={m} handlung={handlung} tausche={ziel.tausche} />}
      {ziel?.art === 'neu' && m && handlung && <Neu key={`neu${ziel.d}`} m={m} handlung={handlung} d={ziel.d} />}
      {ziel?.art === 'aendern' && m && handlung && <Aendern m={m} handlung={handlung} start={ziel.t} />}
    </Blatt>
  )
}

/** Tag, an dem Änderungen am Training mit Wochentag d ansetzen: diese Woche, sonst die nächste. */
const amTag = (m: Meine, ab: string, d: number) => { const date = m.tage[d].date; return date < ab ? addDays(date, 7) : date }

function Neu({ m, handlung, d }: { m: Meine; handlung: PlanHandlung; d?: number }) {
  // erst heute und die kommenden Tage, dann die von nächster Woche
  const tag = d ?? [0, 1, 2, 3, 4, 5, 6].map((i) => (m.jetzt.d + i) % 7).find((x) => !m.tage[x].t && !(m.tage[x].date === m.heute && m.fertig))
  const [eigene, setEigene] = useState(false), feld = useRef<HTMLInputElement>(null), sport = m.vorlieben.sport
  useEffect(() => { if (eigene) feld.current?.focus({ preventScroll: true }) }, [eigene])
  if (tag === undefined) return <><h2>{de.plan.wocheVoll}</h2><button className="leise breit" onClick={() => zeigBlatt(null)}>{de.book.close}</button></>

  function nimm(name: string | null) {
    const t: Einheit = { ...neuesTraining(name, tag!, m.vorlieben), mit: [] }
    void handlung.dazu(t)
    zeigBlatt({ art: 'aendern', t })
  }
  function hinzu(e: React.FormEvent) {
    e.preventDefault()
    const n = feld.current!.value.trim().replace(/\s+/g, ' ')
    if (!n) return
    const da = [de.plan.sports.kraft, ...SPORTARTEN, ...sport].find((x) => [x, wort(x)].some((y) => y.toLowerCase() === n.toLowerCase()))
    if (!da) void handlung.vorlieben({ sport: [...sport, n] })
    nimm(da === de.plan.sports.kraft ? null : da ?? n)
  }
  return (
    <>
      <h2>{de.plan.wasAm(de.plan.weekdays[tag])}</h2>
      {!m.sonder && <p className="unter">{de.plan.jedeWoche}</p>}
      <div className="wahlreihe" style={{ marginTop: 18 }}>
        <button onClick={() => nimm(null)}>{de.plan.sports.kraft}</button>
        {SPORTARTEN.map((n) => <button key={n} onClick={() => nimm(n)}>{wort(n)}</button>)}
        {sport.map((n) => (
          <span key={n} className="eig">
            <button onClick={() => nimm(n)}>{n}</button>
            <button className="fort" aria-label={de.plan.ausAuswahl(n)} onClick={() => {
              void handlung.vorlieben({ sport: sport.filter((x) => x !== n) })
              toast(de.plan.istRaus(n), de.common.undo, () => void handlung.vorlieben({ sport }))
            }}><Linie n="kreuz" /></button>
          </span>
        ))}
        {!eigene && <button id="eigen" onClick={() => setEigene(true)}><Linie n="plus" />{de.plan.eigene}</button>}
      </div>
      {eigene && (
        <form className="sport" onSubmit={hinzu}>
          <input className="feld" ref={feld} aria-label={de.plan.deineSportart} placeholder={de.plan.sportBeispiel} maxLength={24} autoComplete="off" enterKeyHint="done" />
          <button className="haupt">{de.plan.hinzufuegen}</button>
        </form>
      )}
    </>
  )
}

const WDH = ['3–5', '5–8', '8–12', '10–15', '15–20'], HALTEZEIT = ['20 Sek.', '30 Sek.', '45 Sek.', '60 Sek.']
type Sicht = { art: 'training' } | { art: 'katalog'; statt?: Uebung } | { art: 'technik'; name: string }

function Aendern({ m, handlung, start }: { m: Meine; handlung: PlanHandlung; start: Einheit }) {
  const qc = useQueryClient(), settings = settingsOrDefault(useSettings().data), mitglieder = useAllMembers().data
  const [t, setT] = useState(start), [sicht, setSicht] = useState<Sicht>({ art: 'training' }), [offen, setOffen] = useState<string | null>(null)
  const kopf = useRef<HTMLDivElement>(null), wartet = useRef<{ am: string; neu: Einheit } | null>(null), uhr = useRef(0), radOben = useRef<number | null>(null)
  const h = useRef(handlung), tagJetzt = useRef(start.d)
  h.current = handlung
  const tag = m.tage[t.d], v = m.vorlieben

  const sichern = useCallback(() => {
    clearTimeout(uhr.current)
    const w = wartet.current
    wartet.current = null
    if (w) void h.current.tage([w])
  }, [])
  // Blatt zu oder App im Hintergrund: sofort speichern
  useEffect(() => {
    const weg = () => { if (document.visibilityState === 'hidden') sichern() }
    document.addEventListener('visibilitychange', weg)
    return () => { document.removeEventListener('visibilitychange', weg); sichern() }
  }, [sichern])

  function aendere(neu: Einheit) {
    setT(neu)
    if (tag.date === m.heute) speichereLauf(null)
    wartet.current = { am: amTag(m, handlung.ab, tagJetzt.current), neu }
    clearTimeout(uhr.current)
    uhr.current = window.setTimeout(sichern, 700)
  }
  function aufTag(ziel: number) {
    if (ziel === t.d) return
    sichern()
    const da = m.tage[ziel].t, alt = t.d, neu = { ...t, d: ziel }
    void handlung.tausche(alt, ziel)
    if (da) toast(de.plan.istJetztAm(wort(da.name), de.plan.weekdays[alt]))
    speichereLauf(null)
    tagJetzt.current = ziel
    setT(neu)
  }
  function loesche() {
    clearTimeout(uhr.current); wartet.current = null
    const am = amTag(m, handlung.ab, t.d), ende = m.plans.find((s) => s.id === m.tage[t.d].t?.id)?.validTo ?? null
    void handlung.tage([{ am, neu: null }])
    if (tag.date === m.heute) speichereLauf(null)
    zeigBlatt(null)
    toast(de.plan.geloescht(wort(t.name)), de.common.undo, () => void h.current.dazu(t, ende))
  }

  // die Liste über dem Zeit-Rad wird länger oder kürzer: das Rad bleibt dabei stehen
  useLayoutEffect(() => {
    const rad = document.getElementById('zeitR'), bogen = rad?.closest('.bogen')
    if (radOben.current !== null && rad && bogen) bogen.scrollTop += rad.getBoundingClientRect().top - radOben.current
    radOben.current = null
  })
  useLayoutEffect(() => { const b = kopf.current?.closest('.bogen'); if (b) b.scrollTop = 0 }, [sicht.art])

  const kraft = t.art === 'kraft' && t.bloecke.length > 0, joker = useMemo(() => jokerHandlung(qc, m, settings.jokerLimitPerMonth), [qc, m, settings.jokerLimitPerMonth])
  const partner = [...new Map((mitglieder ?? []).filter((x) => x.userId !== m.uid).map((x) => [x.userId, x])).values()]

  if (sicht.art === 'katalog') return <div ref={kopf}><Katalog t={t} v={v} statt={sicht.statt} onZurueck={() => setSicht({ art: 'training' })} onNimm={(z) => {
    aendere(sicht.statt ? aendereUebung(t, sicht.statt, z) : ordne(t, [...flach(t), z]))
    toast(sicht.statt ? de.plan.jetztDrin(wort(z.name)) : de.plan.istDabei(wort(z.name))); setSicht({ art: 'training' })
  }} /></div>
  if (sicht.art === 'technik') return <div ref={kopf}><Zurueck onZu={() => setSicht({ art: 'training' })} /><UebungsKarte name={sicht.name} /></div>

  const setzbar = tag.stand === 'offen' && joker.frei(tag.date), jokerDa = tag.stand === 'joker'
  return (
    <div ref={kopf}>
      <input className="titelfeld" aria-label={de.plan.name} maxLength={60} defaultValue={wort(t.name)} enterKeyHint="done"
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }}
        onBlur={(e) => { const n = e.currentTarget.value.trim(); if (!n) e.currentTarget.value = wort(t.name); else if (n !== wort(t.name)) aendere({ ...t, name: n }) }} />
      <p className="unter">{tag.date === m.heute ? de.home.today : de.plan.weekdays[t.d]}, {kurz(t)}</p>

      {kraft ? (
        <>
          <Liste t={t} offen={offen} setOffen={setOffen} onAendere={aendere} onTausch={(z) => setSicht({ art: 'katalog', statt: z })} onTechnik={(name) => setSicht({ art: 'technik', name })} />
          <button className="plusz" onClick={() => setSicht({ art: 'katalog' })}><Linie n="plus" />{de.plan.uebungDazu}</button>
        </>
      ) : <Uebungsliste t={t} onTechnik={(name) => setSicht({ art: 'technik', name })} />}

      <h3>{de.plan.tag}</h3>
      <div className="days">
        {de.plan.weekdaysShort.map((x, i) => <button key={x} aria-label={de.plan.weekdays[i]} aria-pressed={t.d === i} disabled={!!m.tage[i].post && i !== t.d} onClick={() => aufTag(i)}>{x}</button>)}
      </div>

      {t.wochen ? <><h3>{de.plan.zeit}</h3><p className="klar">{de.ziel.waechst}</p></> : t.eigen && kraft ? (
        <>
          <h3>{de.plan.zeit}</h3><p className="klar">{de.plan.zeitAusUebungen(dauer(t.min))}</p>
          <button className="textk" onClick={() => { setOffen(null); aendere(mitZeit(t, Math.max(30, Math.min(180, t.zeit ?? 45)), v)); toast(de.plan.wiederAutomatisch) }}>{de.plan.automatisch}</button>
        </>
      ) : (
        <div className="mitrad"><label>{de.plan.zeit}</label>
          <Rad id="zeitR" art={ZEIT_RAD} wert={Math.max(30, Math.min(180, Math.round((t.zeit ?? t.min) / 5) * 5))} onRuhe={(min) => {
            if (min === t.zeit) return
            radOben.current = document.getElementById('zeitR')!.getBoundingClientRect().top
            setOffen(null); aendere(mitZeit(t, min, v))
          }} />
        </div>
      )}

      {partner.length > 0 && (
        <>
          <h3>{de.plan.zusammenMit}</h3>
          <div className="wahlreihe">
            {partner.map((p) => <button key={p.userId} aria-pressed={t.mit.includes(p.userId)} onClick={() => aendere({ ...t, mit: t.mit.includes(p.userId) ? t.mit.filter((x) => x !== p.userId) : [...t.mit, p.userId] })}><Avatar path={p.avatarPath} name={p.displayName} />{p.displayName}</button>)}
          </div>
        </>
      )}
      <div className="paarig">
        {setzbar || jokerDa ? (
          <button className="textk" onClick={async () => {
            sichern(); zeigBlatt(null)
            if (await (jokerDa ? joker.nimmWeg(tag) : joker.setze(tag))) toast(jokerDa ? de.joker.zurueck : de.joker.gesetzt)
          }}>{jokerDa ? de.joker.nimmZurueck : de.joker.nimm}</button>
        ) : <span />}
        <button className="textk" onClick={loesche}>{de.plan.loeschen}</button>
      </div>
      {/* gespeichert ist alles schon; ohne Knopf sucht man ihn */}
      <button className="haupt" style={{ width: '100%' }} onClick={() => zeigBlatt(null)}>{de.common.fertig}</button>
    </div>
  )
}

const Zurueck = ({ onZu }: { onZu: () => void }) => <button className="zurueck" onClick={onZu}><Linie n="links" />{de.common.back}</button>

/** Übungen: ziehen zum Sortieren, antippen für Sätze und Wiederholungen, nach links wischen zum Entfernen. */
function Liste({ t, offen, setOffen, onAendere, onTausch, onTechnik }: {
  t: Einheit; offen: string | null; setOffen: (n: string | null) => void; onAendere: (t: Einheit) => void; onTausch: (z: Uebung) => void; onTechnik: (name: string) => void
}) {
  const box = useRef<HTMLDivElement>(null), alle = flach(t), fokus = useRef<number | null>(null), jetzt = useRef(t), kommt = useRef(''), [gewischt, setGewischt] = useState('')
  jetzt.current = t
  // zurückgeholt: die Zeile klappt an ihrem alten Platz wieder auf
  useLayoutEffect(() => { const i = alle.findIndex((z) => z.name === kommt.current); if (i >= 0) { kommt.current = ''; void klappe(box.current?.children[i], true) } })
  useEffect(() => { if (fokus.current !== null) { box.current?.querySelectorAll<HTMLElement>('.griff')[fokus.current]?.focus({ preventScroll: true }); fokus.current = null } })
  const schieb = (von: number, nach: number) => {
    if (nach < 0 || nach >= alle.length || nach === von) return
    const l = alle.filter((_, i) => i !== von)
    l.splice(nach, 0, alle[von])
    fokus.current = nach
    onAendere(ordne(t, l))
  }
  function ziehe(e: React.PointerEvent<HTMLButtonElement>, k: number) {
    if (e.button) return
    e.preventDefault()
    setOffen(null); setGewischt('')
    const g = e.currentTarget, zeilen = [...box.current!.children] as HTMLElement[], hoch = zeilen.map((y) => y.offsetHeight), oben = zeilen.map((y) => y.offsetTop), y0 = e.clientY
    let ziel = k
    g.setPointerCapture(e.pointerId)
    zeilen[k].classList.add('zieht'); navigator.vibrate?.(8)
    const ab = new AbortController(), o = { signal: ab.signal }
    g.addEventListener('pointermove', (w: PointerEvent) => {
      const dy = w.clientY - y0, mitte = oben[k] + hoch[k] / 2 + dy
      zeilen[k].style.transform = `translateY(${dy}px)`
      ziel = zeilen.filter((_, i) => i !== k && oben[i] + hoch[i] / 2 < mitte).length
      zeilen.forEach((y, i) => { if (i !== k) y.style.transform = `translateY(${i > k && i <= ziel ? -hoch[k] : i < k && i >= ziel ? hoch[k] : 0}px)` })
    }, o)
    const aus = (ok: boolean) => () => { ab.abort(); zeilen[k].classList.remove('zieht'); zeilen.forEach((y) => { y.style.transform = '' }); if (ok) schieb(k, ziel) }
    g.addEventListener('pointerup', aus(true), o)
    g.addEventListener('pointercancel', aus(false), o)
  }
  async function entferne(z: Uebung, k: number) {
    if (alle.length < 2) { setGewischt(''); toast(de.plan.eineBleibt); return }
    const zeile = box.current!.children[k] as HTMLElement
    zeile.inert = true
    await klappe(zeile, false)
    const vorher = jetzt.current
    setOffen(null); setGewischt('')
    onAendere(ordne(vorher, flach(vorher).filter((y) => y.name !== z.name)))
    toast(de.plan.istRaus(wort(z.name)), de.common.undo, () => { kommt.current = z.name; onAendere(vorher) })
  }
  return (
    <div className="uel" ref={box}>
      {alle.map((z, k) => {
        const imWechsel = t.bloecke.some((b) => b.length > 1 && b.includes(z)), auf = offen === z.name, halt = istHalten(z.name)
        const saetze = (n: number) => { if (n >= 1 && n <= 8) onAendere(aendereUebung(t, z, { ...z, saetze: n })) }
        return (
          <div key={z.name} className={`uz${t.bloecke.some((b) => b.length > 1 && b[0] === z) ? ' mit2' : ''}${gewischt === z.name ? ' wischt' : ''}`}>
            <button className="weg" tabIndex={-1} aria-hidden="true" onClick={() => void entferne(z, k)}>{de.plan.raus}</button>
            <div className="oben2" style={{ transform: gewischt === z.name ? 'translateX(-120px)' : '' }} onPointerDown={(e) => wischZeile(e, gewischt === z.name, (auf) => setGewischt(auf ? z.name : ''), () => void entferne(z, k))}>
              <button className="griff" aria-label={de.plan.verschieben(wort(z.name))} onPointerDown={(e) => ziehe(e, k)}
                onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); schieb(k, k + (e.key === 'ArrowUp' ? -1 : 1)) } }}><Linie n="griff" /></button>
              <button className="nam" aria-expanded={auf} onClick={() => (gewischt ? setGewischt('') : setOffen(auf ? null : z.name))}><strong>{wort(z.name)}</strong><span>{z.saetze} × {wort(z.wdh)}{imWechsel ? `, ${de.plan.imWechsel}` : ''}</span></button>
            </div>
            {auf && (
              <div className="fein">
                {hatFigur(z.name) && <button className="bildknopf" aria-label={de.plan.soGeht(wort(z.name))} onClick={() => onTechnik(ersteUebung(z.name))}><UebungsFigur name={z.name} /></button>}
                <div>{de.plan.saetze}<span className="zaehl"><button aria-label={de.plan.satzWeniger} onClick={() => saetze(z.saetze - 1)}>−</button><b>{z.saetze}</b><button aria-label={de.plan.satzMehr} onClick={() => saetze(z.saetze + 1)}>+</button></span></div>
                <div className="wahlreihe">{(halt ? HALTEZEIT : WDH).map((r) => <button key={r} aria-pressed={z.wdh === r} onClick={() => onAendere(aendereUebung(t, z, { ...z, wdh: r }))}>{wort(r)}</button>)}</div>
                <div><button className="textk" onClick={() => onTausch(z)}>{de.plan.tauschen}</button><button className="textk" aria-label={de.plan.entfernen(wort(z.name))} onClick={() => void entferne(z, k)}>{de.plan.raus}</button></div>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

const FILTER: [string, string | null][] = [[de.plan.alle, null], [de.plan.teil.push, 'push'], [de.plan.teil.pull, 'pull'], [de.plan.teil.beine, 'beine'], [de.plan.teil.core, 'core']]

/** Auswahl aller Übungen, zum Dazunehmen oder Tauschen. */
function Katalog({ t, v, statt, onZurueck, onNimm }: { t: Einheit; v: Meine['vorlieben']; statt?: Uebung; onZurueck: () => void; onNimm: (z: Uebung) => void }) {
  const [q, setQ] = useState(''), [filter, setFilter] = useState<string | null>(statt?.m && GRUPPE[statt.m] ? GRUPPE[statt.m] : null)
  const da = new Set(flach(t).map((z) => z.name)), suche = q.trim().replace(/\s+/g, ' ')
  const liste = [...KATALOG].filter(([n, x]) => !da.has(n) && (!filter || GRUPPE[x] === filter) && wort(n).toLowerCase().includes(suche.toLowerCase())).sort((a, b) => wort(a[0]).localeCompare(wort(b[0]), sprache))
  const bekannt = [...KATALOG.keys(), ...da].some((n) => wort(n).toLowerCase() === suche.toLowerCase())
  return (
    <>
      <Zurueck onZu={onZurueck} />
      <h2>{statt ? de.plan.wogegen : de.plan.uebungDazu}</h2>
      <input className="feld" aria-label={de.plan.suchen} placeholder={de.plan.suchen} maxLength={32} autoComplete="off" style={{ marginTop: 14 }} value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="wahlreihe" id="kFilter" style={{ marginTop: 12 }}>{FILTER.map(([n, g]) => <button key={n} aria-pressed={filter === g} onClick={() => setFilter(g)}>{n}</button>)}</div>
      <div className="kat">
        {liste.map(([n, x]) => <button key={n} onClick={() => onNimm(neueUebung(n, x, v, statt?.saetze))}>{wort(n)}<span>{de.plan.teil[GRUPPE[x] as keyof typeof de.plan.teil]}</span></button>)}
        {suche && !bekannt && <button onClick={() => onNimm(neueUebung(suche, 'eigen', v, statt?.saetze))}>{de.plan.alsEigene(suche)}<span>{de.plan.neu}</span></button>}
        {!liste.length && (!suche || bekannt) && <p className="warm">{de.plan.schonDrin}</p>}
      </div>
    </>
  )
}
