import type { BlockMeta } from '@/types'
import type { AdminStateV1 } from '@utils/adminApi'

function withCacheBust(url: string, adminState: AdminStateV1 | null) {
  if (!url) return url

  // Превью из /admin-previews обновляются «поверх» одного и того же пути,
  // поэтому добавляем версию по updatedAt, чтобы пользователи сразу видели новые картинки.
  if (!url.startsWith('/admin-previews/')) return url
  const v = String(adminState?.updatedAt || '')
  if (!v) return url
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}v=${encodeURIComponent(v)}`
}

export function applyBlockAdminOverrides(meta: BlockMeta, adminState: AdminStateV1 | null): BlockMeta {
  const o = adminState?.blocks?.[meta.id]
  if (!o) return meta

  return {
    ...meta,
    name: String(o.name || meta.name),
    description: o.description !== undefined ? String(o.description || '') : meta.description,
    category: (o.category as any) || meta.category,
    preview: withCacheBust(String(o.previewUrl || meta.preview || ''), adminState),
    // badges
    isNew: !!o.isNew,
    isPaid: !!o.isPaid,
    isPopular: !!o.isPopular,
  } as any
}

export function isMetaHidden(meta: BlockMeta, adminState: AdminStateV1 | null) {
  const o = adminState?.blocks?.[meta.id]
  return !!(o?.hidden || o?.deleted)
}
