// Eigene Linien-Icons, gleicher Strich wie die Login-Icons
const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

type Props = { size?: number }
const svg = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, ...line })

export function HomeIcon({ size = 24 }: Props) {
  return <svg {...svg(size)}><path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z" /></svg>
}

export function PlanIcon({ size = 24 }: Props) {
  return (
    <svg {...svg(size)}>
      <rect x="4" y="4" width="16" height="16" rx="4" />
      <path d="m8 9.5 1.5 1.5L12 8.5M14 10h2.5M8 15h8.5" />
    </svg>
  )
}

export function CameraIcon({ size = 24 }: Props) {
  return (
    <svg {...svg(size)}>
      <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
      <circle cx="12" cy="12.5" r="3.5" />
    </svg>
  )
}

export function GroupIcon({ size = 24 }: Props) {
  return (
    <svg {...svg(size)}>
      <circle cx="9" cy="8.5" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
      <path d="M15.5 5.8a3 3 0 0 1 0 5.4M17.5 14a5.5 5.5 0 0 1 3 5" />
    </svg>
  )
}

export function AccountIcon({ size = 24 }: Props) {
  return <svg {...svg(size)}><circle cx="12" cy="8.5" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></svg>
}

export function PlusIcon({ size = 24 }: Props) {
  return <svg {...svg(size)}><path d="M12 5v14M5 12h14" /></svg>
}
