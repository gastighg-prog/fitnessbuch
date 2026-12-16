import { useEffect } from 'react'
import { NavLink, Outlet, Route, Routes } from 'react-router-dom'
import { sendPending } from './lib/sync'
import { de } from './i18n/de'
import { LoginPage } from './features/auth/LoginPage'
import { AuthDonePage } from './features/auth/AuthDonePage'
import { RequireAuth } from './features/auth/RequireAuth'
import { useSession } from './features/auth/useSession'
import { HomePage } from './features/home/HomePage'
import { PlanPage } from './features/plan/PlanPage'
import { PostPage } from './features/post/PostPage'
import { BookPage } from './features/book/BookPage'
import { GroupsPage } from './features/groups/GroupsPage'
import { InvitePage } from './features/groups/InvitePage'
import { AdminPage } from './features/admin/AdminPage'
import { RequireAdmin } from './features/admin/RequireAdmin'

function Layout() {
  const { profile } = useSession()
  // nach dem Login liegengebliebene Posts senden
  useEffect(() => { void sendPending() }, [])
  const link = ({ isActive }: { isActive: boolean }) => ({ color: isActive ? 'var(--accent)' : 'var(--fg)', textDecoration: 'none', padding: '.6rem' })
  return (
    <>
      <div style={{ paddingBottom: 72 }}><Outlet /></div>
      <nav style={{ position: 'fixed', bottom: 0, left: 0, right: 0, display: 'flex', justifyContent: 'space-around', background: '#000', borderTop: '1px solid #222', paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <NavLink to="/" end style={link}>{de.home.nav.home}</NavLink>
        <NavLink to="/plan" style={link}>{de.home.nav.plan}</NavLink>
        <NavLink to="/gruppen" style={link}>{de.home.nav.groups}</NavLink>
        {profile?.is_admin && <NavLink to="/admin" style={link}>{de.home.nav.admin}</NavLink>}
      </nav>
    </>
  )
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/fertig" element={<AuthDonePage />} />
      <Route path="/einladung/:token" element={<RequireAuth><InvitePage /></RequireAuth>} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route index element={<HomePage />} />
        <Route path="/plan" element={<PlanPage />} />
        <Route path="/post" element={<PostPage />} />
        <Route path="/buch/:groupId" element={<BookPage />} />
        <Route path="/gruppen" element={<GroupsPage />} />
        <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
      </Route>
    </Routes>
  )
}
