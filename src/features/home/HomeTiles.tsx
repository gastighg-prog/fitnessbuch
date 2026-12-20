import { Link } from 'react-router-dom'
import type { LocalDate } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

const R = 16
const C = 2 * Math.PI * R

export function ProgressRing({ done, planned }: { done: number; planned: number }) {
  const share = planned > 0 ? Math.min(done / planned, 1) : 0
  return (
    <section className="card tile">
      <svg width="52" height="52" viewBox="0 0 40 40" aria-hidden="true" className="ring">
        <circle cx="20" cy="20" r={R} fill="none" stroke="var(--line)" strokeWidth="3" />
        {share > 0 && (
          <circle cx="20" cy="20" r={R} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round"
            strokeDasharray={`${share * C} ${C}`} transform="rotate(-90 20 20)" />
        )}
      </svg>
      {planned > 0 ? (
        <>
          <p className="tile-value">{de.home.ofPlanned(done, planned)}</p>
          <p className="muted tile-label">{de.home.trainings}</p>
        </>
      ) : (
        <>
          <Link to="/plan" className="tile-value">{de.home.noPlanShort}</Link>
          <p className="muted tile-label">{de.home.trainings}</p>
        </>
      )}
    </section>
  )
}

export function StreakTile({ weeks }: { weeks: number }) {
  return (
    <section className="card tile">
      <p className="tile-number">{weeks}</p>
      <p className="tile-value">{de.home.streakUnit(weeks)}</p>
      <p className="muted tile-label">{de.home.streakLabel}</p>
    </section>
  )
}

export function MonthDots({ dots, label }: { dots: { date: LocalDate; trained: boolean; isToday: boolean }[]; label: string }) {
  return (
    <section className="card">
      <p className="muted" style={{ margin: 0 }}>{label}</p>
      <div className="dots" role="img" aria-label={de.home.monthTrained(dots.filter((d) => d.trained).length)}>
        {dots.map((d) => <i key={d.date} className={[d.trained && 'on', d.isToday && 'today'].filter(Boolean).join(' ') || undefined} />)}
      </div>
    </section>
  )
}
