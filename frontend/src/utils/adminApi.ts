export type AdminStateV1 = {
  version: 1
  updatedAt?: string
  site?: {
    globalSeo?: {
      siteTitle?: string
      siteDescription?: string
      siteKeywords?: string
      siteUrl?: string
      ogImage?: string
      yandexMetrikaId?: string
      noindex?: boolean
      nofollow?: boolean
      yandexWebmasterVerification?: string
      googleSiteVerification?: string
      customHtml?: {
        head?: string
        body?: string
      }
    }
    pages?: Record<
      string,
      {
        contentType?: string
        title?: string
        description?: string
        keywords?: string
        canonical?: string
        ogImage?: string
        noindex?: boolean
        nofollow?: boolean
        content?: Record<string, any>
      }
    >
  }
  blocks: Record<
    string,
    {
      hidden?: boolean
      deleted?: boolean
      name?: string
      description?: string
      category?: string
      previewUrl?: string
      isNew?: boolean
      isPaid?: boolean
      isPopular?: boolean
    }
  >
  projectDefaults: Record<string, any>
  devlog: Array<{
    id: string
    slug: string
    title: string
    date: string
    published: boolean
    excerpt: string
    content: string
    contentDoc?: any
    ogImage?: string
    deletedAt?: string
  }>
}

type ApiResponse<T> = { ok: true } & T

type ApiError = { ok: false; error: string }

export async function adminApiGetPublic() {
  const res = await fetch('/__admin_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'getPublic' }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = (await res.json()) as ApiResponse<{ state: AdminStateV1 | null }> | ApiError
  if (!json.ok) throw new Error(json.error)
  return json.state
}

export async function adminApiPing() {
  const res = await fetch('/__admin_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'ping' }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = (await res.json()) as ApiResponse<Record<string, never>> | ApiError
  if (!json.ok) throw new Error(json.error)
  return true
}

export async function adminApiGet() {
  const res = await fetch('/__admin_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'get' }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = (await res.json()) as ApiResponse<{ state: AdminStateV1 | null }> | ApiError
  if (!json.ok) throw new Error(json.error)
  return json.state
}

export async function adminApiSave(state: AdminStateV1) {
  const res = await fetch('/__admin_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'save', state }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = (await res.json()) as ApiResponse<Record<string, never>> | ApiError
  if (!json.ok) throw new Error(json.error)
  return true
}

export async function adminApiUploadPreview(blockId: string, dataUrl: string) {
  const res = await fetch('/__admin_api.php', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'uploadPreview', blockId, dataUrl }),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = (await res.json()) as ApiResponse<{ url: string }> | ApiError
  if (!json.ok) throw new Error(json.error)
  return json.url
}
