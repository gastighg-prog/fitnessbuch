import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import saetze from '../../../shared/training/saetze.json'
import { lerneAus } from '../../../shared/training/verstehen.ts'
import { planHandlung, useMeine, type Meine } from '../../lib/meine'
import { jokerHandlung } from '../../lib/queries/jokers'
import { settingsOrDefault, useSettings } from '../../lib/queries/settings'
import { useProtokolle } from '../../lib/queries/protokoll'
import { supabase } from '../../lib/supabase'
import { ruhig } from '../../lib/thema'
import { useSession } from '../auth/useSession'
import { Figur, tempo } from '../../ui/Figur'
import { Linie } from '../../ui/icons'
import { hatFigur, UebungsKarte } from '../../ui/UebungsFigur'
import { useSchliessen, Voll } from '../../ui/Voll'
import { Gespraech } from './gespraech'
import type { CoachStart } from './anlass'
import { de } from '../../i18n/de'

lerneAus(saetze)

export function CoachPage() {
  const { m } = useMeine()
  if (!m) return null
  return <Voll id="co" name={de.coach.titel} ziel="/plan" klasse="seitlich"><Chat m={m} /></Voll>
}

function Chat({ m }: { m: Meine }) {
  const qc = useQueryClient(), navigate = useNavigate(), zu = useSchliessen(), name = useSession().profile?.display_name?.split(' ')[0] ?? ''
  const limit = settingsOrDefault(useSettings().data).jokerLimitPerMonth, protokolle = useProtokolle(m.uid).data ?? []
  const start = (useLocation().state as { start?: CoachStart } | null)?.start
  const figur = useRef<HTMLDivElement>(null), log = useRef<HTMLDivElement>(null), [text, setText] = useState('')
  // das Gespräch liest immer den neuesten Stand
  const jetzt = useRef({ m, limit, protokolle })
  jetzt.current = { m, limit, protokolle }

  const g = useMemo(() => new Gespraech({
    m: () => jetzt.current.m,
    handlung: () => planHandlung(qc, jetzt.current.m),
    joker: () => jokerHandlung(qc, jetzt.current.m, jetzt.current.limit),
    protokolle: () => jetzt.current.protokolle,
    geh: (w) => void navigate(w === 'plan' ? '/plan' : '/training', { replace: true }),
    gesicht: (k, lang = 0) => {
      const f = figur.current?.firstElementChild as HTMLElement | null
      if (!f) return
      f.classList.remove('denkt', 'redet'); void f.offsetWidth; f.classList.add(k)
      f.style.setProperty('--r', String(Math.max(1, Math.min(5, Math.round(lang / 22)))))
      tempo(f, k === 'denkt' ? 13 : 1)
    },
    hatFigur,
    merkeSatz: (sentence) => void supabase.from('coach_sentences').insert({ sentence: sentence.slice(0, 200) }).then(() => {}, () => {}),
    warte: (ms) => new Promise((r) => setTimeout(r, ruhig() ? 0 : ms)),
  }), [qc, navigate])
  const stand = useSyncExternalStore(g.abo, g.stand)
  useEffect(() => { g.start(start); return () => g.ende() }, [g, start])

  // neue Nachrichten ins Bild, auch wenn die Tastatur Platz wegnimmt; eine Übungskarte von oben an
  const insBild = () => {
    const l = log.current!, letzte = l.querySelector<HTMLElement>('.uk:last-of-type')
    const oben = letzte && !letzte.nextElementSibling ? letzte.offsetTop - l.offsetTop - 10 : l.scrollHeight
    l.scrollTo?.({ top: oben, behavior: ruhig() ? 'auto' : 'smooth' })
  }
  useLayoutEffect(insBild, [stand])
  useEffect(() => {
    if (typeof ResizeObserver !== 'function') return
    const beob = new ResizeObserver(insBild)
    beob.observe(log.current!)
    return () => beob.disconnect()
  }, [])

  function senden(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    void g.schreib(text)
    setText('')
  }
  return (
    <div className={`co-innen${g.laeuft ? ' laeuft' : ''}`}>
      <button className="rund" aria-label={de.coach.schliessen} onClick={zu}><Linie n="zu" /></button>
      <div className="co-oben">
        <div className="co-rund" ref={figur}><Figur groesse={246} /></div>
        <h2 className="co-frage">{de.coach.hey(name)} <em>{de.coach.wasIstLos}</em></h2><p className="co-sub">{de.coach.unter}</p>
      </div>
      <div className="co-log" role="log" ref={log}>
        {g.log.map((e) => (
          e.art === 'uebung' ? <UebungsKarte key={e.id} name={e.name} />
            : e.art === 'karte' ? (
              <div key={e.id} className="vor">
                <h3>{e.karte.name}</h3>{e.karte.unter && <p>{e.karte.unter}</p>}
                <ul>{e.karte.zeilen.slice(0, 6).map(([a, b]) => (b === undefined ? <li key={a} className="eins"><b>{a}</b></li> : <li key={a}><s>{a}</s><Linie n="weiter" /><b>{b}</b></li>))}</ul>
                {e.karte.zeilen.length > 6 && <p>{de.coach.weitere(e.karte.zeilen.length - 6)}</p>}
                {e.karte.offen && <button className="haupt" onClick={e.karte.ja}>{de.coach.uebernehmen}</button>}
              </div>
            ) : <div key={e.id} className={`bl${e.art === 'ich' ? ' ich3' : ''}`}>{e.text}</div>
        ))}
        {g.tippt && <div className="bl tippt" aria-hidden="true"><i /><i /><i /></div>}
      </div>
      <div className="co-wahl">{g.wahl.filter(([t]) => t !== de.coach.uebernehmen).map(([t], i) => <button key={t} onClick={() => g.waehle(i)}>{t}</button>)}</div>
      <form className="co-feld" onSubmit={senden}>
        <input className="feld" value={text} onChange={(e) => setText(e.target.value)} maxLength={200} placeholder={de.coach.feld} aria-label={de.coach.feldName} autoComplete="off" enterKeyHint="send" />
        <button aria-label={de.coach.senden}><Linie n="senden" /></button>
      </form>
    </div>
  )
}
