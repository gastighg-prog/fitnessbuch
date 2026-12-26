import { Component, type ReactNode } from 'react'
import { de } from '../i18n/de'

/** Ein kaputter Bereich reißt die anderen nicht mit. Der Fehler landet wie jeder andere in der Fehlerliste. */
export class Fehlerfang extends Component<{ children: ReactNode }, { kaputt: boolean }> {
  state = { kaputt: false }
  static getDerivedStateFromError() { return { kaputt: true } }
  componentDidCatch(e: unknown) { window.reportError?.(e) }
  render() {
    if (!this.state.kaputt) return this.props.children
    return (
      <div className="page" role="alert">
        <p>{de.common.error}</p>
        <button className="leise" style={{ marginTop: 14 }} onClick={() => this.setState({ kaputt: false })}>{de.common.retry}</button>
      </div>
    )
  }
}
