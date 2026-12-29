import { de } from '../i18n/de'

/** Graue Formen dort, wo gleich Inhalt steht. `quer`: nebeneinander wie die Club-Karten. */
export const Umriss = ({ hoehen, quer }: { hoehen: number[]; quer?: boolean }) => (
  <div className={`umriss${quer ? ' quer2' : ''}`} role="status" aria-label={de.common.loading}>{hoehen.map((h, i) => <i key={i} style={{ height: h }} />)}</div>
)
