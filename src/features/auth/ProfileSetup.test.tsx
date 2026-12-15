import { render, screen } from '@testing-library/react'
import type { User } from '@supabase/supabase-js'
import { SessionContext } from './useSession'
import { de } from '../../i18n/de'

vi.mock('../../lib/supabase', () => ({ supabase: {} }))

import { ProfileSetup } from './ProfileSetup'

test('prefills the name from a Google or Apple account', () => {
  const user = { id: 'u1', user_metadata: { full_name: 'Gabriel P' } } as unknown as User
  render(
    <SessionContext.Provider value={{ user, profile: null, loading: false, refreshProfile: async () => {} }}>
      <ProfileSetup />
    </SessionContext.Provider>,
  )
  expect(screen.getByLabelText(de.profile.name)).toHaveValue('Gabriel P')
})
