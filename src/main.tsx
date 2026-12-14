import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AppRoutes } from './App'
import { SessionProvider } from './features/auth/useSession'
import { installErrorLogging } from './lib/errorLog'
import { flush } from './lib/outbox'
import { sendPost } from './lib/queries/posts'
import './styles.css'

installErrorLogging()
const sendPending = () => void flush(sendPost)
window.addEventListener('online', sendPending)
sendPending()

const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </SessionProvider>
    </QueryClientProvider>
  </StrictMode>,
)
