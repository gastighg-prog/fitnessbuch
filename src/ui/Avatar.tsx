import { usePhotoUrl } from '../lib/queries/book'

/** Profilbild; ohne Bild der erste Buchstabe des Namens. */
export function Avatar({ path, name, size = 40 }: { path: string | null | undefined; name: string; size?: number }) {
  const url = usePhotoUrl(path)
  return (
    <span className="avatar" aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {url.data ? <img src={url.data} alt="" /> : name.trim().charAt(0).toUpperCase()}
    </span>
  )
}
