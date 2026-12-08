import { v4 as uuidv4 } from 'uuid'
import type { AssetKind } from './assetRef'

export type AssetRecordMeta = {
  id: string
  kind: AssetKind
  name: string
  mime: string
  size: number
  createdAt: number
}

export type AssetRecord = AssetRecordMeta & {
  blob: Blob
}

const DB_NAME = 'NordicBuilderMedia'
const DB_VERSION = 2
const STORE_ASSETS = 'assets'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result

      // legacy store
      if (!db.objectStoreNames.contains('images')) {
        db.createObjectStore('images', { keyPath: 'id', autoIncrement: true })
      }

      if (!db.objectStoreNames.contains(STORE_ASSETS)) {
        const store = db.createObjectStore(STORE_ASSETS, { keyPath: 'id' })
        store.createIndex('kind', 'kind', { unique: false })
        store.createIndex('createdAt', 'createdAt', { unique: false })
      }
    }
  })
}

function tx<T>(db: IDBDatabase, mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_ASSETS], mode)
    const store = transaction.objectStore(STORE_ASSETS)
    const request = fn(store)

    request.onerror = () => reject(request.error)
    request.onsuccess = () => resolve(request.result)
  })
}

export async function addAssetFromFile(file: File, kind: AssetKind): Promise<AssetRecordMeta> {
  const db = await openDb()
  const id = uuidv4()
  const meta: AssetRecordMeta = {
    id,
    kind,
    name: file.name || `${kind}-${id}`,
    mime: file.type || 'application/octet-stream',
    size: file.size || 0,
    createdAt: Date.now(),
  }

  const record: AssetRecord = { ...meta, blob: file }
  await tx(db, 'readwrite', (store) => store.put(record as any))
  return meta
}

export async function listAssets(kind?: AssetKind): Promise<AssetRecordMeta[]> {
  const db = await openDb()

  return new Promise((resolve, reject) => {
    const transaction = db.transaction([STORE_ASSETS], 'readonly')
    const store = transaction.objectStore(STORE_ASSETS)

    const request = kind ? store.index('kind').getAll(kind) : store.getAll()
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const rows = (request.result || []) as any[]
      const metas = rows
        .map((r) => ({
          id: String(r.id),
          kind: r.kind as AssetKind,
          name: String(r.name || ''),
          mime: String(r.mime || ''),
          size: Number(r.size || 0),
          createdAt: Number(r.createdAt || 0),
        }))
        .sort((a, b) => b.createdAt - a.createdAt)
      resolve(metas)
    }
  })
}

export async function getAssetBlob(assetId: string): Promise<AssetRecord | null> {
  const db = await openDb()
  const record = await tx<any>(db, 'readonly', (store) => store.get(assetId))
  if (!record) return null
  return {
    id: String(record.id),
    kind: record.kind as AssetKind,
    name: String(record.name || ''),
    mime: String(record.mime || ''),
    size: Number(record.size || 0),
    createdAt: Number(record.createdAt || 0),
    blob: record.blob as Blob,
  }
}

export async function putAssetRecord(record: AssetRecord): Promise<AssetRecordMeta> {
  const db = await openDb()
  const meta: AssetRecordMeta = {
    id: String(record.id),
    kind: record.kind,
    name: String(record.name || ''),
    mime: String(record.mime || 'application/octet-stream'),
    size: Number(record.size || 0),
    createdAt: Number(record.createdAt || Date.now()),
  }
  await tx(db, 'readwrite', (store) => store.put({ ...meta, blob: record.blob } as any))
  return meta
}
