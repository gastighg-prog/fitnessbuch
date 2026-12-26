import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister'
import { AppRoutes } from './App'
import { SessionProvider } from './features/auth/useSession'
import { installErrorLogging } from './lib/errorLog'
import { startSync } from './lib/sync'
import { starteThema } from './lib/thema'
import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/instrument-serif/400-italic.css'
import './styles/basis.css'
import './styles/app.css'
import './styles/anmeldung.css'
import './styles/formulare.css'

installErrorLogging()
starteThema()
startSync()

// Daten bleiben über App-Neustarts erhalten, damit Posten auch ohne Netz startet
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, gcTime: 7 * 24 * 3600 * 1000, networkMode: 'offlineFirst' } } })
const persister = createSyncStoragePersister({ storage: window.localStorage, key: 'fitnessbuch.cache' })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {/* Gespeichertes zeigt sofort etwas an, gilt aber als alt: beim Start wird alles neu geladen */}
    <PersistQueryClientProvider client={queryClient} onSuccess={() => void queryClient.invalidateQueries()} persistOptions={{
      persister, maxAge: 7 * 24 * 3600 * 1000, buster: 'v2',
      // Bilder direkt aus der Kamera gibt es nur, solange die App offen ist
      dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === 'success' && !(typeof q.state.data === 'string' && q.state.data.startsWith('blob:')) },
    }}>
      <SessionProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </SessionProvider>
    </PersistQueryClientProvider>
  </StrictMode>,
)
