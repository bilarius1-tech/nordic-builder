import { describe, expect, it } from 'vitest'
import { derivePageTitle, stripCrossorigin, stripHtmlToText, stripScripts } from './exportHtml'

describe('exportHtml utils', () => {
  it('stripScripts removes script tags', () => {
    const input = '<div>ok</div><script>alert(1)</script><SCRIPT src="x"></SCRIPT>'
    expect(stripScripts(input)).toBe('<div>ok</div>')
  })

  it('stripCrossorigin removes crossorigin attribute (any form)', () => {
    const input = '<link rel="preload" href="a.woff2" crossorigin><script>1</script><link href="b.css" crossOrigin="anonymous">'
    expect(stripCrossorigin(input)).toBe('<link rel="preload" href="a.woff2"><script>1</script><link href="b.css">')
  })

  it('stripHtmlToText removes tags and decodes entities', () => {
    const input = '<h1>Hi&nbsp;there</h1><p>A &amp; B</p><script>bad()</script><style>.x{}</style>'
    expect(stripHtmlToText(input)).toBe('Hi there A & B')
  })

  it('derivePageTitle prefers seo.title, then title/name, then slug', () => {
    expect(derivePageTitle({ seo: { title: 'SEO' }, title: 'T', slug: 'x' })).toBe('SEO')
    expect(derivePageTitle({ title: 'Page title', slug: 'x' })).toBe('Page title')
    expect(derivePageTitle({ name: 'Name', slug: 'x' })).toBe('Name')
    expect(derivePageTitle({ slug: '/my-page/' })).toBe('My page')
    expect(derivePageTitle({ slug: '' })).toBe('Главная')
  })
})
