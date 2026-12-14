import type { Post } from '../../../shared/domain/types.ts'
import { Photo } from './Photo'
import { de } from '../../i18n/de'

export function PhotoView({ post, title, author, onClose }: { post: Post; title: string; author: string; onClose: () => void }) {
  const time = new Date(post.createdAt).toLocaleString('de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
  return (
    <div role="dialog" aria-modal="true" onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.9)', zIndex: 10, overflow: 'auto' }}>
      <div className="page" onClick={(e) => e.stopPropagation()}>
        <Photo post={post} size="full" />
        <p><strong>{author}</strong> · {title}<br /><span className="muted">{time}</span></p>
        {post.caption && <p>{post.caption}</p>}
        <button className="secondary" onClick={onClose}>{de.book.close}</button>
      </div>
    </div>
  )
}
