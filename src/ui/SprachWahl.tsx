import { de } from '../i18n/de'
import { SPRACHEN, type Sprache } from '../i18n/mitteilungen'
import { sprache, wechsleSprache } from '../i18n/sprache'
import { Linie } from './icons'

/** Zeile mit Weltkugel; darüber liegt unsichtbar ein echtes Auswahlfeld, damit das Handy seine gewohnte Liste zeigt. */
export function SprachWahl() {
  return (
    <label className="sprachwahl">
      <Linie n="welt" /><span aria-hidden="true"><strong>{de.settings.sprache}</strong></span><em aria-hidden="true">{SPRACHEN[sprache]}<Linie n="weiter" /></em>
      <select aria-label={de.settings.sprache} value={sprache} onChange={(e) => wechsleSprache(e.target.value as Sprache)}>
        {Object.entries(SPRACHEN).map(([k, name]) => <option key={k} value={k} lang={k}>{name}</option>)}
      </select>
    </label>
  )
}
