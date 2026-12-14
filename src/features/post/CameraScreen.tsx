import { useEffect, useRef, useState } from 'react'
import { browserCameraDeps, captureDual, openBackCamera, stopStream } from '../../lib/camera'
import { de } from '../../i18n/de'

interface Props {
  withSelfieDefault: boolean
  onCaptured: (r: { back: Blob; front: Blob | null }) => void
}

type Phase = 'starting' | 'ready' | 'selfie' | 'error'

export function CameraScreen({ withSelfieDefault, onCaptured }: Props) {
  const video = useRef<HTMLVideoElement>(null)
  const stream = useRef<MediaStream | null>(null)
  const [phase, setPhase] = useState<Phase>('starting')
  const [error, setError] = useState<string | null>(null)
  const [withSelfie, setWithSelfie] = useState(withSelfieDefault)

  useEffect(() => {
    let cancelled = false
    openBackCamera()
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
    return () => {
      cancelled = true
      if (stream.current) stopStream(stream.current)
    }
  }, [])

  async function shoot() {
    if (!stream.current || !video.current) return
    const s = stream.current
    stream.current = null
    const v = video.current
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

  if (phase === 'error') return <p className="page error" role="alert">{error}</p>

  return (
    <div style={{ position: 'relative' }}>
      <video ref={video} playsInline muted style={{ width: '100%', borderRadius: 16, background: '#000', aspectRatio: '3 / 4', objectFit: 'cover' }} />
      {phase === 'starting' && <p className="muted">{de.camera.starting}</p>}
      {phase === 'selfie' && <p style={{ position: 'absolute', top: 16, width: '100%', textAlign: 'center' }}>{de.camera.smile}</p>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
        <label style={{ display: 'inline-flex', gap: 6 }}>
          <input type="checkbox" style={{ width: 'auto' }} checked={withSelfie} onChange={(e) => setWithSelfie(e.target.checked)} />
          {de.post.withSelfie}
        </label>
        <button aria-label={de.camera.shutter} disabled={phase !== 'ready'} onClick={shoot}
          style={{ width: 72, height: 72, borderRadius: '50%', border: '4px solid #fff' }} />
      </div>
    </div>
  )
}
