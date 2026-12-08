import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AdminStateV1 } from '@utils/adminApi'
import { adminApiGet, adminApiSave } from '@utils/adminApi'
import { fetchAdminStatePublic } from '@utils/adminStatePublic'
import { migrateLegacyLinksDeep } from '@utils/migrateLegacyLinksDeep'

type AdminStoreState = {
  state: AdminStateV1
  isLoading: boolean
  lastError?: string

  bootstrapFromPublic: () => Promise<void>

  hydrateFromServer: () => Promise<void>
  saveToServer: () => Promise<void>

  patchBlock: (blockId: string, patch: Partial<AdminStateV1['blocks'][string]>) => void
  deleteBlock: (blockId: string) => void

  setProjectDefaults: (patch: Record<string, any>) => void

  setSiteGlobalSeo: (patch: NonNullable<AdminStateV1['site']>['globalSeo']) => void
  upsertSitePage: (pathname: string, patch: NonNullable<NonNullable<AdminStateV1['site']>['pages']>[string]) => void
  setSitePageContent: (pathname: string, content: Record<string, any>) => void
  deleteSitePage: (pathname: string) => void

  upsertPost: (post: AdminStateV1['devlog'][number]) => void
  deletePost: (postId: string) => void
}

const emptyState: AdminStateV1 = {
  version: 1,
  site: { globalSeo: { yandexWebmasterVerification: '1dc0af7f57b4aaa5' }, pages: {} },
  blocks: {},
  projectDefaults: {},
  devlog: [],
}

export const useAdminStore = create<AdminStoreState>()(
  persist(
    (set, get) => ({
      state: emptyState,
      isLoading: false,

      bootstrapFromPublic: async () => {
        set({ isLoading: true, lastError: undefined })
        try {
          const prevState = get().state
          const publicState = await fetchAdminStatePublic()
          if (publicState) {
            const migratedPublic = migrateLegacyLinksDeep(publicState)
            const parseTs = (v: any) => {
              const t = Date.parse(String(v || ''))
              return Number.isFinite(t) ? t : null
            }

            const prevTs = parseTs((prevState as any)?.updatedAt)
            const publicTs = parseTs((migratedPublic as any)?.updatedAt)

            // Не затираем локально-сохранённое (persist) состояние более старым публичным ассетом.
            // Это важно, если сервер не смог опубликовать /assets/nb-admin-state.json.
            const shouldReplace =
              !prevTs || !publicTs ? !prevTs : publicTs > prevTs

            if (shouldReplace) set({ state: migratedPublic })
          }
        } catch (e: any) {
          set({ lastError: String(e?.message || e) })
        } finally {
          set({ isLoading: false })
        }
      },

      hydrateFromServer: async () => {
        set({ isLoading: true, lastError: undefined })
        try {
          const serverState = await adminApiGet()
          if (serverState) {
            set({ state: migrateLegacyLinksDeep(serverState) })
          }
        } catch (e: any) {
          set({ lastError: String(e?.message || e) })
          throw e
        } finally {
          set({ isLoading: false })
        }
      },

      saveToServer: async () => {
        const migrated = migrateLegacyLinksDeep(get().state)
        set({ isLoading: true, lastError: undefined })
        try {
          const nextState: AdminStateV1 = { ...migrated, updatedAt: new Date().toISOString() }
          set({ state: nextState })
          await adminApiSave(nextState)
        } catch (e: any) {
          set({ lastError: String(e?.message || e) })
          throw e
        } finally {
          set({ isLoading: false })
        }
      },

      patchBlock: (blockId, patch) => {
        const prev = get().state
        const nextBlocks = { ...prev.blocks, [blockId]: { ...(prev.blocks[blockId] || {}), ...patch } }
        set({ state: { ...prev, blocks: nextBlocks } })
      },

      deleteBlock: (blockId) => {
        const prev = get().state
        const nextBlocks = { ...prev.blocks, [blockId]: { ...(prev.blocks[blockId] || {}), deleted: true, hidden: true } }
        set({ state: { ...prev, blocks: nextBlocks } })
      },

      setProjectDefaults: (patch) => {
        const prev = get().state
        set({ state: { ...prev, projectDefaults: { ...(prev.projectDefaults || {}), ...patch } } })
      },

      setSiteGlobalSeo: (patch) => {
        const prev = get().state
        const prevSite = (prev.site || {}) as NonNullable<AdminStateV1['site']>
        const next = { ...prevSite, globalSeo: { ...(prevSite.globalSeo || {}), ...(patch || {}) } }
        set({ state: { ...prev, site: next } })
      },

      upsertSitePage: (pathname, patch) => {
        const key = String(pathname || '').trim()
        if (!key) return
        const prev = get().state
        const prevSite = (prev.site || {}) as NonNullable<AdminStateV1['site']>
        const prevPages = (prevSite.pages || {}) as NonNullable<NonNullable<AdminStateV1['site']>['pages']>
        const prevEntry: any = prevPages[key] || {}
        const nextPatch: any = patch || {}
        const nextContent =
          nextPatch && typeof nextPatch.content === 'object' && nextPatch.content
            ? { ...(prevEntry.content || {}), ...nextPatch.content }
            : prevEntry.content
        const nextEntry = { ...prevEntry, ...nextPatch }
        if (nextContent !== undefined) nextEntry.content = nextContent
        const nextPages = { ...prevPages, [key]: nextEntry }
        set({ state: { ...prev, site: { ...prevSite, pages: nextPages } } })
      },

      setSitePageContent: (pathname, content) => {
        const key = String(pathname || '').trim()
        if (!key) return
        const prev = get().state
        const prevSite = (prev.site || {}) as NonNullable<AdminStateV1['site']>
        const prevPages = (prevSite.pages || {}) as Record<string, any>
        const prevEntry: any = prevPages[key] || {}
        const nextEntry = { ...prevEntry, content: content && typeof content === 'object' ? content : {} }
        const nextPages = { ...prevPages, [key]: nextEntry }
        set({ state: { ...prev, site: { ...prevSite, pages: nextPages } } })
      },

      deleteSitePage: (pathname) => {
        const key = String(pathname || '').trim()
        if (!key) return
        const prev = get().state
        const prevSite = (prev.site || {}) as NonNullable<AdminStateV1['site']>
        const prevPages = (prevSite.pages || {}) as Record<string, any>
        const nextPages = { ...prevPages }
        delete nextPages[key]
        set({ state: { ...prev, site: { ...prevSite, pages: nextPages } } })
      },

      upsertPost: (post) => {
        const prev = get().state
        const list = Array.isArray(prev.devlog) ? prev.devlog : []
        const idx = list.findIndex((p) => p.id === post.id)
        const next = idx >= 0 ? [...list.slice(0, idx), post, ...list.slice(idx + 1)] : [post, ...list]
        set({ state: { ...prev, devlog: next } })
      },

      deletePost: (postId) => {
        const prev = get().state
        const list = Array.isArray(prev.devlog) ? prev.devlog : []
        set({ state: { ...prev, devlog: list.filter((p) => p.id !== postId) } })
      },
    }),
    {
      name: 'nb-admin-store',
      partialize: (s) => ({ state: s.state }),
      onRehydrateStorage: () => (persistedState) => {
        try {
          const ps: any = persistedState as any
          const st: any = ps?.state
          if (st && typeof st === 'object') ps.state = migrateLegacyLinksDeep(st)
        } catch {
          // ignore
        }
      },
    }
  )
)

export function getBlockAdminOverrides(blockId: string) {
  const s = useAdminStore.getState().state
  return s?.blocks?.[blockId] || null
}

export function isBlockHidden(blockId: string) {
  const o = getBlockAdminOverrides(blockId)
  return !!(o?.hidden || o?.deleted)
}
