import { describe, expect, it } from 'vitest'
import { relPrefix, rewriteRootUrlsToRelative, sanitizeDir } from './exportPaths'

describe('exportPaths utils', () => {
  it('relPrefix returns correct ../ depth', () => {
    expect(relPrefix('')).toBe('')
    expect(relPrefix('a')).toBe('../')
    expect(relPrefix('/a/')).toBe('../')
    expect(relPrefix('a/b')).toBe('../../')
  })

  it('sanitizeDir normalizes slug to safe folder path', () => {
    expect(sanitizeDir('  /My Page/  ')).toBe('my-page')
    expect(sanitizeDir('a///b')).toBe('a/b')
    expect(sanitizeDir('a__b')).toBe('a-b')
  })

  it('rewriteRootUrlsToRelative rewrites internal links and root files', () => {
    const pagePathBySlug: Record<string, string> = {
      about: 'about/index.html',
    }

    const html = [
      '<a href="/">Home</a>',
      '<a href="/about?x=1#top">About</a>',
      '<a href="/assets/app.css">Keep assets absolute</a>',
      '<img src="/4.jpg">',
      '<div style="background:url(/bg.png)"></div>',
      '<div data-nb-lightbox-src="/img.jpg"></div>',
      '<div data-nb-lightbox-src="/assets/hero.jpg"></div>',
    ].join('')

    const out = rewriteRootUrlsToRelative(html, 'about', pagePathBySlug, true)

    expect(out).toContain('href="../index.html"')
    expect(out).toContain('href="../about/index.html?x=1#top"')
    expect(out).toContain('href="/assets/app.css"')
    expect(out).toContain('src="../4.jpg"')
    expect(out).toContain('url(../bg.png)')
    expect(out).toContain('data-nb-lightbox-src="../img.jpg"')
    expect(out).toContain('data-nb-lightbox-src="../assets/hero.jpg"')
  })
})
