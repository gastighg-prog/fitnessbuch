import { useEffect, useRef, useState } from 'react'
import { browserCameraDeps, captureDual, openBackCamera, stopStream } from '../../lib/camera'
import { ruhig } from '../../lib/thema'
import { Linie } from '../../ui/icons'
import { useSchliessen } from '../../ui/Voll'
import { Sucher } from '../home/HomePage'
import { de } from '../../i18n/de'

interface Props {
  withSelfieDefault: boolean
  onCaptured: (r: { back: Blob; front: Blob | null }) => void
}

type Phase = 'starting' | 'ready' | 'selfie' | 'error'

export function CameraScreen({ withSelfieDefault, onCaptured }: Props) {
  const video = useRef<HTMLVideoElement>(null), blitz = useRef<HTMLDivElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [phase, setPhase] = useState<Phase>('starting')
  const [error, setError] = useState<string | null>(null)
  const [withSelfie, setWithSelfie] = useState(withSelfieDefault)
  const zu = useSchliessen()

  useEffect(() => {
    let cancelled = false
    const an = () => openBackCamera()
      .then(async (s) => {
        if (cancelled) return stopStream(s)
        stream.current = s
        if (video.current) {
          video.current.srcObject = s
          await video.current.play().catch(() => {})
        }
        setPhase('ready')
      })
      .catch((e: Error) => {
        if (cancelled) return
        setError(e.name === 'NotAllowedError' || e.name === 'SecurityError' ? de.camera.denied : de.camera.unavailable)
        setPhase('error')
      })
    void an()
    // nach einem Anruf oder einer anderen App ist die Kamera manchmal weg und das Bild bliebe schwarz
    const zurueck = () => {
      if (document.visibilityState !== 'visible' || !stream.current) return
      if (stream.current.getVideoTracks()[0]?.readyState === 'ended') { setPhase('starting'); void an() }
      else void video.current?.play().catch(() => {})
    }
    document.addEventListener('visibilitychange', zurueck)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', zurueck)
      if (stream.current) stopStream(stream.current)
    }
  }, [])

  async function shoot() {
    if (!stream.current || !video.current) return
    const s = stream.current
    stream.current = null
    const v = video.current
    if (!ruhig()) blitz.current?.animate?.([{ opacity: 0.95 }, { opacity: 0 }], { duration: 420, easing: 'ease-out' })
    navigator.vibrate?.(12)
    try {
      const result = await captureDual(s, browserCameraDeps(v), {
        withSelfie,
        // Frontkamera sofort zeigen, damit sie während der Sekunde scharf stellt und belichtet
        onSwitch: (front) => {
          v.srcObject = front
          void v.play().catch(() => {})
          setPhase('selfie')
        },
      })
      onCaptured(result)
    } catch {
      setError(de.camera.unavailable)
      setPhase('error')
    }
  }

  return (
    <>
      {phase !== 'error' && <video ref={video} playsInline muted className={phase === 'selfie' ? 'gespiegelt' : undefined} />}
      {phase !== 'error' && <Sucher />}
      <div className="oben"><span>{phase === 'starting' ? de.camera.starting : ''}</span><button className="rund" aria-label={de.camera.close} onClick={zu}><Linie n="zu" /></button></div>
      <div className="unten">
        {phase === 'error' ? <p role="alert">{error}</p> : (
          <>
            <p role="status">{phase === 'selfie' ? de.camera.smile : de.camera.zeig}</p>
            <button className="ausloeser" aria-label={de.camera.shutter} disabled={phase !== 'ready'} onClick={shoot} />
            <button className="mitselfie" role="switch" aria-checked={withSelfie} disabled={phase === 'selfie'} onClick={() => setWithSelfie(!withSelfie)}>{de.post.withSelfie}<span className="schalt" /></button>
          </>
        )}
      </div>
      <div className="blitz" ref={blitz} />
    </>
  )
}
