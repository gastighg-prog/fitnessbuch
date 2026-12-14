import { useQuery } from '@tanstack/react-query'
import { supabase } from '../supabase'

export async function photoUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('photos').createSignedUrl(path, 3600)
  if (error) throw error
  return data.signedUrl
}

export function usePhotoUrl(path: string | null | undefined) {
  return useQuery({
    enabled: !!path,
    queryKey: ['photo', path],
    staleTime: 50 * 60 * 1000,
    queryFn: () => photoUrl(path!),
  })
}
