import { Link } from 'react-router-dom'
import { PlusIcon } from './icons'
import { de } from '../i18n/de'

interface Props { title: string; subtitle?: string; plus?: boolean }

export function PageHeader({ title, subtitle, plus }: Props) {
  return (
    <header className="page-header">
      <div style={{ minWidth: 0 }}>
        {subtitle && <p className="muted truncate">{subtitle}</p>}
        <h1 className="truncate">{title}</h1>
      </div>
      {plus && <Link to="/plan?neu=1" className="icon-btn" aria-label={de.header.planTraining}><PlusIcon /></Link>}
    </header>
  )
}
