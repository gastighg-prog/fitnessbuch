import { Route, Routes } from 'react-router-dom'
import { de } from './i18n/de'
import { LoginPage } from './features/auth/LoginPage'
import { RequireAuth } from './features/auth/RequireAuth'

function Placeholder() {
  return <h1>{de.appName}</h1>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<RequireAuth><Placeholder /></RequireAuth>} />
    </Routes>
  )
}
