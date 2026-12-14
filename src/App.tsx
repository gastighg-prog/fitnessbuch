import { Route, Routes } from 'react-router-dom'
import { de } from './i18n/de'

function Placeholder() {
  return <h1>{de.appName}</h1>
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="*" element={<Placeholder />} />
    </Routes>
  )
}
