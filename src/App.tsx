import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthDonePage } from './features/auth/AuthDonePage'
import { Einrichten } from './features/auth/Einrichten'
import { LoginPage } from './features/auth/LoginPage'
import { RequireAuth } from './features/auth/RequireAuth'
import { InvitePage } from './features/groups/InvitePage'
import { RequireAdmin } from './features/admin/RequireAdmin'
import { useMeine } from './lib/meine'
import { erklaerung } from './i18n/datenschutz'
import { regeln } from './i18n/regeln'
import { ErklaerungSeite } from './ui/Erklaerung'
import { Querformat } from './ui/Hinweise'
import { Rahmen } from './ui/Rahmen'

// ganze Seiten erst laden, wenn jemand sie öffnet
const PostPage = lazy(() => import('./features/post/PostPage').then((m) => ({ default: m.PostPage })))
const TrainingPage = lazy(() => import('./features/training/TrainingPage').then((m) => ({ default: m.TrainingPage })))
const CoachPage = lazy(() => import('./features/coach/CoachPage').then((m) => ({ default: m.CoachPage })))
const BookPage = lazy(() => import('./features/book/BookPage').then((m) => ({ default: m.BookPage })))
const CalendarPage = lazy(() => import('./features/groups/CalendarPage').then((m) => ({ default: m.CalendarPage })))
const ClubSeite = lazy(() => import('./features/groups/ClubFormular').then((m) => ({ default: m.ClubSeite })))
const Verlassen = lazy(() => import('./features/groups/Verlassen').then((m) => ({ default: m.Verlassen })))
const AdminPage = lazy(() => import('./features/admin/AdminPage').then((m) => ({ default: m.AdminPage })))
const einst = () => import('./features/settings/Einstellungen')
const Einstellungen = lazy(() => einst().then((m) => ({ default: m.Einstellungen })))
const ProfilSeite = lazy(() => einst().then((m) => ({ default: m.ProfilSeite })))
const MitteilungenSeite = lazy(() => einst().then((m) => ({ default: m.MitteilungenSeite })))
const DatenschutzSeite = lazy(() => einst().then((m) => ({ default: m.DatenschutzSeite })))
const AussehenSeite = lazy(() => import('./features/settings/Aussehen').then((m) => ({ default: m.AussehenSeite })))
const ZielPage = lazy(() => import('./features/ziel/ZielPage').then((m) => ({ default: m.ZielPage })))
const PasswortPage = lazy(() => import('./features/auth/PasswortPage').then((m) => ({ default: m.PasswortPage })))
const PlanNeuSeite = lazy(() => import('./features/auth/Einrichten').then((m) => ({ default: m.PlanNeuSeite })))

/** Konten von früher ohne Plan beantworten beim ersten Mal die Fragen zum Training. */
function Drinnen() {
  const { m } = useMeine()
  return m?.neu ? <Einrichten nurPlan /> : <Rahmen />
}

export function AppRoutes() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/auth/fertig" element={<AuthDonePage />} />
        <Route path="/passwort" element={<PasswortPage />} />
        <Route path="/datenschutz" element={<ErklaerungSeite text={erklaerung} />} />
        <Route path="/regeln" element={<ErklaerungSeite text={regeln} />} />
        <Route path="/einladung/:token" element={<RequireAuth><InvitePage /></RequireAuth>} />
        <Route element={<RequireAuth><Drinnen /></RequireAuth>}>
          {/* Die vier Bereiche liegen immer im Rahmen */}
          <Route index element={null} />
          <Route path="/plan" element={null} />
          <Route path="/gruppen" element={null} />
          <Route path="/account" element={null} />
          <Route path="/post" element={<PostPage />} />
          <Route path="/training" element={<TrainingPage />} />
          <Route path="/coach" element={<CoachPage />} />
          <Route path="/ziel" element={<ZielPage />} />
          <Route path="/buch/:groupId" element={<BookPage />} />
          <Route path="/gruppen/neu" element={<ClubSeite />} />
          <Route path="/gruppen/:groupId/bearbeiten" element={<ClubSeite />} />
          <Route path="/gruppen/:groupId/verlassen" element={<Verlassen />} />
          <Route path="/gruppen/:groupId/kalender" element={<CalendarPage />} />
          <Route path="/account/einstellungen" element={<Einstellungen />}>
            <Route path="profil" element={<ProfilSeite />} />
            <Route path="licht" element={<AussehenSeite />} />
            <Route path="mitteilungen" element={<MitteilungenSeite />} />
            <Route path="datenschutz" element={<DatenschutzSeite />} />
            <Route path="plan" element={<PlanNeuSeite />} />
          </Route>
          <Route path="/admin" element={<RequireAdmin><AdminPage /></RequireAdmin>} />
        </Route>
        {/* vertippte oder alte Adresse: lieber Home als eine leere Seite */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <Querformat />
    </Suspense>
  )
}
