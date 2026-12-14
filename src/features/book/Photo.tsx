import { usePhotoUrl } from '../../lib/queries/book'
import type { Post } from '../../../shared/domain/types.ts'

/** Rückfoto mit kleinem Selfie oben links. */
export function Photo({ post, size }: { post: Post; size: 'thumb' | 'full' }) {
  const back = usePhotoUrl(post.backPath)
  const front = usePhotoUrl(post.frontPath)
  const thumb = size === 'thumb'
  return (
    <div style={{ position: 'relative', width: thumb ? 44 : '100%', aspectRatio: '3 / 4', borderRadius: thumb ? 8 : 16, overflow: 'hidden', background: '#222' }}>
      {back.data && <img src={back.data} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
      {front.data && (
        <img src={front.data} alt="" style={{
          position: 'absolute', top: thumb ? 2 : 12, left: thumb ? 2 : 12, width: '30%', aspectRatio: '3 / 4',
          objectFit: 'cover', borderRadius: thumb ? 3 : 10, border: `${thumb ? 1 : 2}px solid #000`,
        }} />
      )}
    </div>
  )
}
