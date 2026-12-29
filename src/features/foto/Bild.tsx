import { kleinPfad, usePhotoUrl } from '../../lib/queries/book'
import { useStempel } from '../../lib/queries/stempel'
import { useAllMembers } from '../../lib/queries/groups'
import { useSession } from '../auth/useSession'
import type { Post } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

/** Foto eines Posts als einfaches Bild; leer, solange der Link noch lädt. `gross` nur, wo es den ganzen Bildschirm füllt. */
export function Bild({ post, alt = '', className, gross }: { post: Pick<Post, 'backPath'>; alt?: string; className?: string; gross?: boolean }) {
  const url = usePhotoUrl(gross ? post.backPath : kleinPfad(post.backPath))
  return url.data ? <img src={url.data} alt={alt} className={className} draggable={false} loading={gross ? undefined : 'lazy'} decoding="async" /> : null
}

const ORTE: [string, number][] = [['right:6%;top:15%', 9], ['left:7%;top:27%', -11], ['right:12%;top:38%', -6], ['left:9%;top:13%', 7]]
const stelle = (s: string) => Object.fromEntries(s.split(';').map((x) => x.split(':'))) as Record<string, string>

/** Stempel quer über einem Foto; neuVon knallt frisch auf. */
export function StempelAuf({ postId, neuVon }: { postId: string; neuVon?: string | null }) {
  const alle = useStempel().data ?? [], leute = useAllMembers().data ?? [], ich = useSession().user?.id
  return (
    <>
      {alle.filter((s) => s.postId === postId).slice(-4).map((s, i) => {
        const [wo, r] = ORTE[i % 4]
        return (
          <span key={s.userId + s.kind} className={`stp${s.userId === neuVon ? ' schlag' : ''}`} style={{ ...stelle(wo), '--r': `${r}deg` } as React.CSSProperties}>
            <b>{de.stempel[s.kind]}</b><small>{s.userId === ich ? de.stempel.vonDir : leute.find((m) => m.userId === s.userId)?.displayName ?? '?'}</small>
          </span>
        )
      })}
    </>
  )
}
