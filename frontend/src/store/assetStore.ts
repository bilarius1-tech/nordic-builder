import { create } from 'zustand'
import { getAssetBlob, listAssets } from '@utils/assetDb'

type AssetStoreState = {
  assetUrls: Record<string, string>
  assetMeta: Record<string, { id: string; kind: string; name: string; mime: string; size: number; createdAt: number }>
  isReady: boolean
  init: () => Promise<void>
  registerFromDb: (assetId: string) => Promise<void>
  registerBlob: (assetId: string, blob: Blob, meta?: Partial<{ name: string; mime: string; size: number; createdAt: number; kind: string }>) => void
  resolve: (maybeRef: string) => string
}

function isAssetRefString(v: string) {
  return v.startsWith('nb-asset://')
}

function parseId(v: string) {
  return v.slice('nb-asset://'.length).trim()
}

export const useAssetStore = create<AssetStoreState>((set, get) => ({
  assetUrls: {},
  assetMeta: {},
  isReady: false,

  init: async () => {
    const metas = await listAssets()
    for (const m of metas) {
      // best effort: lazy load blob -> object url
      // We register meta now, and load blob only when needed
      set((s) => ({
        assetMeta: {
          ...s.assetMeta,
          [m.id]: { ...m },
        },
      }))
    }
    set({ isReady: true })
  },

  registerFromDb: async (assetId: string) => {
    const existing = get().assetUrls[assetId]
    if (existing) return
    const rec = await getAssetBlob(assetId)
    if (!rec) return
    get().registerBlob(assetId, rec.blob, {
      name: rec.name,
      mime: rec.mime,
      size: rec.size,
      createdAt: rec.createdAt,
      kind: rec.kind,
    })
  },

  registerBlob: (assetId: string, blob: Blob, meta) => {
    const url = URL.createObjectURL(blob)
    set((s) => ({
      assetUrls: { ...s.assetUrls, [assetId]: url },
      assetMeta: {
        ...s.assetMeta,
        [assetId]: {
          id: assetId,
          kind: String(meta?.kind || s.assetMeta[assetId]?.kind || ''),
          name: String(meta?.name || s.assetMeta[assetId]?.name || ''),
          mime: String(meta?.mime || s.assetMeta[assetId]?.mime || ''),
          size: Number(meta?.size ?? s.assetMeta[assetId]?.size ?? 0),
          createdAt: Number(meta?.createdAt ?? s.assetMeta[assetId]?.createdAt ?? Date.now()),
        },
      },
    }))
  },

  resolve: (maybeRef: string) => {
    if (!maybeRef) return ''
    if (!isAssetRefString(maybeRef)) return maybeRef
    const id = parseId(maybeRef)
    const url = get().assetUrls[id]
    if (url) return url
    // fire-and-forget load
    get().registerFromDb(id)
    return ''
  },
}))
