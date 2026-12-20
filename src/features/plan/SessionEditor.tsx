import type { SessionDraft } from '../../../shared/domain/plan.ts'
import type { Sport } from '../../../shared/domain/types.ts'
import { de } from '../../i18n/de'

const SPORTS: Sport[] = ['kraft', 'laufen', 'schwimmen', 'rad', 'sonstiges']

interface Props {
  draft: SessionDraft
  partners: { userId: string; displayName: string }[]
  onChange: (d: SessionDraft) => void
  onRemove: () => void
  autoFocus?: boolean
}

export function SessionEditor({ draft, partners, onChange, onRemove, autoFocus }: Props) {
  const idBase = `s-${draft.id ?? Math.random().toString(36).slice(2)}`
  return (
    <div className="card">
      <label htmlFor={`${idBase}-sport`}>{de.plan.sport}</label>
      <select id={`${idBase}-sport`} value={draft.sport} onChange={(e) => onChange({ ...draft, sport: e.target.value as Sport })}>
        {SPORTS.map((s) => <option key={s} value={s}>{de.plan.sports[s]}</option>)}
      </select>
      <label htmlFor={`${idBase}-name`}>{de.plan.name}</label>
      <input id={`${idBase}-name`} autoFocus={autoFocus} maxLength={60} value={draft.name} placeholder="z. B. Push, 5 km locker"
        onChange={(e) => onChange({ ...draft, name: e.target.value })} />
      {partners.length > 0 && (
        <fieldset style={{ border: 0, padding: 0 }}>
          <legend className="muted">{de.plan.together}</legend>
          {partners.map((p) => (
            <label key={p.userId} style={{ display: 'inline-flex', gap: 4, marginRight: 12 }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={draft.partnerIds.includes(p.userId)}
                onChange={(e) => onChange({
                  ...draft,
                  partnerIds: e.target.checked ? [...draft.partnerIds, p.userId] : draft.partnerIds.filter((x) => x !== p.userId),
                })} />
              {p.displayName}
            </label>
          ))}
        </fieldset>
      )}
      <p><button type="button" className="secondary" onClick={onRemove}>{de.plan.remove}</button></p>
    </div>
  )
}
