import { useState, type FormEvent } from 'react'
import type { LocalDate, SessionSlot } from '../../../shared/domain/types.ts'
import { weekdayOf } from '../../../shared/domain/week.ts'
import { Knopf } from '../../ui/Knopf'
import { de } from '../../i18n/de'
import { wort } from '../../i18n/sprache'

export function slotLabel(slot: SessionSlot, today: LocalDate): string {
  if (slot.date === today) return wort(slot.session.name)
  return (slot.date < today ? de.post.nachholen : de.post.vorziehen)(wort(slot.session.name), de.plan.weekdays[weekdayOf(slot.date) - 1])
}

export interface PostChoice { planSessionId: string | null; forDate: LocalDate | null; caption: string | null }

interface Props {
  slots: SessionSlot[] // bereits sortiert (openSlotsForPosting)
  today: LocalDate
  busy: boolean
  onSubmit: (c: PostChoice) => void
  onRetake: () => void
}

/** Wofür das Foto zählt. Vorausgewählt ist, was heute dran ist, sonst Verpasstes; Künftiges muss man selbst wählen. */
export function PostForm({ slots, today, busy, onSubmit, onRetake }: Props) {
  const [choice, setChoice] = useState<SessionSlot | null>(slots[0] && slots[0].date <= today ? slots[0] : null)
  const [caption, setCaption] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    onSubmit({ planSessionId: choice?.session.id ?? null, forDate: choice?.date ?? null, caption: caption.trim() || null })
  }
  const gleich = (s: SessionSlot) => choice?.session.id === s.session.id && choice.date === s.date
  return (
    <form onSubmit={submit}>
      {slots.length > 0 && (
        <>
        <p className="wofuer-frage" aria-hidden="true">{de.post.which}</p>
        <div className="wofuer" role="group" aria-label={de.post.which}>
          {slots.map((s) => <button type="button" key={s.session.id + s.date} aria-pressed={gleich(s)} onClick={() => setChoice(s)}>{slotLabel(s, today)}</button>)}
          <button type="button" aria-pressed={choice === null} onClick={() => setChoice(null)}>{de.post.extra}</button>
        </div>
        </>
      )}
      <input className="unterschrift" aria-label={de.post.caption} placeholder={de.post.caption} maxLength={200} value={caption} onChange={(e) => setCaption(e.target.value)} enterKeyHint="done" />
      <div className="wahl"><button type="button" className="glas" onClick={onRetake}>{de.post.retake}</button><Knopf type="submit" className="post" laeuft={busy}>{de.post.send}</Knopf></div>
    </form>
  )
}
