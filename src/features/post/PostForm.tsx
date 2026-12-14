import { useState, type FormEvent } from 'react'
import type { LocalDate, SessionSlot } from '../../../shared/domain/types.ts'
import { weekdayOf } from '../../../shared/domain/week.ts'
import { de } from '../../i18n/de'

export function slotLabel(slot: SessionSlot, today: LocalDate): string {
  const base = `${de.plan.weekdaysShort[weekdayOf(slot.date) - 1]} · ${slot.session.name}`
  return slot.date === today ? base : `${de.post.alternate} ${base}`
}

export interface PostChoice { planSessionId: string | null; forDate: LocalDate | null; caption: string | null }

interface Props {
  slots: SessionSlot[] // bereits sortiert (openSlotsForPosting)
  today: LocalDate
  busy: boolean
  onSubmit: (c: PostChoice) => void
}

const EXTRA = '__extra__'

export function PostForm({ slots, today, busy, onSubmit }: Props) {
  const key = (s: SessionSlot) => `${s.session.id}|${s.date}`
  const [choice, setChoice] = useState(slots[0] ? key(slots[0]) : EXTRA)
  const [caption, setCaption] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const slot = slots.find((s) => key(s) === choice)
    onSubmit({
      planSessionId: slot?.session.id ?? null,
      forDate: slot?.date ?? null,
      caption: caption.trim() || null,
    })
  }

  return (
    <form onSubmit={submit} className="card">
      <label htmlFor="which">{de.post.which}</label>
      <select id="which" value={choice} onChange={(e) => setChoice(e.target.value)}>
        {slots.map((s) => <option key={key(s)} value={key(s)}>{slotLabel(s, today)}</option>)}
        <option value={EXTRA}>{de.post.extra}</option>
      </select>
      <label htmlFor="caption">{de.post.caption}</label>
      <input id="caption" maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} />
      <p><button type="submit" disabled={busy}>{de.post.send}</button></p>
    </form>
  )
}
