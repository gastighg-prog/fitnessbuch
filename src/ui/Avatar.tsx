import { usePhotoUrl } from '../lib/queries/book'

/** Profilbild; ohne Bild der erste Buchstabe des Namens, auch wenn das ein Emoji ist. */
export function Avatar({ path, name, size }: { path: string | null | undefined; name: string; size?: number }) {
  const url = usePhotoUrl(path)
  return (
    <span className="av" aria-hidden="true" style={size ? { width: size, height: size, fontSize: size * 0.4 } : undefined}>
      {url.data ? <img src={url.data} alt="" /> : ([...name.trim()][0] ?? '').toUpperCase()}
    </span>
  )
}
