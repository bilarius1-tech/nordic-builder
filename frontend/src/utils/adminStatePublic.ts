import type { AdminStateV1 } from '@utils/adminApi'
import { adminApiGetPublic } from '@utils/adminApi'

export async function fetchAdminStatePublic(): Promise<AdminStateV1 | null> {
  // 1) Prefer static build asset.
  // On production the PHP admin API is protected by Basic Auth, so calling it
  // from public pages will spam 401s in console.
  try {
    const res = await fetch(`/assets/nb-admin-state.json?ts=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) return null
    const json = (await res.json()) as AdminStateV1
    if (!json || typeof json !== 'object') return null
    if ((json as any).version !== 1) return null
    return json
  } catch {
    // fallback below
  }

  // 2) Fallback: server state (useful in dev / environments without published asset)
  try {
    const state = await adminApiGetPublic()
    if (state && typeof state === 'object' && (state as any).version === 1) return state
  } catch {
    return null
  }

  return null
}

export function getPublishedDevlogPosts(state: AdminStateV1 | null) {
  const list = Array.isArray(state?.devlog) ? state!.devlog : []
  return list
    .filter((p) => p && p.published && !(p as any).deletedAt)
    .slice()
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))
}
