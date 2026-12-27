import '@fontsource-variable/plus-jakarta-sans'
import '@fontsource/instrument-serif/400-italic.css'
import './styles/basis.css'
import './styles/app.css'
import './styles/anmeldung.css'
import './styles/formulare.css'
import { starteSprache } from './i18n/sprache'

// Erst die Sprache, dann die App. Lässt sich die Sprache nicht laden, startet sie auf Deutsch.
void starteSprache().catch(() => {}).then(() => import('./start'))
