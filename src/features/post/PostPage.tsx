import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/useSession'
import { usePlansOf } from '../../lib/queries/plan'
import { useActivity } from '../../lib/queries/posts'
import { settingsOrDefault, useSettings } from '../../lib/queries/settings'
import { bisSonntag } from '../../lib/meine'
import { kleinPfad } from '../../lib/queries/book'
import { enqueue } from '../../lib/outbox'
import { sendPending } from '../../lib/sync'
import { today as getToday } from '../../lib/today'
import { weekStart } from '../../../shared/domain/week.ts'
import type { Joker, Post } from '../../../shared/domain/types.ts'
import { openSlotsForPosting, weekSlots } from '../../../shared/domain/status.ts'
import { Voll } from '../../ui/Voll'
import { toast } from '../../ui/toast'
import { CameraScreen } from './CameraScreen'
import { PostForm, type PostChoice } from './PostForm'
import { fliege } from './flug'
import { de } from '../../i18n/de'

export function PostPage() {
  return <Voll id="cam" name={de.post.title} ziel="/" klasse="" wisch={false}><Aufnahme /></Voll>
}

function Aufnahme() {
  const uid = useSession().user!.id
  const navigate = useNavigate(), qc = useQueryClient(), today = getToday(), ws = weekStart(today)
  const zeitraum = bisSonntag(today)
  const plans = usePlansOf([uid]), activity = useActivity([uid], ...zeitraum), settings = useSettings()
  const [photos, setPhotos] = useState<{ back: Blob; front: Blob | null } | null>(null)
  const [busy, setBusy] = useState(false)

  const slots = useMemo(() => {
    if (!plans.data || !activity.data) return []
    const all = weekSlots(plans.data, activity.data.posts, activity.data.jokers, uid, ws, today, '0000-01-01')
    return openSlotsForPosting(all, today)
  }, [plans.data, activity.data, uid, ws, today])

  const preview = useMemo(() => (photos ? URL.createObjectURL(photos.back) : null), [photos])
  const vorne = useMemo(() => (photos?.front ? URL.createObjectURL(photos.front) : null), [photos])
  useEffect(() => () => { if (vorne) URL.revokeObjectURL(vorne) }, [vorne])

  async function submit(c: PostChoice) {
    if (!photos || !preview) return
    setBusy(true)
    const clientId = crypto.randomUUID()
    try {
      await enqueue({ clientId, userId: uid, back: photos.back, front: photos.front, takenOn: today, ...c })
    } catch {
      setBusy(false)
      toast(de.post.nichtGespeichert)
      return
    }
    // sofort zeigen, auch ohne Netz; der Server bestätigt später
    const erstes = !activity.data?.posts.length, backPath = `${uid}/${clientId}/back.jpg`
    qc.setQueryData(['photo', backPath], preview); qc.setQueryData(['photo', kleinPfad(backPath)], preview)
    qc.setQueryData<{ posts: Post[]; jokers: Joker[] }>(['activity', [uid], ...zeitraum], (alt) => ({
      posts: [...(alt?.posts ?? []), { id: clientId, userId: uid, takenOn: today, planSessionId: c.planSessionId, forDate: c.forDate, caption: c.caption, createdAt: new Date().toISOString(), backPath, frontPath: null }],
      jokers: alt?.jokers ?? [],
    }))
    const flug = fliege(preview, erstes)
    void navigate('/', { replace: true })
    await flug
    if (erstes) toast(de.post.erstes)
    await sendPending()
    await qc.invalidateQueries({ queryKey: ['activity'] })
  }

  if (!photos) return <CameraScreen withSelfieDefault={settingsOrDefault(settings.data).dualPhotoDefault} onCaptured={setPhotos} />
  return (
    <>
      {preview && <img src={preview} alt={de.post.vorschau} className="gross" />}
      {vorne && <span className="selfie"><img src={vorne} alt={de.post.selfie} /></span>}
      <div className="unten">
        {plans.data && activity.data
          ? <PostForm slots={slots} today={today} busy={busy} onSubmit={submit} onRetake={() => setPhotos(null)} />
          : <p role="status">{de.post.waitingForPlan}</p>}
      </div>
    </>
  )
}
