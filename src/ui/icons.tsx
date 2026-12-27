import type { ReactNode } from 'react'

// Leiste: gefüllte Icons, gleiches Gewicht
const voll = (kinder: ReactNode) => <svg className="v" viewBox="0 0 24 24" aria-hidden="true">{kinder}</svg>

export const HomeIcon = () => voll(<><path className="l" d="M3.8 11.3v6.2a3 3 0 0 0 3 3h10.4a3 3 0 0 0 3-3v-6.2M2.3 10.7l8.5-6.9a1.9 1.9 0 0 1 2.4 0l8.5 6.9" /><circle cx="12" cy="13.8" r="3.5" /></>)
export const PlanIcon = () => voll(
  <g transform="rotate(-38 12 12)">
    <rect x="8" y="10.7" width="8" height="2.6" /><rect x="5.1" y="5.4" width="3.7" height="13.2" rx="1.5" /><rect x="15.2" y="5.4" width="3.7" height="13.2" rx="1.5" />
    <rect x="1.7" y="8" width="2.7" height="8" rx="1.2" /><rect x="19.6" y="8" width="2.7" height="8" rx="1.2" />
  </g>)
export const CameraIcon = () => voll(<>
  <path fillRule="evenodd" d="M9.3 3.8c.3-.5.8-.8 1.4-.8h2.6c.6 0 1.1.3 1.4.8L15.9 5.7h2.6A3.5 3.5 0 0 1 22 9.2v8.3a3.5 3.5 0 0 1-3.5 3.5h-13A3.5 3.5 0 0 1 2 17.5V9.2a3.5 3.5 0 0 1 3.5-3.5h2.6zM12 8.3a4.9 4.9 0 1 0 0 9.8 4.9 4.9 0 0 0 0-9.8z" />
  <circle cx="12" cy="13.2" r="2.7" /></>)
export const AccountIcon = () => voll(<><circle cx="12" cy="7.3" r="4.8" /><path d="M12 13.7c4.9 0 8.2 2.5 8.8 5.7.2 1.2-.8 2.2-2 2.2H5.2c-1.2 0-2.2-1-2-2.2.6-3.2 3.9-5.7 8.8-5.7z" /></>)
/** Leeres Schild, solange es keinen Club gibt */
export const ClubLeerIcon = () => voll(<path className="l" strokeDasharray="3 3.4" d="M12 2.4 20.2 5v7.2c0 4.7-3.2 7.6-8.2 9.4-5-1.8-8.2-4.7-8.2-9.4V5z" />)

// Linien-Icons in der App
const LINIEN = {
  zahnrad: <><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.8" /><circle cx="8" cy="17" r="2.8" /></>,
  kreuz: <path d="m7 7 10 10M17 7 7 17" />,
  zu: <path d="m6 6 12 12M18 6 6 18" />,
  griff: <path d="M5 9h14M5 15h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  weiter: <path d="m9 5 7 7-7 7" />,
  links: <path d="m15 5-7 7 7 7" />,
  senden: <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />,
  mischen: <path d="M3.5 7h3.2c1.3 0 2.5.7 3.2 1.8l4.2 6.4A3.8 3.8 0 0 0 17.3 17h3.2M17.5 14l3 3-3 3M3.5 17h3.2c1.3 0 2.5-.7 3.2-1.8M14.1 8.8A3.8 3.8 0 0 1 17.3 7h3.2M17.5 4l3 3-3 3" />,
  bild: <><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.4-2.2h5.8L16.3 7h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" /><circle cx="12" cy="12.8" r="3.4" /></>,
  licht: <><circle cx="12" cy="12" r="4" /><path d="M12 3v1.5M12 19.5V21M3 12h1.5M19.5 12H21M5.6 5.6l1.1 1.1M17.3 17.3l1.1 1.1M18.4 5.6l-1.1 1.1M6.7 17.3l-1.1 1.1" /></>,
  welt: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5s1.2-6.2 3.6-8.5z" /></>,
  glocke: <path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 5 2 6.5 2 6.5h-15s2-1.5 2-6.5zM10 19.5a2.2 2.2 0 0 0 4 0" />,
  hantel: <path d="M8.5 12h7M6.5 7.5v9M17.5 7.5v9M3.5 10v4M20.5 10v4" />,
  plan: <path d="M5 6.5h9M5 12h14M5 17.5h6M16.5 4v5M14 6.5h5M15.5 15v5M13 17.5h5" />,
  schloss: <><rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" /></>,
  frage: <><circle cx="12" cy="12" r="8.5" /><path d="M9.8 9.6a2.3 2.3 0 1 1 3.4 2c-.8.5-1.2 1-1.2 1.9M12 16.5v.1" /></>,
  muell: <path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 11.2A1.9 1.9 0 0 0 9.2 20h5.6a1.9 1.9 0 0 0 1.9-1.8L17.5 7M10.3 11v5M13.7 11v5" />,
  raus: <path d="M10 5H6.5A1.5 1.5 0 0 0 5 6.5v11A1.5 1.5 0 0 0 6.5 19H10M14.5 8.5 18 12l-3.5 3.5M18 12H9.5" />,
  kalender: <><rect x="4" y="5.5" width="16" height="14.5" rx="3" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></>,
  buch: <path d="M12 6.5C10 5 7.5 4.5 4.5 4.5v13c3 0 5.5.5 7.5 2 2-1.5 4.5-2 7.5-2v-13c-3 0-5.5.5-7.5 2zM12 6.5v13" />,
  stift: <path d="M5 19l.9-3.8L15.7 5.4a1.8 1.8 0 0 1 2.6 0l.3.3a1.8 1.8 0 0 1 0 2.6L8.8 18.1z" />,
  fahne: <path d="M6.5 20.5V4M6.5 5h12l-3 4 3 4h-12" />,
  teilen: <path d="M12 15V4M8 7.5 12 3.5l4 4M6 12.5v6A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5v-6" />,
} as const
export type LinieName = keyof typeof LINIEN

export function Linie({ n }: { n: LinieName }) {
  return <svg className="i" viewBox="0 0 24 24" aria-hidden="true">{LINIEN[n]}</svg>
}
