import { useState } from 'react'
import { usePush, setNotifyPosts } from './usePush'
import { useSession } from '../auth/useSession'
import { de } from '../../i18n/de'

export function PushSettings() {
  const { user } = useSession()
  const { status, subscribe } = usePush(user?.id)
  const [posts, setPosts] = useState(true)
  return (
    <section className="card">
      {status === 'off' && <button onClick={subscribe}>{de.push.enable}</button>}
      {status === 'on' && (
        <>
          <p style={{ marginTop: 0 }}>{de.push.enabled}</p>
          <label style={{ display: 'inline-flex', gap: 6 }}>
            <input type="checkbox" style={{ width: 'auto' }} checked={posts}
              onChange={(e) => { setPosts(e.target.checked); if (user) void setNotifyPosts(user.id, e.target.checked) }} />
            {de.push.notifyPosts}
          </label>
        </>
      )}
      {status === 'denied' && <p className="muted">{de.push.denied}</p>}
      {status === 'unsupported' && <p className="muted">{de.push.unsupported}</p>}
    </section>
  )
}
