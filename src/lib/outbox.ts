import type { LocalDate } from '../../shared/domain/types.ts'

export interface PendingPost {
  clientId: string
  userId: string
  back: Blob
  front: Blob | null
  planSessionId: string | null
  forDate: LocalDate | null
  caption: string | null
  takenOn: LocalDate
}

export type SendResult = 'ok' | 'duplicate'

const DB = 'fitnessbuch'
const STORE = 'outbox'

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1)
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: 'clientId' })
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  return new Promise((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE))
    r.onsuccess = () => resolve(r.result)
    r.onerror = () => reject(r.error)
  })
}

export function enqueue(p: PendingPost): Promise<IDBValidKey> {
  return tx('readwrite', (s) => s.put(p))
}

/** Wartende Fotos dieser Person; ohne Angabe alle, auch die von jemandem, der sich hier abgemeldet hat. */
export async function pending(userId?: string): Promise<PendingPost[]> {
  const alle = await tx('readonly', (s) => s.getAll() as IDBRequest<PendingPost[]>)
  return userId === undefined ? alle : alle.filter((p) => p.userId === userId)
}

/** Account gelöscht: was noch auf dem Gerät wartet, geht mit. */
export async function verwirf(userId: string): Promise<void> {
  for (const p of await pending(userId)) await tx('readwrite', (s) => s.delete(p.clientId))
}

/** Fehler, bei dem ein erneuter Versuch nichts bringt (Regelverstoß, fehlende Rechte). */
export class PermanentError extends Error {}

let running: Promise<void> | null = null
let again = false

/**
 * Sendet die wartenden Posts von `wer`. Vorübergehende Fehler lassen den Eintrag liegen,
 * dauerhafte Fehler entfernen ihn und melden ihn über onDrop.
 * Kommt während eines Laufs ein neuer Aufruf, läuft die Schleife danach noch einmal.
 */
export function flush(
  send: (p: PendingPost) => Promise<SendResult>,
  onDrop?: (p: PendingPost, e: Error) => void,
  wer: () => string | undefined = () => undefined,
): Promise<void> {
  if (running) {
    again = true
    return running
  }
  running = (async () => {
    try {
      do {
        again = false
        for (const p of await pending(wer())) {
          try {
            await send(p)
            await tx('readwrite', (s) => s.delete(p.clientId))
          } catch (e) {
            if (e instanceof PermanentError) {
              await tx('readwrite', (s) => s.delete(p.clientId))
              onDrop?.(p, e)
            }
          }
        }
      } while (again)
    } finally {
      running = null
    }
  })()
  return running
}
