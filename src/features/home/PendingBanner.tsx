export function PendingBanner({ count, dropped, onDismiss }: { count: number; dropped: string | null; onDismiss: () => void }) {
  if (count === 0 && !dropped) return null
  return (
    <section className="card">
      {count > 0 && <p style={{ margin: 0 }}>{count === 1 ? '1 Post wartet' : `${count} Posts warten`} auf Versand …</p>}
      {dropped && (
        <p className="error" role="alert" style={{ margin: 0 }}>
          Ein Post konnte nicht gespeichert werden: {dropped}{' '}
          <button className="secondary" onClick={onDismiss}>OK</button>
        </p>
      )}
    </section>
  )
}
