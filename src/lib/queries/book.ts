import { useQuery } from '@tanstack/react-query'
import { supabase } from '../supabase'

/** Zu jedem Foto gibt es eine kleine Fassung für Listen und Kacheln. */
export const kleinPfad = <T extends string | undefined>(backPath: T) => backPath?.replace(/back\.jpg$/, 'klein.jpg')

export async function photoUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('photos').createSignedUrl(path, 3600)
  if (!error) return data.signedUrl
  // Fotos aus der Zeit vor den kleinen Fassungen
  if (path.endsWith('/klein.jpg')) return photoUrl(path.replace(/klein\.jpg$/, 'back.jpg'))
  throw error
}

export function usePhotoUrl(path: string | null | undefined) {
  return useQuery({
    enabled: !!path,
    queryKey: ['photo', path],
    staleTime: 50 * 60 * 1000,
    queryFn: () => photoUrl(path!),
  })
}
