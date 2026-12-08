import raw from './landings.json'

export type SeoLandingFaqItem = { q: string; a: string }

export type SeoLanding = {
  path: string
  title: string
  description: string
  h1: string
  lead: string
  keywords?: string
  audiences?: string[]
  faq?: SeoLandingFaqItem[]
}

export const SEO_LANDINGS: SeoLanding[] = (Array.isArray(raw) ? raw : []) as any

export const SEO_LANDING_PATHS = SEO_LANDINGS.map((l) => String(l?.path || '').trim()).filter(Boolean)

export function getSeoLandingByPath(pathname: string): SeoLanding | null {
  const p = String(pathname || '/').trim().replace(/\/+$/g, '')
  const key = p === '' ? '/' : p
  return SEO_LANDINGS.find((l) => String(l?.path || '').trim().replace(/\/+$/g, '') === key) || null
}
