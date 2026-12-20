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
import '@fontsource-variable/plus-jakarta-sans'
import './styles.css'

installErrorLogging()
startSync()

// Daten bleiben über App-Neustarts erhalten, damit Posten auch ohne Netz startet
const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, gcTime: 7 * 24 * 3600 * 1000, networkMode: 'offlineFirst' } } })
const persister = createSyncStoragePersister({ storage: window.localStorage, key: 'fitnessbuch.cache' })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: 7 * 24 * 3600 * 1000, buster: 'v1' }}>
      <SessionProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </SessionProvider>
    </PersistQueryClientProvider>
  </StrictMode>,
)
