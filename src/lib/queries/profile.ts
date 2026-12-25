import { supabase } from '../supabase'
import { resizeJpeg } from '../image'

async function updateProfile(userId: string, values: { display_name?: string; avatar_path?: string }): Promise<void> {
  const { error } = await supabase.from('profiles').update(values).eq('id', userId)
  if (error) throw error
}

export async function saveName(userId: string, name: string): Promise<void> {
  await updateProfile(userId, { display_name: name.trim() })
}

/** Neuer Dateiname bei jedem Bild, weil signierte Links pro Pfad gemerkt werden. */
export async function saveAvatar(userId: string, file: Blob, oldPath: string | null): Promise<void> {
  const photos = supabase.storage.from('photos')
  const path = `${userId}/avatar/${crypto.randomUUID()}.jpg`
  const { error } = await photos.upload(path, await resizeJpeg(file, 512), { contentType: 'image/jpeg' })
  if (error) throw error
  try {
    await updateProfile(userId, { avatar_path: path })
  } catch (e) {
    await photos.remove([path]).catch(() => {})
    throw e
  }
  // Bleibt die alte Datei liegen, stört das niemanden
  if (oldPath) await photos.remove([oldPath]).catch(() => {})
}
