import { de } from '../../i18n/de'

export function PendingBanner({ count, dropped, onDismiss }: { count: number; dropped: string | null; onDismiss: () => void }) {
  if (count === 0 && !dropped) return null
  return (
    <>
      {count > 0 && <section className="hinweis" role="status">{de.post.wartet(count)}</section>}
      {dropped && (
        <section className="hinweis fehlt2" role="alert">
          {de.post.verworfen(dropped)}<br /><button className="leise" onClick={onDismiss}>{de.common.ok}</button>
        </section>
      )}
    </>
  )
}
