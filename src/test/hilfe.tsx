import type { ReactNode } from 'react'
import { render } from '@testing-library/react'
import { MemoryRouter, type InitialEntry } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { SessionContext, type SessionState } from '../features/auth/useSession'

/** Rendert mit Anmeldung, Adresse und Abfragen; daten füllt den Zwischenspeicher, damit nichts geladen wird. */
export function zeige(kind: ReactNode, { pfad = '/', profil = {}, daten = [], client = new QueryClient({ defaultOptions: { queries: { staleTime: Infinity, retry: false } } }), sitzung = {} }: {
  pfad?: InitialEntry; profil?: Partial<NonNullable<SessionState['profile']>> | null; daten?: [unknown[], unknown][]; client?: QueryClient; sitzung?: Partial<SessionState>
} = {}) {
  for (const [k, v] of daten) client.setQueryData(k, v)
  const wert: SessionState = { user: { id: 'u' } as never, profile: profil && { id: 'u', display_name: 'Gabriel', avatar_path: null, is_admin: false, ...profil }, loading: false, refreshProfile: async () => {}, ...sitzung }
  return { client, ...render(<QueryClientProvider client={client}><SessionContext value={wert}><MemoryRouter initialEntries={[pfad]}>{kind}</MemoryRouter></SessionContext></QueryClientProvider>) }
}
