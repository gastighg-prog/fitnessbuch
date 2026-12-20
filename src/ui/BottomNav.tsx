import { NavLink } from 'react-router-dom'
import { AccountIcon, CameraIcon, GroupIcon, HomeIcon, PlanIcon } from './icons'
import { de } from '../i18n/de'

export function BottomNav() {
  return (
    <nav className="bottom-nav">
      <NavLink to="/" end aria-label={de.nav.home}><HomeIcon /></NavLink>
      <NavLink to="/plan" aria-label={de.nav.plan}><PlanIcon /></NavLink>
      <NavLink to="/post" aria-label={de.nav.post} className="bottom-nav-cam"><CameraIcon size={26} /></NavLink>
      <NavLink to="/gruppen" aria-label={de.nav.groups}><GroupIcon /></NavLink>
      <NavLink to="/account" aria-label={de.nav.account}><AccountIcon /></NavLink>
    </nav>
  )
}
