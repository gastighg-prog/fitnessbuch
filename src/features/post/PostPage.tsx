import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useSession } from '../auth/useSession'
import { usePlansOf } from '../../lib/queries/plan'
import { sendPost, useActivity } from '../../lib/queries/posts'
import { useSettings } from '../../lib/queries/settings'
import { enqueue, flush } from '../../lib/outbox'
import { today as getToday } from '../../lib/today'
import { addDays, weekStart } from '../../../shared/domain/week.ts'
import { openSlotsForPosting, weekSlots } from '../../../shared/domain/status.ts'
import { CameraScreen } from './CameraScreen'
import { PostForm, type PostChoice } from './PostForm'
import { de } from '../../i18n/de'

export function PostPage() {
  const { user } = useSession()
  const uid = user!.id
  const navigate = useNavigate()
  const qc = useQueryClient()
  const today = getToday()
  const ws = weekStart(today)
  const plans = usePlansOf([uid])
  const activity = useActivity([uid], ws, addDays(ws, 6))
  const settings = useSettings()
  const [photos, setPhotos] = useState<{ back: Blob; front: Blob | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)

  const slots = useMemo(() => {
    if (!plans.data || !activity.data) return []
    const all = weekSlots(plans.data, activity.data.posts, activity.data.jokers, uid, ws, today, '0000-01-01')
    return openSlotsForPosting(all, today)
  }, [plans.data, activity.data, uid, ws, today])

  const preview = useMemo(() => (photos ? URL.createObjectURL(photos.back) : null), [photos])

  async function submit(c: PostChoice) {
    if (!photos) return
    setBusy(true)
    await enqueue({ clientId: crypto.randomUUID(), userId: uid, back: photos.back, front: photos.front, takenOn: today, ...c })
    await flush(sendPost)
    await qc.invalidateQueries({ queryKey: ['activity'] })
    setBusy(false)
    if (navigator.onLine) navigate('/')
    else setNote(de.post.queued)
  }

  if (!settings.data) return <p className="page muted">{de.common.loading}</p>

  return (
    <main className="page">
      <h1>{de.post.title}</h1>
      {!photos ? (
        <CameraScreen withSelfieDefault={settings.data.dualPhotoDefault} onCaptured={setPhotos} />
      ) : (
        <>
          {preview && <img src={preview} alt="" style={{ width: '100%', borderRadius: 16 }} />}
          <p><button className="secondary" onClick={() => setPhotos(null)}>{de.post.retake}</button></p>
          <PostForm slots={slots} today={today} busy={busy} onSubmit={submit} />
          {note && <p className="muted">{note}</p>}
        </>
      )}
    </main>
  )
}
