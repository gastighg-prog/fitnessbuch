import { useMemo } from 'react'
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useSession } from '../features/auth/useSession'
import { serie, wochentage, type Tag } from '../../shared/domain/tage.ts'
import { ownStats } from '../../shared/domain/stats.ts'
import { addDays, weekStart } from '../../shared/domain/week.ts'
import type { Joker, LocalDate, PlanSession, Post } from '../../shared/domain/types.ts'
import { abWann, dauerplan, ersetzeTage, ersetzeUeberall, nimmDazu, nurDieseWoche, planFenster, tauscheTage, wendeAn, type Einheit, type PlanAenderung, type TagWechsel } from '../../shared/training/plan.ts'
import { ladePlaene, usePlansOf } from './queries/plan'
import { useActivity } from './queries/posts'
import { speichereVorlieben, STANDARD_VORLIEBEN, useVorlieben, type Vorlieben } from './queries/vorlieben'
import { supabase } from './supabase'
import { toast } from '../ui/toast'
import { today } from './today'
import { de } from '../i18n/de'
import type { Json } from './database.types'

/** Alles Eigene für Home, Plan, Coach und Account: Woche, Serie, Fotos, Vorlieben. */
export interface Meine {
  uid: string
  heute: LocalDate
  tage: Tag[]
  /** der Tag heute */
  jetzt: Tag
  fertig: boolean
  serie: { done: number; planned: number; voll: boolean; wochen: number }
  stats: ReturnType<typeof ownStats>
  plans: PlanSession[]
  posts: Post[]
  jokers: Joker[]
  /** Plan auf Dauer, auch während eines vorübergehenden Plans */
  basis: Einheit[]
  vorlieben: Vorlieben
  sonder: Vorlieben['sonder']
  /** noch nie eingerichtet und kein Plan da */
  neu: boolean
}

const schluesselPlan = (uid: string) => ['plans', [uid]]
/** Zeitraum aller eigenen Trainings; überall gleich, damit nur einmal geladen wird */
export const bisSonntag = (heute: LocalDate): [LocalDate, LocalDate] => ['2000-01-01', addDays(weekStart(heute), 6)]

export function rechne(uid: string, heute: LocalDate, plans: PlanSession[], posts: Post[], jokers: Joker[], v: Vorlieben | null): Meine {
  const tage = wochentage(plans, posts, jokers, uid, heute), jetzt = tage.find((t) => t.date === heute)!
  const sonder = v?.sonder && v.sonder.bis >= heute ? v.sonder : null
  return {
    uid, heute, tage, jetzt, fertig: jetzt.stand === 'fertig', serie: serie(plans, posts, jokers, uid, heute), stats: ownStats(posts, plans, jokers, uid, heute),
    plans, posts, jokers, basis: dauerplan(plans), vorlieben: v ?? STANDARD_VORLIEBEN, sonder, neu: !v && plans.length === 0,
  }
}

export function useMeine(): { m: Meine | null; fehler: boolean } {
  const uid = useSession().user?.id
  const heute = today()
  const ids = useMemo(() => (uid ? [uid] : []), [uid])
  const plans = usePlansOf(ids), akt = useActivity(ids, ...bisSonntag(heute)), v = useVorlieben(uid)
  const m = useMemo(
    () => (uid && plans.data && akt.data && v.data !== undefined ? rechne(uid, heute, plans.data, akt.data.posts, akt.data.jokers, v.data) : null),
    [uid, heute, plans.data, akt.data, v.data],
  )
  return { m, fehler: !m && (plans.isError || akt.isError || v.isError) }
}

/* ---------- Plan ändern ----------
   Eine Änderung nach der anderen: jede rechnet mit dem Stand, den die vorige hinterlassen hat. */
let kette: Promise<unknown> = Promise.resolve()

const ladeNeu = (qc: QueryClient, uid: string) => qc.fetchQuery({ queryKey: schluesselPlan(uid), queryFn: () => ladePlaene([uid]), staleTime: 0, retry: false })

function schreibe(qc: QueryClient, uid: string, rechneAus: (eigene: PlanSession[]) => PlanAenderung): Promise<boolean> {
  const key = schluesselPlan(uid)
  const lauf = kette.then(async (): Promise<boolean> => {
    const stand = qc.getQueryState(key)
    try {
      // Aus dem Zwischenspeicher vom letzten Mal oder von einem anderen Gerät überholt: erst nachsehen, sonst entstehen doppelte Trainings
      if (!stand?.data || stand.isInvalidated || Date.now() - stand.dataUpdatedAt > 60_000) await ladeNeu(qc, uid)
    } catch { toast(de.plan.nichtGespeichert); return false }
    const eigene = qc.getQueryData<PlanSession[]>(key) ?? [], a = rechneAus(eigene)
    if (!a.close.length && !a.remove.length && !a.rows.length) return true
    await qc.cancelQueries({ queryKey: key })
    qc.setQueryData(key, wendeAn(eigene, a, uid))
    const { error } = await supabase.rpc('change_plan', { close_ids: a.close, close_on: a.closeOn, remove_ids: a.remove, new_rows: a.rows as unknown as Json })
    if (error) {
      qc.setQueryData(key, eigene)
      void qc.invalidateQueries({ queryKey: key, exact: true })
      toast(de.plan.nichtGespeichert)
      return false
    }
    // echte Kennungen holen, sonst trifft die nächste Änderung ins Leere
    await ladeNeu(qc, uid).catch(() => qc.invalidateQueries({ queryKey: key, exact: true }))
    void qc.invalidateQueries({ queryKey: ['plans'], predicate: (q) => (q.queryKey[1] as string[]).length > 1 })
    return true
  })
  kette = lauf.catch(() => {})
  return lauf
}

/** Erster Plan und Vorlieben nach dem Einrichten. */
export async function richteEin(qc: QueryClient, uid: string, v: Vorlieben, plan: Einheit[]): Promise<void> {
  // erst nachsehen, was da ist: ein zweiter Versuch darf keinen doppelten Plan anlegen
  await ladeNeu(qc, uid)
  if (!(await schreibe(qc, uid, (e) => planFenster(e, today(), null, plan)))) throw new Error('plan')
  await speichereVorlieben(qc, uid, v)
}

/** Änderungen am eigenen Plan. Heute zählt mit, solange heute noch kein Foto da ist. */
export function planHandlung(qc: QueryClient, m: Pick<Meine, 'uid' | 'heute' | 'fertig' | 'sonder'>) {
  const ab = abWann(m.heute, m.fertig), { uid } = m
  const vor = (teil: Partial<Vorlieben>) => speichereVorlieben(qc, uid, teil).catch(() => toast(de.plan.nichtGespeichert))
  return {
    ab,
    vorlieben: vor,
    /** einzelne Trainings: im Dauerplan für immer, im vorübergehenden Plan bis zu dessen Ende */
    tage: (wechsel: TagWechsel[]) => schreibe(qc, uid, (e) => ersetzeTage(e, ab, wechsel)),
    /** jedes Training, das noch kommt */
    ueberall: (fn: (t: Einheit) => Einheit) => schreibe(qc, uid, (e) => ersetzeUeberall(e, ab, fn)),
    /** neues Training; `ende` nur, um etwas Gelöschtes genau so zurückzuholen */
    dazu: (neu: Einheit, ende: LocalDate | null = m.sonder?.bis ?? null) => schreibe(qc, uid, (e) => nimmDazu(e, ab, ende, neu)),
    tausche: (von: number, nach: number) => schreibe(qc, uid, (e) => tauscheTage(e, ab, m.sonder?.bis ?? null, von, nach)),
    /** bis Sonntag; `von` darf ein verpasster Tag dieser Woche sein, dann wird nachgeholt */
    woche: (neu: Einheit[], von: LocalDate = ab) => schreibe(qc, uid, (e) => nurDieseWoche(e, von < ab ? von : ab, neu)),
    /** vorübergehender Plan bis einschließlich `bis`; leer = Pause */
    bisTag: async (name: string, bis: LocalDate, neu: Einheit[], offen = false) => {
      const ok = await schreibe(qc, uid, (e) => planFenster(e, ab, bis, neu))
      if (ok) await vor({ sonder: { name, bis, offen } })
      return ok
    },
    /** neuer Plan auf Dauer */
    immer: async (neu: Einheit[], teil: Partial<Vorlieben> = {}) => {
      const ok = await schreibe(qc, uid, (e) => planFenster(e, ab, null, neu))
      if (ok) await vor({ ...teil, sonder: null })
      return ok
    },
    /** zurück zum normalen Plan */
    beenden: async () => {
      const bis = m.sonder?.bis
      const ok = !bis || await schreibe(qc, uid, (e) => planFenster(e, ab, bis, dauerplan(e)))
      if (ok) await vor({ sonder: null })
      return ok
    },
  }
}
export type PlanHandlung = ReturnType<typeof planHandlung>

export function usePlanHandlung(m: Meine | null): PlanHandlung | null {
  const qc = useQueryClient()
  return useMemo(() => m && planHandlung(qc, m), [qc, m])
}
