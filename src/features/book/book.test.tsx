import { render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { WeekGrid } from './WeekGrid'
import { StreakBadge } from './StreakBadge'
import type { PlanSession, Post } from '../../../shared/domain/types.ts'
import type { MemberWeek } from '../../../shared/domain/streak.ts'

vi.mock('../../lib/supabase', () => ({
  supabase: { storage: { from: () => ({ createSignedUrl: async () => ({ data: { signedUrl: 'https://img/x.jpg' }, error: null }) }) } },
}))

const s = (id: string, weekday: 1 | 3, name: string, userId = 'a'): PlanSession => ({ id, userId, weekday, sport: 'kraft', name, partnerIds: [], validFrom: '2026-01-01', validTo: null })
const moved: Post = { id: 'p1', userId: 'a', planSessionId: 'mo', forDate: '2026-12-14', takenOn: '2026-12-17', createdAt: '2026-12-17T17:00:00Z', backPath: 'a/p1/back.jpg', frontPath: null }
const weeks: MemberWeek[] = [
  { userId: 'a', slots: [{ session: s('mo', 1, 'Push'), date: '2026-12-14', state: 'ausgewichen', post: moved }] },
  { userId: 'b', slots: [{ session: s('mi', 3, 'Lauf', 'b'), date: '2026-12-16', state: 'luecke' }] },
]

function renderGrid() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <WeekGrid weekStart="2026-12-14" members={[{ userId: 'a', displayName: 'Gabriel' }, { userId: 'b', displayName: 'Freund' }]}
        memberWeeks={weeks} posts={[moved]} onOpen={() => {}} />
    </QueryClientProvider>,
  )
}

test('gap is labelled Lücke', () => {
  renderGrid()
  expect(screen.getByLabelText('Lücke: Lauf')).toBeInTheDocument()
})

test('moved session shows note on planned day and photo on actual day', async () => {
  renderGrid()
  expect(screen.getByText('nachgeholt am Do')).toBeInTheDocument()
  expect(await screen.findByRole('button', { name: 'Foto von Gabriel: Push' })).toBeInTheDocument()
})

test('streak badge', () => {
  render(<StreakBadge weeks={2} />)
  expect(screen.getByText('🔥 2 Wo.')).toBeInTheDocument()
})
