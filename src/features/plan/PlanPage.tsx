import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useSession } from '../auth/useSession'
import { currentSessions, usePlansOf, useSavePlan, useTemplates } from '../../lib/queries/plan'
import { useAllMembers } from '../../lib/queries/groups'
import { templateToDrafts, type SessionDraft } from '../../../shared/domain/plan.ts'
import type { Weekday } from '../../../shared/domain/types.ts'
import { today } from '../../lib/today'
import { weekdayOf } from '../../../shared/domain/week.ts'
import { PageHeader } from '../../ui/PageHeader'
import { SessionEditor } from './SessionEditor'
import { de } from '../../i18n/de'

const DAYS: Weekday[] = [1, 2, 3, 4, 5, 6, 7]

export function PlanPage() {
  const { user } = useSession()
  const uid = user!.id
  const plans = usePlansOf([uid])
  const templates = useTemplates()
  const members = useAllMembers()
  const save = useSavePlan(uid)
  const t = today()
  const current = useMemo(() => currentSessions(plans.data ?? [], uid, t), [plans.data, uid, t])
  const [drafts, setDrafts] = useState<SessionDraft[] | null>(null)
  const [saved, setSaved] = useState(false)
  const [params, setParams] = useSearchParams()
  const [focusIdx, setFocusIdx] = useState<number | null>(null)

  useEffect(() => {
    if (plans.data && drafts === null) {
      setDrafts(current.map((s) => ({ id: s.id, weekday: s.weekday, sport: s.sport, name: s.name, partnerIds: s.partnerIds })))
    }
  }, [plans.data, current, drafts])

  // Plus-Button: einmal eine leere Einheit für heute anlegen, dann den Parameter entfernen.
  // Der Merker verhindert Mehrfach-Anlage, solange die Navigation (Transition) noch aussteht.
  const neuHandled = useRef(false)
  useEffect(() => {
    if (params.get('neu') !== '1') { neuHandled.current = false; return }
    if (!drafts || neuHandled.current) return
    neuHandled.current = true
    setFocusIdx(drafts.length)
    setDrafts([...drafts, { weekday: weekdayOf(t), sport: 'kraft', name: '', partnerIds: [] }])
    setParams({}, { replace: true })
  }, [drafts, params, setParams, t])

  const partners = useMemo(() => {
    const seen = new Map<string, string>()
    for (const m of members.data ?? []) if (m.userId !== uid) seen.set(m.userId, m.displayName)
    return [...seen].map(([userId, displayName]) => ({ userId, displayName }))
  }, [members.data, uid])

  if (!drafts) return <p className="page muted">{de.common.loading}</p>

  const update = (i: number, d: SessionDraft) => { setSaved(false); setDrafts(drafts.map((x, j) => (j === i ? d : x))) }
  const remove = (i: number) => { setSaved(false); setDrafts(drafts.filter((_, j) => j !== i)) }
  const add = (weekday: Weekday) => { setSaved(false); setDrafts([...drafts, { weekday, sport: 'kraft', name: '', partnerIds: [] }]) }

  function applyTemplate(id: string) {
    const tpl = templates.data?.find((x) => x.id === id)
    if (tpl && window.confirm(de.plan.templateConfirm)) setDrafts(templateToDrafts(tpl.sessions))
  }

  const valid = drafts.every((d) => d.name.trim().length > 0)

  return (
    <main className="page">
      <PageHeader title={de.plan.title} plus />
      <label htmlFor="tpl">{de.plan.template}</label>
      <select id="tpl" value="" onChange={(e) => applyTemplate(e.target.value)}>
        <option value="">–</option>
        {templates.data?.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
      </select>
      {drafts.length === 0 && <p className="muted">{de.plan.empty}</p>}
      {DAYS.map((wd) => (
        <section key={wd}>
          <h3>{de.plan.weekdays[wd - 1]}</h3>
          {drafts.map((d, i) => d.weekday === wd && (
            <SessionEditor key={i} draft={d} autoFocus={i === focusIdx} partners={partners} onChange={(nd) => update(i, nd)} onRemove={() => remove(i)} />
          ))}
          <button type="button" className="secondary" onClick={() => add(wd)}>{de.plan.add}</button>
        </section>
      ))}
      <p>
        <button disabled={!valid || save.isPending}
          onClick={() => save.mutate({ current, next: drafts, today: t }, { onSuccess: () => { setSaved(true); setDrafts(null) } })}>
          {de.common.save}
        </button>
        {saved && <span className="muted"> {de.plan.saved}</span>}
        {save.isError && <span className="error"> {de.common.error}</span>}
      </p>
    </main>
  )
}
