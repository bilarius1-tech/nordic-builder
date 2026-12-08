import { describe, expect, it } from 'vitest'
import { ensureUniqueSlug, sanitizeSlugPath, slugFromTitle } from './slug'

describe('slug utils', () => {
  it('sanitizeSlugPath transliterates RU and normalizes separators', () => {
    expect(sanitizeSlugPath('Привет мир')).toBe('privet-mir')
    expect(sanitizeSlugPath('Каталог / Товары', { allowSlashes: true })).toBe('katalog/tovary')
    expect(sanitizeSlugPath('Каталог / Товары', { allowSlashes: false })).toBe('katalog-tovary')
  })

  it('sanitizeSlugPath strips path traversal and trims', () => {
    expect(sanitizeSlugPath('../etc/passwd', { allowSlashes: true })).toBe('etc/passwd')
    expect(sanitizeSlugPath('////')).toBe('page')
  })

  it('slugFromTitle falls back to page', () => {
    expect(slugFromTitle('')).toBe('page')
  })

  it('ensureUniqueSlug adds numeric suffix', () => {
    const existing = ['page', 'page-2', 'other']
    expect(ensureUniqueSlug('page', existing)).toBe('page-3')
    expect(ensureUniqueSlug('page', existing, 'page')).toBe('page')
  })
})
