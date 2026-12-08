import type { Project } from '@/types'
import { sanitizeProjectForSerialization } from '@/utils/projectSerialization'

export type ProjectSnapshotReason =
  | 'manual'
  | 'auto:session-start'
  | 'auto:before-export'
  | 'auto:before-migration'
  | 'auto:import'

export type ProjectSnapshotMeta = {
  id: string
  createdAt: number
  label: string
  reason: ProjectSnapshotReason
  projectName?: string
  projectModified?: string
  migrationVersion?: number
}

type SnapshotRecordV1 = ProjectSnapshotMeta & {
  projectJson: string
}

const DB_NAME = 'nordic-project-snapshots'
const DB_VERSION = 1
const STORE = 'snapshots'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)

    req.onupgradeneeded = () => {
      const db = req.result
      if (!db.objectStoreNames.contains(STORE)) {
        const store = db.createObjectStore(STORE, { keyPath: 'id' })
        store.createIndex('createdAt', 'createdAt', { unique: false })
        store.createIndex('reason', 'reason', { unique: false })
      }
    }

    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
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

export async function createProjectSnapshot(opts: {
  project: Project
  label: string
  reason: ProjectSnapshotReason
  createdAt?: number
}): Promise<ProjectSnapshotMeta> {
  const createdAt = typeof opts.createdAt === 'number' ? opts.createdAt : Date.now()
  const clean = sanitizeProjectForSerialization(opts.project)

  const id = `ps_${createdAt}_${Math.random().toString(16).slice(2)}`
  const record: SnapshotRecordV1 = {
    id,
    createdAt,
    label: String(opts.label || '').trim() || 'Снапшот',
    reason: opts.reason,
    projectName: String(clean.projectName || ''),
    projectModified: String(clean.modified || ''),
    migrationVersion: (clean as any)?._migrationVersion,
    projectJson: JSON.stringify(clean),
  }

  const db = await openDb()
  await tx(db, 'readwrite', (s) => s.put(record))

  return {
    id: record.id,
    createdAt: record.createdAt,
    label: record.label,
    reason: record.reason,
    projectName: record.projectName,
    projectModified: record.projectModified,
    migrationVersion: record.migrationVersion,
  }
}

export async function listProjectSnapshots(limit = 50): Promise<ProjectSnapshotMeta[]> {
  const db = await openDb()

  return await new Promise((resolve, reject) => {
    const t = db.transaction(STORE, 'readonly')
    const store = t.objectStore(STORE)
    const idx = store.index('createdAt')
    const out: ProjectSnapshotMeta[] = []

    const cursorReq = idx.openCursor(null, 'prev')
    cursorReq.onsuccess = () => {
      const cursor = cursorReq.result as IDBCursorWithValue | null
      if (!cursor) return resolve(out)

      const v = cursor.value as SnapshotRecordV1
      out.push({
        id: v.id,
        createdAt: v.createdAt,
        label: v.label,
        reason: v.reason,
        projectName: v.projectName,
        projectModified: v.projectModified,
        migrationVersion: v.migrationVersion,
      })

      if (out.length >= limit) return resolve(out)
      cursor.continue()
    }
    cursorReq.onerror = () => reject(cursorReq.error)
  })
}

export async function getProjectSnapshotProject(id: string): Promise<Project | null> {
  const db = await openDb()
  const rec = (await tx(db, 'readonly', (s) => s.get(id))) as SnapshotRecordV1 | undefined
  if (!rec?.projectJson) return null
  try {
    return JSON.parse(rec.projectJson) as Project
  } catch {
    return null
  }
}

export async function deleteProjectSnapshot(id: string): Promise<void> {
  const db = await openDb()
  await tx(db, 'readwrite', (s) => s.delete(id))
}

export async function pruneProjectSnapshots(keepLast = 80): Promise<void> {
  const all = await listProjectSnapshots(Math.max(keepLast + 20, keepLast))
  if (all.length <= keepLast) return

  const toDelete = all.slice(keepLast)
  const db = await openDb()

  await new Promise<void>((resolve, reject) => {
    const t = db.transaction(STORE, 'readwrite')
    const store = t.objectStore(STORE)
    for (const s of toDelete) store.delete(s.id)
    t.oncomplete = () => resolve()
    t.onerror = () => reject(t.error)
    t.onabort = () => reject(t.error)
  })
}

const MIGRATION_BACKUP_KEY = 'nb:migration-backup'

export type MigrationBackupPayload = {
  createdAt: number
  from: number
  to: number
  projectJson: string
  note?: string
}

export function readMigrationBackupsFromLocalStorage(): MigrationBackupPayload[] {
  try {
    const raw = localStorage.getItem(MIGRATION_BACKUP_KEY)
    if (!raw) return []

    const parsed = JSON.parse(raw)
    const list = Array.isArray(parsed) ? parsed : (parsed && typeof parsed === 'object' ? [parsed] : [])

    const out: MigrationBackupPayload[] = []
    for (const obj of list) {
      if (!obj || typeof obj !== 'object') continue
      if (typeof (obj as any).projectJson !== 'string') continue

      out.push({
        createdAt: typeof (obj as any).createdAt === 'number' ? (obj as any).createdAt : Date.now(),
        from: typeof (obj as any).from === 'number' ? (obj as any).from : 0,
        to: typeof (obj as any).to === 'number' ? (obj as any).to : 0,
        projectJson: String((obj as any).projectJson),
        note: typeof (obj as any).note === 'string' ? (obj as any).note : undefined,
      })
    }
    return out
  } catch {
    return []
  }
}

export function readMigrationBackupFromLocalStorage(): MigrationBackupPayload | null {
  const list = readMigrationBackupsFromLocalStorage()
  if (!list.length) return null
  // Берём самый свежий по времени (на всякий случай)
  return list.slice().sort((a, b) => b.createdAt - a.createdAt)[0] || null
}

export async function importMigrationBackupAsSnapshot(): Promise<{ importedCount: number; last: ProjectSnapshotMeta | null }> {
  const payloads = readMigrationBackupsFromLocalStorage().sort((a, b) => a.createdAt - b.createdAt)
  if (!payloads.length) return { importedCount: 0, last: null }

  let importedCount = 0
  let last: ProjectSnapshotMeta | null = null

  for (const payload of payloads) {
    try {
      const project = JSON.parse(payload.projectJson) as Project
      last = await createProjectSnapshot({
        project,
        label: `Перед миграцией v${payload.from} → v${payload.to}`,
        reason: 'auto:before-migration',
        createdAt: payload.createdAt,
      })
      importedCount++
    } catch {
      // ignore broken payload
    }
  }

  if (importedCount > 0) {
    try {
      localStorage.removeItem(MIGRATION_BACKUP_KEY)
    } catch {
      // ignore
    }
  }

  return { importedCount, last }
}
