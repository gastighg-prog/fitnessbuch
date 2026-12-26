import { screen } from '@testing-library/react'
import { zeige } from '../../test/hilfe'
import type { Meine } from '../../lib/meine'
import { STANDARD_VORLIEBEN } from '../../lib/queries/vorlieben'
import { addDays } from '../../../shared/domain/week.ts'
import { etappen } from '../../../shared/training/event.ts'
import type { EventZiel } from '../../../shared/training/typen.ts'
import { de } from '../../i18n/de'

vi.mock('../../lib/supabase', () => ({ supabase: {} }))
vi.mock('../../lib/today', () => ({ today: () => '2027-02-01' }))
import { naechsterPlan } from './ZielPage'
import { stand, ZielKarte } from './ZielKarte'

const HEUTE = '2027-02-01'
const e: EventZiel = { art: 'marathon', name: 'Berlin-Marathon', am: '2027-05-30', seit: '2026-12-28', kann: 60 }
const meine = (teil: Partial<Meine['vorlieben']> = {}, mehr: Partial<Meine> = {}) => ({ heute: HEUTE, sonder: null, basis: [], vorlieben: { ...STANDARD_VORLIEBEN, ...teil }, ...mehr }) as unknown as Meine

test('the next stage is offered once its week begins, not on holiday and not after the event', () => {
  const ziel = { art: 'event' as const, event: e }, erste = etappen(e)[0]
  expect(stand(meine({ ziel, etappe: 0 }), e)).toMatchObject({ nr: 1, faellig: true, tage: 118 })
  expect(stand(meine({ ziel, etappe: 1 }), e).faellig).toBe(false)
  expect(stand({ ...meine({ ziel, etappe: 0 }), heute: addDays(erste.ab, 3) }, e).faellig).toBe(false)
  expect(stand(meine({ ziel, etappe: 0 }, { sonder: { name: 'Urlaub', bis: '2027-02-09' } }), e).faellig).toBe(false)
  expect(stand({ ...meine({ ziel, etappe: 0 }), heute: addDays(e.am, 1) }, e).faellig).toBe(false)
})

test('the new stage keeps the days, partners and hand-made strength trainings', () => {
  const v = { ...STANDARD_VORLIEBEN, days: [0, 2, 4], ziel: { art: 'event' as const, event: e } }
  const plan = naechsterPlan({ vorlieben: v, basis: [] }), kraft = naechsterPlan({ vorlieben: { ...v, days: [1, 3, 5, 6] }, basis: [] })
  expect(plan.map((t) => t.d)).toEqual([0, 2, 4])
  const meins = { ...kraft.find((t) => t.art === 'kraft')!, name: 'Mein Kraftmix', eigen: true, mit: ['b'] }
  const neu = naechsterPlan({ vorlieben: v, basis: kraft.map((t) => (t.art === 'kraft' ? meins : t)) })
  expect(neu.find((t) => t.d === meins.d)).toMatchObject({ name: 'Mein Kraftmix', mit: ['b'], event: { am: e.am } })
  expect(neu.map((t) => t.d)).toEqual([1, 3, 5, 6])
})

test('card on Home: asks for a goal, stays away for muscles, counts down, celebrates', () => {
  const zeig = (m: Meine) => zeige(<ZielKarte m={m} />)
  let r = zeig(meine())
  expect(screen.getByRole('button', { name: de.ziel.festlegen })).toBeInTheDocument(); r.unmount()
  r = zeig(meine({ ziel: { art: 'muskeln' } }))
  expect(r.container).toBeEmptyDOMElement(); r.unmount()
  const ziel = { art: 'event' as const, event: e }
  r = zeig(meine({ ziel, etappe: 1 }))
  expect(screen.getByRole('button')).toHaveTextContent('118Berlin-Marathon118 Tage, Grundlage'); r.unmount()
  r = zeig({ ...meine({ ziel, etappe: 1 }), heute: e.am })
  expect(screen.getByText(/großer Tag/)).toBeInTheDocument(); r.unmount()
  zeig({ ...meine({ ziel, etappe: 1 }), heute: addDays(e.am, 2) })
  expect(screen.getByText(de.ziel.vorbei)).toBeInTheDocument()
})
