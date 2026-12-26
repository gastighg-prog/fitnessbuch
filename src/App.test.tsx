import { screen } from '@testing-library/react'
import { AppRoutes } from './App'
import { zeige } from './test/hilfe'
import { de } from './i18n/de'

test('people without an account start with the questions', () => {
  zeige(<AppRoutes />, { pfad: '/login', profil: null, sitzung: { user: null } })
  expect(screen.getByRole('heading', { name: de.anmeldung.hey })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: de.login.signIn })).toBeInTheDocument()
})
