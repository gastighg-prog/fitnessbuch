import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNetz } from '../lib/netz'
import { de } from '../i18n/de'

/** Kein Netz oder Server weg: kurz sagen, dass man den letzten Stand sieht. Ist der Server weg, fragt die App von selbst wieder nach. */
export function NetzHinweis() {
  const netz = useNetz(), qc = useQueryClient()
  useEffect(() => {
    if (netz !== 'server') return
    const uhr = setInterval(() => void qc.invalidateQueries(), 15_000)
    return () => clearInterval(uhr)
  }, [netz, qc])
  return <div className={`netz${netz ? ' on' : ''}`} role="status">{netz === 'offline' ? de.common.keinNetz : netz === 'server' ? de.common.serverWeg : ''}</div>
}

/** Handy quer: dafür ist die App nicht gemacht. Liegt nur darüber, es geht nichts verloren (app.css, .quer). */
export const Querformat = () => <div className="quer" role="status"><span aria-hidden="true" /><p>{de.common.quer}</p></div>
