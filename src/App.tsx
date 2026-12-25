import { useEffect } from 'react'
import { Outlet, Route, Routes } from 'react-router-dom'
import { sendPending } from './lib/sync'
import { LoginPage } from './features/auth/LoginPage'
import { AuthDonePage } from './features/auth/AuthDonePage'
import { RequireAuth } from './features/auth/RequireAuth'
import { HomePage } from './features/home/HomePage'
import { PlanPage } from './features/plan/PlanPage'
import { PostPage } from './features/post/PostPage'
import { BookPage } from './features/book/BookPage'
import { GroupsPage } from './features/groups/GroupsPage'
import { CalendarPage } from './features/groups/CalendarPage'
import { InvitePage } from './features/groups/InvitePage'
import { AdminPage } from './features/admin/AdminPage'
import { RequireAdmin } from './features/admin/RequireAdmin'
import { AccountPage } from './features/account/AccountPage'
import { BottomNav } from './ui/BottomNav'

function Layout() {
  // nach dem Login liegengebliebene Posts senden
  useEffect(() => { void sendPending() }, [])
  return (
    <>
      <div className="layout-content"><Outlet /></div>
      <BottomNav />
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
        <Route path="/gruppen/:groupId/kalender" element={<CalendarPage />} />
        <Route path="/account" element={<AccountPage />} />
        <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
      </Route>
    </Routes>
  )
}
