import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { SessionContext, type SessionState } from './useSession'
import { RequireAuth } from './RequireAuth'

function LoginProbe() {
  const loc = useLocation()
  return <p>login from {(loc.state as { from?: string } | null)?.from}</p>
}

function renderAt(path: string, value: SessionState) {
  return render(
    <SessionContext.Provider value={value}>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/login" element={<LoginProbe />} />
          <Route path="*" element={<RequireAuth><p>secret</p></RequireAuth>} />
        </Routes>
      </MemoryRouter>
    </SessionContext.Provider>,
  )
}

test('redirects to login and remembers target', () => {
  renderAt('/einladung/abc', { user: null, profile: null, loading: false, refreshProfile: async () => {} })
  expect(screen.getByText('login from /einladung/abc')).toBeInTheDocument()
})

test('asks for name when profile has none', () => {
  renderAt('/', { user: { id: 'u' } as never, profile: { id: 'u', display_name: null, avatar_path: null, is_admin: false }, loading: false, refreshProfile: async () => {} })
  expect(screen.getByLabelText('Name')).toBeInTheDocument()
})

test('renders children when logged in with name', () => {
  renderAt('/', { user: { id: 'u' } as never, profile: { id: 'u', display_name: 'Gabriel', avatar_path: null, is_admin: false }, loading: false, refreshProfile: async () => {} })
  expect(screen.getByText('secret')).toBeInTheDocument()
})
