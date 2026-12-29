import { useMemo, useRef } from 'react'
import { festeVon } from '../../../shared/training/planer.ts'
import { useQueryClient } from '@tanstack/react-query'
import { richteEin, useMeine } from '../../lib/meine'
import { saveName } from '../../lib/queries/profile'
import { speichereVorlieben, STANDARD_VORLIEBEN } from '../../lib/queries/vorlieben'
import { ToastEbene, toast } from '../../ui/toast'
import { useTastatur } from '../../ui/tastatur'
import { useSchliessen, Voll } from '../../ui/Voll'
import { planHandlung } from '../../lib/meine'
import { Ablauf } from './Ablauf'
import { alsVorlieben, ausVorlieben, hatTage, ladeAntworten, vergissAntworten } from './antworten'
import { useSession } from './useSession'
import { useAbmelden } from '../settings/abmelden'
import { de } from '../../i18n/de'

/**
 * Angemeldet, aber noch ohne Namen oder ohne Plan. Wer die Fragen schon vor der Anmeldung beantwortet hat,
 * sieht nur noch seinen fertigen Plan. nurPlan: Konto von früher, das noch nie einen Plan hatte.
 */
export function Einrichten({ nurPlan = false }: { nurPlan?: boolean }) {
  const { user, profile, refreshProfile } = useSession(), abmelden = useAbmelden(), qc = useQueryClient(), phone = useRef<HTMLDivElement>(null)
  const meta = (user?.user_metadata ?? {}) as { full_name?: string; name?: string }
  useTastatur(phone)
  const start = useMemo(() => { const a = ladeAntworten(); return { ...a, name: profile?.display_name ?? (a.name || (meta.full_name ?? meta.name ?? '').split(' ')[0].slice(0, 40)) } }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const fragen = useMemo(() => {
    const beantwortet = !!start.ziel && !!start.mode && hatTage(start)
    return [...(profile?.display_name || (start.name && beantwortet) ? [] : ['name' as const]), ...(start.alt || nurPlan ? [] : ['bday' as const]), ...(beantwortet ? [] : ['plan' as const])]
  }, [start, profile, nurPlan])
  const uid = user!.id

  return (
    <div className="phone" ref={phone}>
      <Ablauf start={start} fragen={fragen} fertigText={de.anmeldung.oeffnen}
        raus={nurPlan ? { text: de.anmeldung.spaeter, tun: () => void speichereVorlieben(qc, uid, STANDARD_VORLIEBEN).catch(() => {}) } : { text: de.account.signOut, tun: () => void abmelden() }}
        onFertig={async (a, plan) => {
          try {
            await richteEin(qc, uid, alsVorlieben(a), plan)
            if (!profile?.display_name) await saveName(uid, a.name)
            vergissAntworten()
            await refreshProfile()
          } catch { toast(de.plan.nichtGespeichert) }
        }} />
      <ToastEbene />
    </div>
  )
}

/** Dieselben Fragen aus den Einstellungen heraus: Plan neu zusammenstellen. */
export function PlanNeuSeite() {
  const { m } = useMeine()
  if (!m) return null
  return <Voll name={de.settings.woWieLange} ziel="/account/einstellungen" klasse="seitlich" wisch={false}><PlanNeu /></Voll>
}

function PlanNeu() {
  const { m } = useMeine(), qc = useQueryClient(), zu = useSchliessen(), { profile } = useSession()
  const start = useMemo(() => ausVorlieben({ ...m!.vorlieben, days: m!.basis.length ? m!.basis.map((t) => t.d) : m!.vorlieben.days }, profile?.display_name ?? '', festeVon(m!.basis)), []) // eslint-disable-line react-hooks/exhaustive-deps
  const raus = useMemo(() => ({ text: de.common.cancel, tun: zu }), [zu])
  return (
    <Ablauf start={start} fragen={NUR_PLAN} fertigText={de.coach.uebernehmen} raus={raus} alterPlan={m!.basis}
      onFertig={async (a, plan) => {
        const { mode, fav, extra, days, min, stufe, ziel, etappe, sport } = alsVorlieben(a)
        if (await planHandlung(qc, m!).immer(plan, { mode, fav, extra, days, min, stufe, ziel, etappe, sport: [...new Set([...m!.vorlieben.sport, ...sport])] })) { toast(de.plan.saved); zu() }
      }} />
  )
}
const NUR_PLAN: ('name' | 'bday' | 'plan')[] = ['plan']
