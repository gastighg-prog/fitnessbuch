import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useMeine, type Meine } from '../../lib/meine'
import { merkeProtokoll, useProtokolle, type Protokoll } from '../../lib/queries/protokoll'
import { bewegt, istHalten, mitGewicht, pauseNach, vorgabe, type Satz } from '../../../shared/training/ablauf.ts'
import type { Einheit } from '../../../shared/training/plan.ts'
import type { Uebung } from '../../../shared/training/typen.ts'
import { Figur, tempo } from '../../ui/Figur'
import { Linie } from '../../ui/icons'
import { Rad, type RadArt } from '../../ui/Rad'
import { ersteUebung, hatFigur, UebungsFigur } from '../../ui/UebungsFigur'
import { useSchliessen, Voll } from '../../ui/Voll'
import { zeigBlatt } from '../plan/blattStore'
import { dauer } from '../plan/texte'
import { speichereLauf, starteLauf, tausche, type Lauf } from './stand'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

/** Trainings-Modus: eine Übung nach der anderen, Pause, am Ende das Foto. */
export function TrainingPage() {
  const { m } = useMeine()
  if (!m) return null
  if (m.jetzt.stand !== 'offen' || !m.jetzt.t) return <Navigate to="/plan" replace />
  return <Voll id="tm" name={de.training.titel} ziel="/plan" klasse="" wisch={false}><Modus m={m} t={m.jetzt.t} /></Voll>
}

export const kgText = (v: number) => v.toLocaleString(de.common.gebiet)
const zehner = Object.fromEntries(Array.from({ length: 31 }, (_, i) => [i * 10, String(i * 10)]))
const KG: RadArt = { min: 0, max: 300, step: 2.5, px: 14, halb: 5, marken: zehner, name: de.training.gewicht, zahl: (v) => v, wort: () => '', text: (v) => `${kgText(v)} kg` }
const SEK: RadArt = { min: 5, max: 300, step: 5, px: 20, marken: { 15: '15', 30: '30', 60: '60', 90: '90', 120: '120', 180: '180', 240: '240', 300: '300' }, name: de.training.sekunden, zahl: (v) => v, wort: () => '', text: (v) => `${v} ${de.training.sekunden}` }
const WDH: RadArt = { min: 1, max: 50, px: 26, marken: { 1: '1', 5: '5', 8: '8', 12: '12', 15: '15', 20: '20', 25: '25', 30: '30', 40: '40', 50: '50' }, name: de.training.wiederholungen, zahl: (v) => v, wort: () => '', text: (v) => `${v} ${de.training.wiederholungen}` }

function Modus({ m, t }: { m: Meine; t: Einheit }) {
  const qc = useQueryClient(), navigate = useNavigate(), zu = useSchliessen(), protokolle = useProtokolle(m.uid)
  const [lauf, setLauf] = useState<Lauf>(() => starteLauf(t)), gespeichert = useRef(false)
  const setze = useCallback((fn: (l: Lauf) => Lauf) => setLauf((l) => fn(l)), [])
  useEffect(() => { speichereLauf(lauf); dispatchEvent(new Event('proof-training')) }, [lauf])

  // Bildschirm anlassen, solange trainiert wird
  useEffect(() => {
    let sperre: WakeLockSentinel | null = null
    const an = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then((s) => { sperre = s }, () => {}) }
    an()
    document.addEventListener('visibilitychange', an)
    return () => { document.removeEventListener('visibilitychange', an); void sperre?.release() }
  }, [])

  const schritt = lauf.l[lauf.i], ende = !schritt
  const saetze = lauf.log.filter((x): x is Satz => !!x), minuten = Math.max(1, Math.round((Date.now() - lauf.ab) / 60000))
  useEffect(() => {
    if (!ende || gespeichert.current) return
    gespeichert.current = true
    if (saetze.length && !qc.getQueryData<Protokoll[]>(['protokolle', m.uid])?.some((p) => p.id === lauf.id)) {
      void merkeProtokoll(qc, m.uid, { id: lauf.id, on_date: m.heute, name: t.name, sets: saetze, kg: bewegt(saetze), seconds: Math.round((Date.now() - lauf.ab) / 1000) })
    }
  }, [ende]) // eslint-disable-line react-hooks/exhaustive-deps

  const weiter = (satz: Satz | null) => setze((l) => {
    const log = [...l.log.slice(0, l.i), satz], i = l.i + 1
    const sek = satz ? pauseNach(l.l[l.i].z.wdh) : 0
    return { ...l, log, i, pause: sek && l.l[i] ? { bis: Date.now() + sek * 1000, ganz: sek } : undefined }
  })
  return (
    <>
      <div className="tm-kopf"><Balken lauf={lauf} /><button className="rund" aria-label={de.training.unterbrechen} onClick={zu}><Linie n="zu" /></button></div>
      <div className="tm-inhalt">
        {ende ? <Fertig saetze={saetze} minuten={minuten} onFoto={() => { speichereLauf(null); void navigate('/post', { replace: true }) }} />
          : lauf.pause ? <Pause key={lauf.i} lauf={lauf} setze={setze} />
            : schritt.z.g ? <Uebungssatz key={`${lauf.i} ${schritt.z.name}`} lauf={lauf} protokolle={protokolle.data ?? []} setze={setze} onFertig={weiter} />
              : <Abschluss z={schritt.z} s={schritt.s} schritt={t.art === 'kraft' ? null : [lauf.i + 1, lauf.l.length]} onFertig={() => weiter(null)} />}
      </div>
    </>
  )
}

function Balken({ lauf }: { lauf: Lauf }) {
  const uebungen = [...new Set(lauf.l.map((x) => x.z.name))]
  return (
    <div className="tm-balken" role="img" aria-label={de.training.stand(lauf.i, lauf.l.length)}>
      {uebungen.map((n) => {
        const alle = lauf.l.filter((x) => x.z.name === n).length, da = lauf.l.slice(0, lauf.i).filter((x) => x.z.name === n).length
        return <i key={n} style={{ '--v': da / alle } as React.CSSProperties} />
      })}
    </div>
  )
}

function Uebungssatz({ lauf, protokolle, setze, onFertig }: { lauf: Lauf; protokolle: Protokoll[]; setze: (fn: (l: Lauf) => Lauf) => void; onFertig: (s: Satz) => void }) {
  const { z, s } = lauf.l[lauf.i], halt = istHalten(z.name), schwer = mitGewicht(z.name)
  const vor = useMemo(() => vorgabe(z, protokolle), [z, protokolle])
  const w = lauf.werte[z.name] ?? { kg: vor.kg, wdh: vor.wdh }, was = !schwer && !lauf.werte[z.name]?.kg && lauf.was === 'kg' ? 'wdh' : lauf.was
  const [wahl, setWahl] = useState<'kg' | 'wdh'>(was), rad = wahl === 'kg' ? KG : halt ? SEK : WDH
  const stell = (v: number) => setze((l) => ({ ...l, was: wahl, werte: { ...l.werte, [z.name]: { ...w, [wahl]: v } } }))
  const fertige = lauf.log.filter((q, i): q is Satz => !!q && lauf.l[i].z.name === z.name)
  const tauschen = (alt: string, neu: Uebung) => setze((l) => tausche(l, alt, neu))
  const zuSchwer = () => zeigBlatt({ art: 'leichter', name: ersteUebung(z.name), tausche: tauschen })
  const soll = wort(z.wdh).replace(/\.$/, '') // „20 Sek.“ am Satzende hätte sonst zwei Punkte
  const tipp = !vor.letztes ? de.training.ersterTipp(soll, schwer) : vor.letztes.kg ? de.training.letztesMal(kgText(vor.letztes.kg), vor.letztes.wdh, vor.mehr, soll) : de.training.letztesMalOhne(vor.letztes.wdh, halt, soll)
  const paar = lauf.t.bloecke.find((b) => b.length > 1 && b.some((y) => y.name === z.name))?.filter((y) => y.name !== z.name && lauf.l.some((x) => x.z.name === y.name)).map((y) => wort(y.name)).join(', ')
  return (
    <>
      <h1>{wort(z.name)} <em>{de.training.satzVon(s, z.saetze)}</em></h1>
      <p className="tm-tipp">{paar && `${de.training.wechsel(paar)} `}{tipp}</p>
      {hatFigur(z.name) && (
        <div className="tm-bild">
          <button aria-label={de.plan.soGeht(wort(z.name))} onClick={() => zeigBlatt({ art: 'technik', name: ersteUebung(z.name), tausche: tauschen })}><UebungsFigur name={z.name} /></button>
          <button className="schwer" onClick={zuSchwer}>{de.training.zuSchwer}</button>
        </div>
      )}
      <div className="tm-saetze" aria-hidden="true">
        {Array.from({ length: z.saetze }, (_, k) => {
          const q = fertige[k]
          return <span key={k} className={q ? 'da' : k === s - 1 ? 'jetzt' : ''}>{q ? (q.halt ? `${q.wdh} s` : `${q.wdh}×`) : k + 1}{!!q?.kg && <small>{kgText(q.kg)} kg</small>}</span>
        })}
      </div>
      <div className="tm-werte" role="group" aria-label={de.training.einstellen}>
        {(['kg', 'wdh'] as const).map((k) => (
          <button key={k} aria-pressed={wahl === k} onClick={() => setWahl(k)}><b>{kgText(w[k])}</b><small>{k === 'kg' ? (schwer ? 'kg' : de.training.kgExtra) : halt ? de.training.sekunden : de.training.wiederholungen}</small></button>
        ))}
      </div>
      <Rad id="tmR" key={wahl} art={rad} wert={w[wahl]} onWert={stell} />
      <button className="haupt" onClick={() => onFertig({ name: z.name, kg: w.kg, wdh: w.wdh, ...(halt ? { halt } : {}) })}>{de.training.satzGeschafft}</button>
      <div className="tm-klein">
        <button className="textk" style={{ visibility: lauf.i ? undefined : 'hidden' }} onClick={() => setze((l) => ({ ...l, i: l.i - 1, log: l.log.slice(0, l.i - 1), pause: undefined }))}>{de.common.back}</button>
        {/* kleine Handys: oben ist kein Platz für das Bild */}
        {hatFigur(z.name) && <button className="textk schwer2" onClick={zuSchwer}>{de.training.zuSchwer}</button>}
        <button className="textk" onClick={() => setze((l) => ({ ...l, l: l.l.filter((y, i) => i < l.i || y.z.name !== z.name) }))}>{de.training.ueberspringen}</button>
      </div>
    </>
  )
}

/** Alles ohne Gewicht und Wiederholungen: Dehnen am Ende, oder die Schritte eines Laufs. */
function Abschluss({ z, s, schritt, onFertig }: { z: Uebung; s: number; schritt: [number, number] | null; onFertig: () => void }) {
  return (
    <>
      <h1>{wort(z.name)} <em>{!schritt ? de.training.zumAbschluss : z.saetze > 1 ? de.training.runde(s, z.saetze) : schritt[1] > 1 ? de.training.schritt(...schritt) : ''}</em></h1>
      {schritt ? <><p className="tm-dauer">{wort(z.wdh)}</p>{z.tipp && <p className="tm-tipp">{wort(z.tipp)}</p>}</> : <p className="tm-tipp">{de.training.reichen(wort(z.wdh))}</p>}
      <div style={{ margin: 'auto' }}><Figur groesse={170} /></div>
      <button className="haupt" onClick={onFertig}>{de.training.erledigt}</button><div className="tm-klein" />
    </>
  )
}

const U = 2 * Math.PI * 46
function Pause({ lauf, setze }: { lauf: Lauf; setze: (fn: (l: Lauf) => Lauf) => void }) {
  const p = lauf.pause!, n = lauf.l[lauf.i], [jetzt, setJetzt] = useState(Date.now)
  const aus = useCallback(() => setze((l) => ({ ...l, pause: undefined })), [setze])
  // nach der Uhr gerechnet, damit es auch nach gesperrtem Handy stimmt
  useEffect(() => {
    const tick = () => { if (Date.now() >= p.bis) { navigator.vibrate?.([90, 60, 90]); aus() } else setJetzt(Date.now()) }
    const uhr = setInterval(tick, 250)
    return () => clearInterval(uhr)
  }, [p.bis, aus])
  const r = Math.max(0, Math.ceil((p.bis - jetzt) / 1000))
  return (
    <>
      <div className="tm-pause">
        <div className="tm-uhr">
          <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" /><circle cx="50" cy="50" r="46" strokeDasharray={U} strokeDashoffset={U * (1 - Math.max(0, p.bis - jetzt) / 1000 / p.ganz)} /></svg>
          <Figur groesse={160} laune={r > 5 ? 'schlaf' : ''} />
        </div>
        <div className="tm-zeit" role="timer">{Math.floor(r / 60)}:{String(r % 60).padStart(2, '0')}</div>
        <p>{de.training.gleich} <b>{wort(n.z.name)}{n.z.g ? `, ${de.training.satz(n.s)}` : ''}</b></p>
      </div>
      <div className="tm-zwei">
        <button onClick={() => setze((l) => (l.pause ? { ...l, pause: { bis: l.pause.bis + 15000, ganz: l.pause.ganz + 15 } } : l))}>{de.training.mehrPause}</button>
        <button className="haupt" onClick={aus}>{de.training.pauseBeenden}</button>
      </div>
    </>
  )
}

function Fertig({ saetze, minuten, onFoto }: { saetze: Satz[]; minuten: number; onFoto: () => void }) {
  const kg = bewegt(saetze), box = useRef<HTMLDivElement>(null)
  useEffect(() => tempo(box.current, 1, 30), [])
  return (
    <>
      <h1>{saetze.length ? de.training.saetze(saetze.length) : de.training.alles} <em>{de.training.geschafft}</em></h1>
      <p className="tm-tipp">{kg ? de.training.bewegt(kgText(kg), dauer(minuten)) : de.training.inZeit(dauer(minuten))}</p>
      <div style={{ margin: 'auto' }} ref={box}><Figur groesse={210} laune="jubel" /></div>
      <p className="tm-tipp" style={{ textAlign: 'center', minHeight: 0 }}>{de.login.tagline}</p>
      <button className="haupt" onClick={onFoto}>{de.training.fotoMachen}</button><div className="tm-klein" />
    </>
  )
}
