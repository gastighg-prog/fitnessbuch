import { Component, type ReactNode } from 'react'
import { de } from '../i18n/de'
import { neuLaden } from '../lib/neuLaden'

/**
 * Ein kaputter Bereich reißt die anderen nicht mit. Der Fehler landet wie jeder andere in der Fehlerliste.
 * `alles`: um die ganze App herum; dann hilft nur neu laden, sonst bliebe der Bildschirm weiß.
 */
export class Fehlerfang extends Component<{ children: ReactNode; alles?: boolean }, { fehler: unknown }> {
  state = { fehler: null as unknown }
  static getDerivedStateFromError(e: unknown) { return { fehler: e ?? true } }
  componentDidCatch(e: unknown) { window.reportError?.(e) }
  render() {
    const { fehler } = this.state
    if (!fehler) return this.props.children
    // React merkt sich eine Seite, die sich nicht laden ließ, für immer: noch einmal zeichnen hilft dann nicht
    const nochmal = () => (this.props.alles || /import|module|preload|chunk/i.test(String(fehler)) ? neuLaden() : this.setState({ fehler: null }))
    return (
      <div className="page" role="alert">
        <p>{navigator.onLine ? de.common.error : de.common.offline}</p>
        <button className="leise" style={{ marginTop: 14 }} onClick={nochmal}>{de.common.retry}</button>
      </div>
    )
  }
}
