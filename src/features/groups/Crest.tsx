// Schlüssel wie in der Datenbank (Prüfregeln in 20261225000001_club.sql)
export const CREST_COLORS = {
  kupfer: '#B58863', rot: '#D0604F', gelb: '#D9B44A', gruen: '#6FA37A', blau: '#5F93C4', violett: '#9A7FC0',
} as const

export const CREST_ICONS = {
  blitz: 'M13 3 5 14h6l-1 7 8-11h-6z',
  berg: 'm3 19 6-11 4 7 2-3 6 7z',
  flamme: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 2-5 0 2 1 3 2 3 1-3 0-6 2-9z',
  hantel: 'M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11',
  stern: 'm12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9-4.3-4.1 5.9-.8z',
  krone: 'M4 18h16M4.5 15l-1-8 4.8 3.5L12 5l3.7 5.5L20.5 7l-1 8z',
} as const

export type CrestColor = keyof typeof CREST_COLORS
export type CrestIcon = keyof typeof CREST_ICONS

/** Vereinswappen: Schild in Club-Farbe mit Symbol. Unbekannte Werte (alter Zwischenspeicher) fallen auf den Standard zurück. */
export function Crest({ color, icon, size = 56 }: { color: string; icon: string; size?: number }) {
  return (
    <svg width={size} height={(size * 56) / 48} viewBox="0 0 48 56" aria-hidden="true" style={{ flex: 'none' }}>
      <path d="M24 2 45 9v18c0 13-8 22-21 27C11 49 3 40 3 27V9z" fill={CREST_COLORS[color as CrestColor] ?? CREST_COLORS.kupfer} />
      <path d={CREST_ICONS[icon as CrestIcon] ?? CREST_ICONS.blitz} transform="translate(12 14)" fill="none" stroke="#161616" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
