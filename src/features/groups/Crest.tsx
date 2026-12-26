// Schlüssel wie in der Datenbank (Prüfregeln in 20261225000001_club.sql)
export const CREST_COLORS = {
  kupfer: '#c98b5e', rot: '#d9543f', gelb: '#e5b72f', gruen: '#3f9e6a', blau: '#4a86d8', violett: '#8b6fd1',
} as const

export const CREST_ICONS = {
  blitz: 'M13 3 5 14h6l-1 7 8-11h-6z',
  berg: 'm3 19 6-11 4 7 2-3 6 7z',
  flamme: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3 0-6 2-9z',
  hantel: 'M5 7h3v10H5zM16 7h3v10h-3zM2 9.5h2.5v5H2zM19.5 9.5H22v5h-2.5zM8 10.8h8v2.4H8z',
  stern: 'm12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z',
  krone: 'M4.5 15l-1-8 4.8 3.5L12 5l3.7 5.5L20.5 7l-1 8zM4 16.5h16V19H4z',
} as const

export type CrestColor = keyof typeof CREST_COLORS
export type CrestIcon = keyof typeof CREST_ICONS

const SCHILD = 'M24 2 45 9v18c0 13-8 22-21 27C11 49 3 40 3 27V9z'

/** Vereinswappen: Schild in Club-Farbe mit Symbol. Unbekannte Werte (alter Zwischenspeicher) fallen auf den Standard zurück. */
export function Crest({ color, icon, size = 56, klasse, mono }: { color: string; icon: string; size?: number; klasse?: string; mono?: boolean }) {
  return (
    <svg className={klasse} width={size} height={(size * 56) / 48} viewBox="0 0 48 56" aria-hidden="true" style={{ flex: 'none' }}>
      <path d={SCHILD} fill={mono ? 'currentColor' : CREST_COLORS[color as CrestColor] ?? CREST_COLORS.kupfer} />
      <path d={CREST_ICONS[icon as CrestIcon] ?? CREST_ICONS.blitz} transform="translate(12 13)" fill={mono ? 'var(--base)' : '#121314'} />
    </svg>
  )
}

/** Wappen in der Leiste: einfarbig wie die anderen Icons */
export const Wappen = ({ color, icon }: { color: string; icon: string }) => <Crest color={color} icon={icon} size={25} klasse="wap2" mono />
