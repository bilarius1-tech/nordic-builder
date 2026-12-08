import { describe, expect, it } from 'vitest'
import { ASSET_REF_PREFIX } from './assetRef'
import { normalizeLink, safeAnchorHref } from './linkContract'

describe('linkContract', () => {
  it('rejects javascript: and file: hrefs', () => {
    expect(normalizeLink('javascript:alert(1)').kind).toBe('none')
    expect(normalizeLink('file:///etc/passwd').kind).toBe('none')
  })

  it('normalizes external links with target and rel', () => {
    const n = normalizeLink('https://example.com')
    expect(n.kind).toBe('external')
    expect(n.href).toBe('https://example.com')
    expect(n.target).toBe('_blank')
    expect(n.rel).toBe('noopener noreferrer')
  })

  it('normalizes internal paths', () => {
    expect(normalizeLink('about').href).toBe('/about')
    expect(normalizeLink('/about').href).toBe('/about')
    expect(normalizeLink('/index').href).toBe('/')
  })

  it('coerces email and phone', () => {
    expect(normalizeLink('user@example.com').href).toBe('mailto:user@example.com')
    expect(normalizeLink('+7 (999) 123-45-67').href).toBe('tel:+79991234567')
  })

  it('supports asset refs as file links', () => {
    const n = normalizeLink(`${ASSET_REF_PREFIX}123`)
    expect(n.kind).toBe('file')
    expect(n.target).toBe('_blank')
  })

  it('safeAnchorHref returns fallback for invalid', () => {
    expect(safeAnchorHref('javascript:alert(1)', '#')).toBe('#')
  })

  it('supports popup links (#nb-popup:<id>)', () => {
    const n = normalizeLink('#nb-popup:lead')
    expect(n.kind).toBe('popup')
    expect(n.href).toBe('#nb-popup:lead')
    expect(n.target).toBe('_self')
    expect(n.popupId).toBe('lead')
  })

  it('normalizes popup LinkValue to #nb-popup:<id>', () => {
    const n = normalizeLink({ kind: 'popup', href: 'popup:contact', target: '_blank' } as any)
    expect(n.kind).toBe('popup')
    expect(n.href).toBe('#nb-popup:contact')
    expect(n.target).toBe('_self')
  })
})
