import { useQuery } from '@tanstack/react-query'
import { supabase } from '../supabase'

export interface AppSettings { dualPhotoDefault: boolean; jokerLimitPerMonth: number }

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: async (): Promise<AppSettings> => {
      const { data, error } = await supabase.from('app_settings').select('key, value')
      if (error) throw error
      const m = new Map(data.map((r) => [r.key, r.value]))
      return {
        dualPhotoDefault: (m.get('dual_photo_default') ?? true) as boolean,
        jokerLimitPerMonth: Number(m.get('joker_limit_per_month') ?? 2),
      }
    },
  })
}

export const DEFAULT_SETTINGS: AppSettings = { dualPhotoDefault: true, jokerLimitPerMonth: 2 }

/** Ohne Netz und ohne gespeicherte Daten gelten die Standardwerte. */
export function settingsOrDefault(s: AppSettings | undefined): AppSettings {
  return s ?? DEFAULT_SETTINGS
}
