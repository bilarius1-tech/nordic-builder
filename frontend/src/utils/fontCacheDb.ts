const DB_NAME = 'nb-font-cache'
const DB_VERSION = 1
const STORE = 'files'

type FontCacheRecord = {
  key: string
  data: string | Blob
  updatedAt: number
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'key' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode)
    const store = t.objectStore(STORE)
    const req = fn(store)
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })
}

function makeKey(kind: 'text' | 'bin', url: string) {
  return `${kind}:${String(url || '').trim()}`
}

export async function fontCacheGetText(url: string): Promise<string | null> {
  const u = String(url || '').trim()
  if (!u) return null
  try {
    const db = await openDb()
    const rec = await tx<FontCacheRecord | undefined>(db, 'readonly', (s) => s.get(makeKey('text', u)))
    const data = (rec as any)?.data
    return typeof data === 'string' ? data : null
  } catch {
    return null
  }
}

export async function fontCachePutText(url: string, text: string): Promise<void> {
  const u = String(url || '').trim()
  if (!u) return
  try {
    const db = await openDb()
    await tx(db, 'readwrite', (s) => s.put({ key: makeKey('text', u), data: String(text ?? ''), updatedAt: Date.now() }))
  } catch {
    // ignore
  }
}

export async function fontCacheGetBlob(url: string): Promise<Blob | null> {
  const u = String(url || '').trim()
  if (!u) return null
  try {
    const db = await openDb()
    const rec = await tx<FontCacheRecord | undefined>(db, 'readonly', (s) => s.get(makeKey('bin', u)))
    const data = (rec as any)?.data
    return data instanceof Blob ? data : null
  } catch {
    return null
  }
}

export async function fontCachePutBlob(url: string, blob: Blob): Promise<void> {
  const u = String(url || '').trim()
  if (!u) return
  try {
    const db = await openDb()
    await tx(db, 'readwrite', (s) => s.put({ key: makeKey('bin', u), data: blob, updatedAt: Date.now() }))
  } catch {
    // ignore
  }
}
