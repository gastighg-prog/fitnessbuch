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

export function pending(): Promise<PendingPost[]> {
  return tx('readonly', (s) => s.getAll() as IDBRequest<PendingPost[]>)
}

let running: Promise<void> | null = null

/** Sendet alle wartenden Posts. Fehler lassen den Eintrag liegen; parallele Aufrufe teilen sich einen Lauf. */
export function flush(send: (p: PendingPost) => Promise<SendResult>): Promise<void> {
  if (running) return running
  running = (async () => {
    try {
      for (const p of await pending()) {
        try {
          await send(p)
          await tx('readwrite', (s) => s.delete(p.clientId))
        } catch {
          // bleibt in der Warteschlange
        }
      }
    } finally {
      running = null
    }
  })()
  return running
}
