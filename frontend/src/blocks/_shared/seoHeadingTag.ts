export type SeoHeadingTag = 'div' | 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6'

const ALLOWED: ReadonlySet<string> = new Set(['div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'])

export function resolveSeoHeadingTag(value: unknown, fallback: SeoHeadingTag = 'h2'): SeoHeadingTag {
  const v = String(value || '').trim().toLowerCase()
  if (ALLOWED.has(v)) return v as SeoHeadingTag
  return fallback
}
