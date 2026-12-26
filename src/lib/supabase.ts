import { createClient } from '@supabase/supabase-js'
import type { Database } from './database.types'
import { holeMitNamen, SITZUNG, SUPABASE_KEY, SUPABASE_URL } from './sitzung'

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: SITZUNG },
  global: { fetch: holeMitNamen },
})
